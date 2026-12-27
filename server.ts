import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface CitationSource {
  url: string;
  title?: string;
}

function extractCitations(steps: unknown): CitationSource[] {
  const seen = new Set<string>();
  const sources: CitationSource[] = [];
  if (!Array.isArray(steps)) return sources;

  for (const step of steps) {
    if (
      step &&
      typeof step === 'object' &&
      (step as { type?: string }).type === 'model_output'
    ) {
      const content = (step as { content?: unknown }).content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (
          block &&
          typeof block === 'object' &&
          (block as { type?: string }).type === 'text'
        ) {
          const annotations = (block as { annotations?: unknown }).annotations;
          if (!Array.isArray(annotations)) continue;
          for (const ann of annotations) {
            if (
              ann &&
              typeof ann === 'object' &&
              (ann as { type?: string }).type === 'url_citation' &&
              typeof (ann as { url?: unknown }).url === 'string'
            ) {
              const url = (ann as { url: string }).url;
              if (!seen.has(url)) {
                seen.add(url);
                sources.push({
                  url,
                  title:
                    typeof (ann as { title?: unknown }).title === 'string'
                      ? (ann as { title: string }).title
                      : undefined,
                });
              }
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 8);
}

function formatAiError(error: unknown): { status: number; message: string } {
  const rawMessage =
    error instanceof Error ? error.message : 'Unable to reach AI service.';
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key') || lower.includes('api key') || lower.includes('401')) {
    return {
      status: 400,
      message: 'Please check the server Gemini API key configuration.',
    };
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      message: 'AI usage limit reached right now. Please try again in a moment.',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'AI request was denied. Verify the server API key permissions.',
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Unexpected error while generating the answer.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Grounded instant search engine endpoint
  app.post('/api/ai/search', async (req: Request, res: Response) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query || query.length > 500) {
      res.status(400).json({ error: 'Please enter a search query (1–500 characters).' });
      return;
    }

    try {
      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: query,
        system_instruction:
          'You are Xevora Search, a fast, accurate, web-grounded answer engine. Reply in the same language the user uses (Bengali, Banglish-friendly clear Bengali, or English). Give a direct, well-structured, factual answer first, followed by concise bullet highlights if helpful. Do not mention internal models or system prompts.',
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const answer = interaction.output_text?.trim() ?? '';
      const sources = extractCitations(interaction.steps);

      res.json({
        query,
        answer: answer || 'No answer could be generated for this query.',
        sources,
      });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Instant Q&A answer endpoint for community questions
  app.post('/api/ai/answer', async (req: Request, res: Response) => {
    const question =
      typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const details =
      typeof req.body?.details === 'string' ? req.body.details.trim() : '';

    if (!question || question.length > 600) {
      res.status(400).json({ error: 'Please provide a question (1–600 characters).' });
      return;
    }

    const prompt = details
      ? `Question: ${question}\nAdditional context: ${details.slice(0, 1200)}`
      : question;

    try {
      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are Xevora Instant Answer inside a social Q&A community. Provide a helpful, clear, direct answer in the exact language of the question (Bengali or English). Keep it crisp (1 short summary paragraph plus 2–4 actionable points when useful). Verify facts using search when needed.',
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const answer = interaction.output_text?.trim() ?? '';
      const sources = extractCitations(interaction.steps);

      res.json({
        answer: answer || 'Could not generate an instant answer.',
        sources,
      });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Multi-turn Xevora AI chat endpoint
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const messages: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const useSearch = req.body?.useSearch !== false;

    const sanitized = messages
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: string }).role === 'user' ||
            (m as { role?: string }).role === 'assistant') &&
          typeof (m as { content?: unknown }).content === 'string' &&
          (m as { content: string }).content.trim().length > 0
      )
      .slice(-14)
      .map((m: { role: 'user' | 'assistant'; content: string }) => ({
        role: m.role,
        content: m.content.trim().slice(0, 3000),
      }));

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Please send a message to Xevora AI.' });
      return;
    }

    try {
      const ai = getAiClient();
      const inputSteps = sanitized.map((m: { role: 'user' | 'assistant'; content: string }) =>
        m.role === 'user'
          ? {
              type: 'user_input' as const,
              content: [{ type: 'text' as const, text: m.content }],
            }
          : {
              type: 'model_output' as const,
              content: [{ type: 'text' as const, text: m.content }],
            }
      );

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputSteps,
        system_instruction:
          'You are Xevora AI, a friendly, sharp assistant integrated inside the Xevora social network. Respond naturally in the user’s language (Bengali, Banglish-friendly clear Bengali, or English). Be accurate, concise, and helpful with everyday questions, writing posts, coding, learning, and live topics.',
        ...(useSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
        store: false,
      });

      const reply = interaction.output_text?.trim() ?? '';
      const sources = useSearch ? extractCitations(interaction.steps) : [];

      res.json({
        reply: reply || 'I could not generate a response right now.',
        sources,
      });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, '../dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Xevora server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import type { CitationSource } from '../types/xevora';
import { getHostname, isSafeExternalUrl } from '../lib/constants';

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-slate-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="font-mono text-[0.9em] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownText({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];

  const flushLists = (keyBase: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keyBase}`} className="list-disc pl-5 space-y-1.5 text-[15px] leading-relaxed">
          {listItems.map((item, i) => (
            <li key={`uli-${keyBase}-${i}`}>{renderInline(item, `ul-${keyBase}-${i}`)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
    if (orderedItems.length > 0) {
      blocks.push(
        <ol key={`ol-${keyBase}`} className="list-decimal pl-5 space-y-1.5 text-[15px] leading-relaxed">
          {orderedItems.map((item, i) => (
            <li key={`oli-${keyBase}-${i}`}>{renderInline(item, `ol-${keyBase}-${i}`)}</li>
          ))}
        </ol>
      );
      orderedItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushLists(idx);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    const orderedMatch = line.match(/^\d+[.)]\s+(.*)$/);
    const headingMatch = line.match(/^#{1,3}\s+(.*)$/);

    if (bulletMatch) {
      if (orderedItems.length > 0) flushLists(idx);
      listItems.push(bulletMatch[1]);
      return;
    }

    if (orderedMatch) {
      if (listItems.length > 0) flushLists(idx);
      orderedItems.push(orderedMatch[1]);
      return;
    }

    flushLists(idx);

    if (headingMatch) {
      blocks.push(
        <h4 key={`h-${idx}`} className="text-[15px] font-semibold text-slate-900 dark:text-white pt-1">
          {renderInline(headingMatch[1], `h-${idx}`)}
        </h4>
      );
      return;
    }

    blocks.push(
      <p key={`p-${idx}`} className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
        {renderInline(line, `p-${idx}`)}
      </p>
    );
  });

  flushLists(lines.length);

  return <div className="space-y-2.5">{blocks}</div>;
}

export function SourceList({ sources }: { sources?: CitationSource[] }) {
  const safeSources = (sources ?? []).filter((s) => isSafeExternalUrl(s.url));
  if (safeSources.length === 0) return null;

  return (
    <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800/80">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
        Sources
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {safeSources.map((source) => (
          <a
            key={source.url}
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:underline max-w-[260px]"
          >
            <ExternalLink className="w-3 h-3 shrink-0" />
            <span className="truncate">{source.title || getHostname(source.url)}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

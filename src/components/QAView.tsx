import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowBigUp,
  HelpCircle,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
} from 'lucide-react';
import type { AnswerItem, CitationSource, QuestionItem, UserProfile } from '../types/xevora';
import {
  addQuestionAnswer,
  createQuestion,
  deleteQuestion,
  saveQuestionAiAnswer,
  subscribeQuestionAnswers,
  toggleQuestionUpvote,
} from '../lib/dataService';
import { formatRelativeTime } from '../lib/constants';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { Avatar } from './Avatar';
import { MarkdownText, SourceList } from './MarkdownText';

interface QAViewProps {
  currentUser: UserProfile;
  questions: QuestionItem[];
  onOpenProfile: (uid: string) => void;
  onError: (msg: string) => void;
  loading: boolean;
}

export function QAView({
  currentUser,
  questions,
  onOpenProfile,
  onError,
  loading,
}: QAViewProps) {
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [topic, setTopic] = useState('General');
  const [submitting, setSubmitting] = useState(false);
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const requestInstantAnswer = async (qId: string, qTitle: string, qDetails: string) => {
    setAnsweringId(qId);
    try {
      const res = await fetch('/api/ai/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: qTitle, details: qDetails }),
      });
      const data = (await res.json()) as {
        answer?: string;
        sources?: CitationSource[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate instant answer.');
      }
      if (data.answer) {
        await saveQuestionAiAnswer(qId, data.answer, data.sources ?? []);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Instant answer request failed.');
    } finally {
      setAnsweringId((prev) => (prev === qId ? null : prev));
    }
  };

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      onError('Please write a question of at least 3 characters.');
      return;
    }

    const qTitle = title.trim();
    const qDetails = details.trim();
    setSubmitting(true);
    try {
      const qId = await createQuestion(currentUser, {
        title: qTitle,
        details: qDetails,
        topic,
      });
      setTitle('');
      setDetails('');
      setExpandedId(qId);
      // Immediately fetch and persist AI instant answer
      void requestInstantAnswer(qId, qTitle, qDetails);
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Questions &amp; Instant Answers
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          যেকোনো প্রশ্ন করুন — সাথে সাথে AI থেকে সঠিক উত্তর পাবেন এবং বন্ধুরাও উত্তর দিতে পারবে।
        </p>
      </div>

      {/* Ask Form */}
      <form
        onSubmit={handleAsk}
        className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 space-y-3.5"
      >
        <input
          type="text"
          required
          minLength={3}
          maxLength={240}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ask any question… (যেমন: বাংলাদেশের সবচেয়ে বড় সেতু কোনটি?)"
          className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
        />
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={2}
          maxLength={1200}
          placeholder="Optional details or context…"
          className="w-full resize-none px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            aria-label="Question category"
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            {['General', 'Technology', 'Science', 'Education', 'Health', 'Career'].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={submitting || title.trim().length < 3}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Ask &amp; Get Instant Answer</span>
          </button>
        </div>
      </form>

      {/* Questions List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-40 rounded-xl bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 animate-pulse"
            />
          ))}
        </div>
      ) : questions.length === 0 ? (
        <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-10 text-center">
          <HelpCircle className="w-8 h-8 mx-auto text-slate-400 mb-3" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            No questions yet
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Post a question above and receive an instant grounded answer right away.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => {
            const isUpvoted = (q.upvotedBy ?? []).includes(currentUser.uid);
            const isOwner = q.authorId === currentUser.uid;
            const isGenerating = answeringId === q.id;
            const answersOpen = expandedId === q.id;

            return (
              <article
                key={q.id}
                className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(q.authorId)}
                    className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                  >
                    <Avatar name={q.authorName} src={q.authorPhoto} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {q.authorName}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{q.topic || 'General'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatRelativeTime(q.createdAt)}</span>
                      </div>
                    </div>
                  </button>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        deleteQuestion(q.id).catch((err) =>
                          onError(getFirebaseErrorMessage(err))
                        );
                      }}
                      aria-label="Delete question"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white leading-snug">
                  {q.title}
                </h3>
                {q.details && (
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                    {q.details}
                  </p>
                )}

                {/* Instant AI Answer */}
                <div className="mt-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800/70">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      Instant Answer
                    </span>
                    {!q.aiAnswer && !isGenerating && (
                      <button
                        type="button"
                        onClick={() => requestInstantAnswer(q.id, q.title, q.details)}
                        className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Generate Answer
                      </button>
                    )}
                  </div>

                  {isGenerating ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                      <span>Searching and preparing the answer…</span>
                    </div>
                  ) : q.aiAnswer ? (
                    <>
                      <MarkdownText content={q.aiAnswer} />
                      <SourceList sources={q.aiSources} />
                    </>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Instant answer not yet saved. Click Generate Answer to retry.
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-5">
                  <button
                    type="button"
                    onClick={() => {
                      toggleQuestionUpvote(q.id, currentUser.uid, isUpvoted).catch((err) =>
                        onError(getFirebaseErrorMessage(err))
                      );
                    }}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      isUpvoted
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400'
                    }`}
                  >
                    <ArrowBigUp className={`w-4 h-4 ${isUpvoted ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{q.upvotes || 0}</span>
                    <span>Upvote</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedId((prev) => (prev === q.id ? null : q.id))}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span className="tabular-nums">{q.answerCount || 0}</span>
                    <span>Community Answers</span>
                  </button>
                </div>

                {answersOpen && (
                  <CommunityAnswers
                    questionId={q.id}
                    currentUser={currentUser}
                    onError={onError}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CommunityAnswers({
  questionId,
  currentUser,
  onError,
}: {
  questionId: string;
  currentUser: UserProfile;
  onError: (msg: string) => void;
}) {
  const [answers, setAnswers] = useState<AnswerItem[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    return subscribeQuestionAnswers(questionId, setAnswers, (err) =>
      onError(getFirebaseErrorMessage(err))
    );
  }, [questionId, onError]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await addQuestionAnswer(questionId, currentUser, text);
      setText('');
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
      {answers.length > 0 && (
        <div className="space-y-3">
          {answers.map((ans) => (
            <div key={ans.id} className="flex gap-2.5 items-start">
              <Avatar name={ans.authorName} src={ans.authorPhoto} size="xs" />
              <div className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-900 rounded-lg px-3 py-2">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {ans.authorName}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-slate-400 tabular-nums">
                    {formatRelativeTime(ans.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {ans.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <Avatar name={currentUser.displayName} src={currentUser.photoURL} size="xs" />
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add your answer…"
          className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Submit answer"
          className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </form>
    </div>
  );
}

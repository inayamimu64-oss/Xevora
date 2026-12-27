import { useEffect, useState, type FormEvent } from 'react';
import { Globe, Loader2, Search, ArrowRight } from 'lucide-react';
import type {
  CitationSource,
  PostItem,
  QuestionItem,
  ReelItem,
  UserProfile,
} from '../types/xevora';
import { Avatar } from './Avatar';
import { MarkdownText, SourceList } from './MarkdownText';
import { formatRelativeTime } from '../lib/constants';

interface SearchEngineViewProps {
  initialQuery: string;
  users: UserProfile[];
  posts: PostItem[];
  reels: ReelItem[];
  questions: QuestionItem[];
  onOpenProfile: (uid: string) => void;
  onJumpToTab: (tab: 'feed' | 'reels' | 'qa') => void;
}

const SAMPLE_QUERIES = [
  'আজকের ঢাকার আবহাওয়া কেমন?',
  'How does Firebase Firestore work?',
  'What is the latest news in technology today?',
  'বাংলাদেশের সেরা দর্শনীয় স্থান কোনগুলো?',
];

export function SearchEngineView({
  initialQuery,
  users,
  posts,
  reels,
  questions,
  onOpenProfile,
  onJumpToTab,
}: SearchEngineViewProps) {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<CitationSource[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runSearch = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setActiveQuery(trimmed);
    setQueryInput(trimmed);
    setLoading(true);
    setError('');
    setAnswer('');
    setSources([]);

    try {
      const res = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = (await res.json()) as {
        answer?: string;
        sources?: CitationSource[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Search failed. Please try again.');
      }
      setAnswer(data.answer || 'No answer found.');
      setSources(data.sources ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach search service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery.trim() && initialQuery.trim() !== activeQuery) {
      void runSearch(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(queryInput);
  };

  const qLower = activeQuery.toLowerCase();
  const matchedUsers = qLower
    ? users.filter(
        (u) =>
          u.displayName.toLowerCase().includes(qLower) ||
          u.handle.toLowerCase().includes(qLower) ||
          u.bio.toLowerCase().includes(qLower)
      )
    : [];
  const matchedPosts = qLower
    ? posts.filter(
        (p) =>
          p.content.toLowerCase().includes(qLower) ||
          p.authorName.toLowerCase().includes(qLower) ||
          (p.topic || '').toLowerCase().includes(qLower)
      )
    : [];
  const matchedQuestions = qLower
    ? questions.filter(
        (q) =>
          q.title.toLowerCase().includes(qLower) ||
          q.details.toLowerCase().includes(qLower)
      )
    : [];
  const matchedReels = qLower
    ? reels.filter((r) => r.caption.toLowerCase().includes(qLower))
    : [];

  const totalCommunityMatches =
    matchedUsers.length + matchedPosts.length + matchedQuestions.length + matchedReels.length;

  return (
    <div className="space-y-6">
      {/* Search Hero Box */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 sm:p-7">
        <div className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400 mb-2">
          <Globe className="w-3.5 h-3.5" />
          <span>Web Search &amp; Community Index</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
          Search anything and get the right answer immediately.
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          যেকোনো বিষয় সার্চ করুন — ওয়েব তথ্য, মানুষ, পোস্ট, রিলস ও প্রশ্নের উত্তর একসাথে দেখুন।
        </p>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ask or search anything…"
              maxLength={500}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !queryInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
            <span>Search</span>
          </button>
        </form>

        {!activeQuery && (
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
            {SAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => void runSearch(sample)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Instant Answer Result */}
      {(loading || error || answer) && (
        <section className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Direct Answer
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
              “{activeQuery}”
            </span>
          </div>

          {loading ? (
            <div className="space-y-2.5 py-2">
              <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            </div>
          ) : error ? (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          ) : (
            <>
              <MarkdownText content={answer} />
              <SourceList sources={sources} />
            </>
          )}
        </section>
      )}

      {/* Community Search Results */}
      {activeQuery && totalCommunityMatches > 0 && (
        <section className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Matches on Xevora
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {totalCommunityMatches} found
            </span>
          </div>

          {matchedUsers.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">People</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {matchedUsers.slice(0, 4).map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => onOpenProfile(u.uid)}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 text-left transition-colors cursor-pointer"
                  >
                    <Avatar name={u.displayName} src={u.photoURL} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {u.displayName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        @{u.handle}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedPosts.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Posts</span>
                <button
                  type="button"
                  onClick={() => onJumpToTab('feed')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Open Feed
                </button>
              </div>
              <div className="space-y-2">
                {matchedPosts.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {p.authorName} · {formatRelativeTime(p.createdAt)}
                    </div>
                    <p className="line-clamp-2">{p.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {matchedQuestions.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Questions</span>
                <button
                  type="button"
                  onClick={() => onJumpToTab('qa')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Open Q&amp;A
                </button>
              </div>
              <div className="space-y-2">
                {matchedQuestions.slice(0, 4).map((q) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200"
                  >
                    <div className="font-medium">{q.title}</div>
                    {q.aiAnswer && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {q.aiAnswer}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {matchedReels.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Reels</span>
                <button
                  type="button"
                  onClick={() => onJumpToTab('reels')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Open Reels
                </button>
              </div>
              <div className="space-y-2">
                {matchedReels.slice(0, 3).map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200"
                  >
                    {r.caption}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import {
  Heart,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { CommentItem, ReelItem, UserProfile } from '../types/xevora';
import {
  addReelComment,
  createReel,
  deleteReel,
  subscribeReelComments,
  toggleReelLike,
} from '../lib/dataService';
import {
  ASSETS,
  REEL_POSTER_OPTIONS,
  extractYouTubeEmbedUrl,
  formatRelativeTime,
  isValidMediaUrl,
} from '../lib/constants';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { Avatar } from './Avatar';

interface ReelsViewProps {
  currentUser: UserProfile;
  reels: ReelItem[];
  onOpenProfile: (uid: string) => void;
  onError: (msg: string) => void;
  loading: boolean;
}

export function ReelsView({
  currentUser,
  reels,
  onOpenProfile,
  onError,
  loading,
}: ReelsViewProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [videoURL, setVideoURL] = useState('');
  const [posterURL, setPosterURL] = useState<string>(ASSETS.reelCity);
  const [posting, setPosting] = useState(false);
  const [muted, setMuted] = useState(true);
  const [activeCommentReelId, setActiveCommentReelId] = useState<string | null>(null);

  const handlePublishReel = async (e: FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;
    if (videoURL.trim() && !isValidMediaUrl(videoURL)) {
      onError('Please enter a valid https:// video URL (MP4 or YouTube Shorts).');
      return;
    }

    setPosting(true);
    try {
      await createReel(currentUser, {
        caption,
        videoURL: videoURL.trim(),
        posterURL,
      });
      setCaption('');
      setVideoURL('');
      setPosterURL(ASSETS.reelCity);
      setComposerOpen(false);
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Reels
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Short videos and visual moments shared by the community
          </p>
        </div>
        <button
          type="button"
          onClick={() => setComposerOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {composerOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{composerOpen ? 'Close' : 'Post Reel'}</span>
        </button>
      </div>

      {composerOpen && (
        <form
          onSubmit={handlePublishReel}
          className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 space-y-4"
        >
          <div>
            <label htmlFor="reel-caption" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Caption
            </label>
            <input
              id="reel-caption"
              type="text"
              required
              maxLength={500}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Describe your reel…"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="reel-video" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Video URL (optional — MP4 or YouTube / Shorts link)
            </label>
            <input
              id="reel-video"
              type="url"
              value={videoURL}
              onChange={(e) => setVideoURL(e.target.value)}
              placeholder="https://example.com/video.mp4 or https://youtube.com/shorts/..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Cover Image
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {REEL_POSTER_OPTIONS.map((opt) => (
                <button
                  key={opt.url}
                  type="button"
                  onClick={() => setPosterURL(opt.url)}
                  className={`relative rounded-lg overflow-hidden aspect-[4/3] border-2 transition-colors cursor-pointer ${
                    posterURL === opt.url
                      ? 'border-blue-600'
                      : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <img
                    src={opt.url}
                    alt={opt.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1 text-[11px] font-medium text-white text-left truncate">
                    {opt.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={posting || !caption.trim()}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {posting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Publish Reel</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="max-w-sm mx-auto h-[540px] rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : reels.length === 0 ? (
        <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-10 text-center">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            No reels posted yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Share a short MP4 video, YouTube Short, or visual story to start the reels feed.
          </p>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Post First Reel</span>
          </button>
        </div>
      ) : (
        <div className="max-w-[400px] mx-auto space-y-6">
          {reels.map((reel) => {
            const isLiked = (reel.likedBy ?? []).includes(currentUser.uid);
            const isOwner = reel.authorId === currentUser.uid;
            const ytEmbed = reel.videoURL ? extractYouTubeEmbedUrl(reel.videoURL) : null;
            const commentsOpen = activeCommentReelId === reel.id;

            return (
              <article
                key={reel.id}
                className="reel-item rounded-2xl overflow-hidden bg-slate-950 border border-slate-200/80 dark:border-slate-800/80"
              >
                <div className="relative aspect-[9/14] w-full bg-slate-950 overflow-hidden">
                  {ytEmbed ? (
                    <iframe
                      src={ytEmbed}
                      title={reel.caption}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  ) : reel.videoURL ? (
                    <video
                      src={reel.videoURL}
                      poster={reel.posterURL || ASSETS.reelCity}
                      controls
                      loop
                      muted={muted}
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={reel.posterURL || ASSETS.reelCity}
                      alt={reel.caption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}

                  {/* Measured Contrast Scrim */}
                  {!ytEmbed && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
                  )}

                  {/* Audio toggle for MP4 videos */}
                  {reel.videoURL && !ytEmbed && (
                    <button
                      type="button"
                      onClick={() => setMuted((prev) => !prev)}
                      aria-label={muted ? 'Unmute video' : 'Mute video'}
                      className="absolute top-3.5 right-3.5 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors cursor-pointer"
                    >
                      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  )}

                  {/* Bottom overlay author + caption */}
                  {!ytEmbed && (
                    <div className="absolute inset-x-0 bottom-0 p-4 pr-16 flex flex-col justify-end">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(reel.authorId)}
                        className="flex items-center gap-2.5 text-left cursor-pointer"
                      >
                        <Avatar name={reel.authorName} src={reel.authorPhoto} size="sm" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {reel.authorName}
                          </div>
                          <div className="text-[11px] text-slate-300 truncate">
                            @{reel.authorHandle} · {formatRelativeTime(reel.createdAt)}
                          </div>
                        </div>
                      </button>
                      <p className="mt-2 text-sm text-slate-100 leading-snug line-clamp-3">
                        {reel.caption}
                      </p>
                    </div>
                  )}

                  {/* Right rail actions */}
                  <div className="absolute right-3 bottom-4 flex flex-col items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        toggleReelLike(reel.id, currentUser.uid, isLiked).catch((err) =>
                          onError(getFirebaseErrorMessage(err))
                        );
                      }}
                      className="flex flex-col items-center gap-1 text-white cursor-pointer"
                      aria-label={isLiked ? 'Unlike reel' : 'Like reel'}
                    >
                      <span
                        className={`p-2.5 rounded-full bg-black/50 hover:bg-black/70 transition-colors ${
                          isLiked ? 'text-rose-400' : 'text-white'
                        }`}
                      >
                        <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                      </span>
                      <span className="text-[11px] font-medium tabular-nums">
                        {reel.likeCount || 0}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setActiveCommentReelId((prev) => (prev === reel.id ? null : reel.id))
                      }
                      className="flex flex-col items-center gap-1 text-white cursor-pointer"
                      aria-label="Toggle reel comments"
                    >
                      <span className="p-2.5 rounded-full bg-black/50 hover:bg-black/70 transition-colors">
                        <MessageSquare className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] font-medium tabular-nums">
                        {reel.commentCount || 0}
                      </span>
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteReel(reel.id).catch((err) =>
                            onError(getFirebaseErrorMessage(err))
                          );
                        }}
                        className="p-2.5 rounded-full bg-black/50 text-slate-200 hover:text-red-400 hover:bg-black/70 transition-colors cursor-pointer"
                        aria-label="Delete reel"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {ytEmbed && (
                  <div className="px-4 py-3 bg-white dark:bg-[#121826] border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {reel.authorName}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                        {reel.caption}
                      </p>
                    </div>
                  </div>
                )}

                {commentsOpen && (
                  <ReelCommentsPanel
                    reelId={reel.id}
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

function ReelCommentsPanel({
  reelId,
  currentUser,
  onError,
}: {
  reelId: string;
  currentUser: UserProfile;
  onError: (msg: string) => void;
}) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    return subscribeReelComments(reelId, setComments, (err) =>
      onError(getFirebaseErrorMessage(err))
    );
  }, [reelId, onError]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await addReelComment(reelId, currentUser, text);
      setText('');
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#121826] p-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-3">
      <div className="max-h-48 overflow-y-auto space-y-2.5 pr-1">
        {comments.length === 0 ? (
          <p className="text-xs text-slate-400">No comments yet.</p>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="flex gap-2 items-start">
              <Avatar name={c.authorName} src={c.authorPhoto} size="xs" />
              <div className="min-w-0 flex-1">
                <div className="text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {c.authorName}
                  </span>
                  <span className="mx-1 text-slate-400">·</span>
                  <span className="text-slate-400 tabular-nums">
                    {formatRelativeTime(c.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 break-words">
                  {c.text}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a comment…"
          className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send comment"
          className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer"
        >
          {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
        </button>
      </form>
    </div>
  );
}

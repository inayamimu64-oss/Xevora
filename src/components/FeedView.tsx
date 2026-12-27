import { useEffect, useState, type FormEvent } from 'react';
import {
  Heart,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type { CommentItem, PostItem, UserProfile } from '../types/xevora';
import {
  addPostComment,
  createPost,
  deletePost,
  subscribePostComments,
  togglePostLike,
} from '../lib/dataService';
import {
  ASSETS,
  extractYouTubeEmbedUrl,
  formatRelativeTime,
  isValidMediaUrl,
} from '../lib/constants';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { Avatar } from './Avatar';

interface FeedViewProps {
  currentUser: UserProfile;
  posts: PostItem[];
  friendIds: Set<string>;
  onOpenProfile: (uid: string) => void;
  onError: (msg: string) => void;
  loading: boolean;
}

const TOPICS = ['General', 'Technology', 'Question', 'Lifestyle', 'Photography', 'News'] as const;

export function FeedView({
  currentUser,
  posts,
  friendIds,
  onOpenProfile,
  onError,
  loading,
}: FeedViewProps) {
  const [filter, setFilter] = useState<'all' | 'friends'>('all');
  const [content, setContent] = useState('');
  const [mediaURL, setMediaURL] = useState('');
  const [mediaType, setMediaType] = useState<'none' | 'image' | 'video'>('none');
  const [topic, setTopic] = useState<string>('General');
  const [posting, setPosting] = useState(false);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);

  const visiblePosts =
    filter === 'friends'
      ? posts.filter((p) => p.authorId === currentUser.uid || friendIds.has(p.authorId))
      : posts;

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (mediaType !== 'none' && mediaURL.trim() && !isValidMediaUrl(mediaURL)) {
      onError('Please enter a valid https:// image or video URL.');
      return;
    }

    setPosting(true);
    try {
      await createPost(currentUser, {
        content,
        mediaURL: mediaType !== 'none' ? mediaURL.trim() : '',
        mediaType: mediaURL.trim() ? mediaType : 'none',
        topic,
      });
      setContent('');
      setMediaURL('');
      setMediaType('none');
      setTopic('General');
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Post Composer */}
      <form
        onSubmit={handlePublish}
        className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5"
      >
        <div className="flex gap-3.5">
          <Avatar name={currentUser.displayName} src={currentUser.photoURL} size="md" />
          <div className="flex-1 min-w-0">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
              maxLength={3000}
              placeholder="Share an update, thought, or photo… (যেকোনো কিছু লিখুন)"
              className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />

            {mediaType !== 'none' && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="url"
                  value={mediaURL}
                  onChange={(e) => setMediaURL(e.target.value)}
                  placeholder={
                    mediaType === 'image'
                      ? 'Paste image URL (https://...)'
                      : 'Paste MP4 or YouTube video URL (https://...)'
                  }
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                />
                {mediaType === 'image' && (
                  <button
                    type="button"
                    onClick={() => setMediaURL(ASSETS.postWorkspace)}
                    className="px-2.5 py-2 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sample Photo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMediaType('none');
                    setMediaURL('');
                  }}
                  aria-label="Remove media"
                  className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMediaType(mediaType === 'image' ? 'none' : 'image')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mediaType === 'image'
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMediaType(mediaType === 'video' ? 'none' : 'video')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mediaType === 'video'
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Video</span>
                </button>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  aria-label="Select topic"
                  className="ml-1 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-600 dark:text-slate-300 focus:outline-none cursor-pointer"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={posting || !content.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {posting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Publish Post</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-slate-900 rounded-lg">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'all'
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Posts
          </button>
          <button
            type="button"
            onClick={() => setFilter('friends')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'friends'
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Friends Only
          </button>
        </div>

        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {visiblePosts.length} {visiblePosts.length === 1 ? 'post' : 'posts'}
        </span>
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-44 rounded-xl bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 animate-pulse p-5"
            />
          ))}
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-10 text-center">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {filter === 'friends' ? 'No friend posts yet' : 'No posts yet'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {filter === 'friends'
              ? 'Add friends from the Friends tab or switch to All Posts to see community updates.'
              : 'Share your first post above to start the conversation on Xevora.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              commentsOpen={openCommentsPostId === post.id}
              onToggleComments={() =>
                setOpenCommentsPostId((prev) => (prev === post.id ? null : post.id))
              }
              onOpenProfile={onOpenProfile}
              onError={onError}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface PostCardProps {
  post: PostItem;
  currentUser: UserProfile;
  commentsOpen: boolean;
  onToggleComments: () => void;
  onOpenProfile: (uid: string) => void;
  onError: (msg: string) => void;
}

function PostCard({
  post,
  currentUser,
  commentsOpen,
  onToggleComments,
  onOpenProfile,
  onError,
}: PostCardProps) {
  const isLiked = (post.likedBy ?? []).includes(currentUser.uid);
  const isOwner = post.authorId === currentUser.uid;
  const [imgFailed, setImgFailed] = useState(false);

  const ytEmbed =
    post.mediaType === 'video' && post.mediaURL ? extractYouTubeEmbedUrl(post.mediaURL) : null;

  const handleLike = async () => {
    try {
      await togglePostLike(post.id, currentUser.uid, isLiked);
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    try {
      await deletePost(post.id);
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    }
  };

  return (
    <article className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5">
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpenProfile(post.authorId)}
          className="flex items-center gap-3 text-left group cursor-pointer min-w-0"
        >
          <Avatar name={post.authorName} src={post.authorPhoto} size="md" />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
              {post.authorName}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span>@{post.authorHandle}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatRelativeTime(post.createdAt)}</span>
              {post.topic && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{post.topic}</span>
                </>
              )}
            </div>
          </div>
        </button>

        {isOwner && (
          <button
            type="button"
            onClick={handleDelete}
            aria-label="Delete post"
            className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="mt-3.5 text-[15px] leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
        {post.content}
      </p>

      {post.mediaURL && post.mediaType === 'image' && !imgFailed && (
        <div className="mt-3.5 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 max-h-[460px]">
          <img
            src={post.mediaURL}
            alt="Post attachment"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full max-h-[460px] object-cover"
          />
        </div>
      )}

      {post.mediaURL && post.mediaType === 'video' && (
        <div className="mt-3.5 rounded-lg overflow-hidden bg-black aspect-video">
          {ytEmbed ? (
            <iframe
              src={ytEmbed}
              title="Embedded video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <video
              src={post.mediaURL}
              controls
              playsInline
              className="w-full h-full object-contain"
            />
          )}
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-5">
        <button
          type="button"
          onClick={handleLike}
          className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
            isLiked
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          <span className="tabular-nums">{post.likeCount || 0}</span>
          <span>{isLiked ? 'Liked' : 'Like'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleComments}
          className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
            commentsOpen
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="tabular-nums">{post.commentCount || 0}</span>
          <span>Comments</span>
        </button>
      </div>

      {commentsOpen && (
        <PostCommentsSection
          postId={post.id}
          currentUser={currentUser}
          onError={onError}
        />
      )}
    </article>
  );
}

function PostCommentsSection({
  postId,
  currentUser,
  onError,
}: {
  postId: string;
  currentUser: UserProfile;
  onError: (msg: string) => void;
}) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const unsub = subscribePostComments(postId, setComments, (err) =>
      onError(getFirebaseErrorMessage(err))
    );
    return unsub;
  }, [postId, onError]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await addPostComment(postId, currentUser, text);
      setText('');
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
      {comments.length > 0 ? (
        <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
          {comments.map((comment) => (
            <div key={comment.id} className="flex gap-2.5 items-start">
              <Avatar name={comment.authorName} src={comment.authorPhoto} size="xs" />
              <div className="min-w-0 flex-1 bg-slate-50 dark:bg-slate-900 rounded-lg px-3 py-2">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white truncate">
                    {comment.authorName}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-slate-400 tabular-nums shrink-0">
                    {formatRelativeTime(comment.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-300 break-words">
                  {comment.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-400">No comments yet. Be the first to reply.</p>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <Avatar name={currentUser.displayName} src={currentUser.photoURL} size="xs" />
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a comment…"
          maxLength={1000}
          className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send comment"
          className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition-colors cursor-pointer"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </form>
    </div>
  );
}

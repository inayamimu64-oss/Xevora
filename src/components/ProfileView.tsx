import { useState, type FormEvent } from 'react';
import {
  Check,
  Edit3,
  Loader2,
  MapPin,
  MessageCircle,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  FriendRequestItem,
  PostItem,
  QuestionItem,
  ReelItem,
  UserProfile,
} from '../types/xevora';
import {
  acceptFriendRequest,
  removeFriendRequest,
  sendFriendRequest,
  updateUserProfile,
} from '../lib/dataService';
import { ASSETS, formatRelativeTime, isValidMediaUrl } from '../lib/constants';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { Avatar } from './Avatar';

interface ProfileViewProps {
  profile: UserProfile;
  currentUser: UserProfile;
  posts: PostItem[];
  reels: ReelItem[];
  questions: QuestionItem[];
  friendsCount: number;
  isFriend: boolean;
  incomingReq?: FriendRequestItem;
  outgoingReq?: FriendRequestItem;
  onStartChat: (user: UserProfile) => void;
  onProfileUpdated: (updated: UserProfile) => void;
  onError: (msg: string) => void;
}

export function ProfileView({
  profile,
  currentUser,
  posts,
  reels,
  questions,
  friendsCount,
  isFriend,
  incomingReq,
  outgoingReq,
  onStartChat,
  onProfileUpdated,
  onError,
}: ProfileViewProps) {
  const isMe = profile.uid === currentUser.uid;
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<'posts' | 'reels' | 'qa'>('posts');
  const [saving, setSaving] = useState(false);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [location, setLocation] = useState(profile.location);
  const [photoURL, setPhotoURL] = useState(profile.photoURL);
  const [coverURL, setCoverURL] = useState(profile.coverURL || ASSETS.defaultCover);

  const userPosts = posts.filter((p) => p.authorId === profile.uid);
  const userReels = reels.filter((r) => r.authorId === profile.uid);
  const userQuestions = questions.filter((q) => q.authorId === profile.uid);

  const handleOpenEdit = () => {
    setDisplayName(profile.displayName);
    setHandle(profile.handle);
    setBio(profile.bio);
    setLocation(profile.location);
    setPhotoURL(profile.photoURL);
    setCoverURL(profile.coverURL || ASSETS.defaultCover);
    setEditing(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      onError('Display name cannot be empty.');
      return;
    }
    if (photoURL.trim() && !isValidMediaUrl(photoURL)) {
      onError('Please enter a valid https:// avatar photo URL.');
      return;
    }
    if (coverURL.trim() && !isValidMediaUrl(coverURL)) {
      onError('Please enter a valid https:// cover image URL.');
      return;
    }

    setSaving(true);
    try {
      const updates = {
        displayName: displayName.trim().slice(0, 80),
        handle: handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || profile.handle,
        bio: bio.trim().slice(0, 300),
        location: location.trim().slice(0, 80),
        photoURL: photoURL.trim(),
        coverURL: coverURL.trim() || ASSETS.defaultCover,
      };
      await updateUserProfile(currentUser.uid, updates);
      onProfileUpdated({ ...profile, ...updates });
      setEditing(false);
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Header Card */}
      <section className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden">
        <div className="h-44 sm:h-52 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <img
            src={profile.coverURL || ASSETS.defaultCover}
            alt={`${profile.displayName} cover`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="px-6 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-12 mb-4">
            <Avatar
              name={profile.displayName}
              src={profile.photoURL}
              size="xl"
              className="ring-4 ring-white dark:ring-[#121826]"
            />

            <div className="flex items-center gap-2 pt-2">
              {isMe ? (
                <button
                  type="button"
                  onClick={handleOpenEdit}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <>
                  {isFriend ? (
                    <button
                      type="button"
                      onClick={() => onStartChat(profile)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Message</span>
                    </button>
                  ) : incomingReq ? (
                    <button
                      type="button"
                      onClick={() => {
                        acceptFriendRequest(incomingReq).catch((err) =>
                          onError(getFirebaseErrorMessage(err))
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept Request</span>
                    </button>
                  ) : outgoingReq ? (
                    <button
                      type="button"
                      onClick={() => {
                        removeFriendRequest(outgoingReq.id).catch((err) =>
                          onError(getFirebaseErrorMessage(err))
                        );
                      }}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      Cancel Request
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        sendFriendRequest(currentUser, profile).catch((err) =>
                          onError(getFirebaseErrorMessage(err))
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Add Friend</span>
                    </button>
                  )}

                  {!isFriend && (
                    <button
                      type="button"
                      onClick={() => onStartChat(profile)}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Chat
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {profile.displayName}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>@{profile.handle}</span>
            {profile.location && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {profile.location}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>Joined {new Date(profile.createdAt).toLocaleDateString()}</span>
          </div>

          {profile.bio && (
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 max-w-2xl">
              {profile.bio}
            </p>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
            <span>
              <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {userPosts.length}
              </strong>{' '}
              posts
            </span>
            <span>
              <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {userReels.length}
              </strong>{' '}
              reels
            </span>
            <span>
              <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {userQuestions.length}
              </strong>{' '}
              questions
            </span>
            {isMe && (
              <span>
                <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {friendsCount}
                </strong>{' '}
                friends
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Edit Profile Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Profile</h3>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Username Handle
              </label>
              <input
                type="text"
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Bio
            </label>
            <textarea
              rows={2}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write a short bio about yourself…"
              className="w-full resize-none px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Dhaka, Bangladesh"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Avatar Photo URL
              </label>
              <input
                type="url"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Cover Image URL
              </label>
              <input
                type="url"
                value={coverURL}
                onChange={(e) => setCoverURL(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      )}

      {/* Content Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-slate-900 rounded-lg">
        {(
          [
            { id: 'posts', label: `Posts (${userPosts.length})` },
            { id: 'reels', label: `Reels (${userReels.length})` },
            { id: 'qa', label: `Questions (${userQuestions.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              tab === item.id
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'posts' && (
        <div className="space-y-3">
          {userPosts.length === 0 ? (
            <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No posts yet.
            </div>
          ) : (
            userPosts.map((p) => (
              <div
                key={p.id}
                className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-4"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  {formatRelativeTime(p.createdAt)} · {p.topic || 'General'}
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                  {p.content}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'reels' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {userReels.length === 0 ? (
            <div className="col-span-full bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No reels yet.
            </div>
          ) : (
            userReels.map((r) => (
              <div
                key={r.id}
                className="relative aspect-[9/14] rounded-xl overflow-hidden bg-slate-900"
              >
                <img
                  src={r.posterURL || ASSETS.reelCity}
                  alt={r.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/80 to-transparent text-xs text-white line-clamp-2">
                  {r.caption}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'qa' && (
        <div className="space-y-3">
          {userQuestions.length === 0 ? (
            <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No questions asked yet.
            </div>
          ) : (
            userQuestions.map((q) => (
              <div
                key={q.id}
                className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-4"
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {q.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {formatRelativeTime(q.createdAt)} · {q.upvotes || 0} upvotes
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

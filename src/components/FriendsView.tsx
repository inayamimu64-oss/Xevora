import { useState } from 'react';
import {
  Check,
  MessageCircle,
  Search,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import type { FriendRequestItem, UserProfile } from '../types/xevora';
import {
  acceptFriendRequest,
  removeFriendRequest,
  sendFriendRequest,
  unfriend,
} from '../lib/dataService';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { Avatar } from './Avatar';

interface FriendsViewProps {
  currentUser: UserProfile;
  users: UserProfile[];
  friendIds: Set<string>;
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  onOpenProfile: (uid: string) => void;
  onStartChat: (user: UserProfile) => void;
  onError: (msg: string) => void;
}

export function FriendsView({
  currentUser,
  users,
  friendIds,
  incomingRequests,
  outgoingRequests,
  onOpenProfile,
  onStartChat,
  onError,
}: FriendsViewProps) {
  const [subTab, setSubTab] = useState<'discover' | 'requests' | 'friends'>('discover');
  const [filterText, setFilterText] = useState('');

  const outgoingByToUid = new Map(outgoingRequests.map((r) => [r.toUid, r]));
  const incomingByFromUid = new Map(incomingRequests.map((r) => [r.fromUid, r]));

  const queryLower = filterText.trim().toLowerCase();
  const matchesQuery = (u: UserProfile) =>
    !queryLower ||
    u.displayName.toLowerCase().includes(queryLower) ||
    u.handle.toLowerCase().includes(queryLower) ||
    (u.location || '').toLowerCase().includes(queryLower);

  const others = users.filter((u) => u.uid !== currentUser.uid && matchesQuery(u));
  const myFriends = users.filter((u) => friendIds.has(u.uid) && matchesQuery(u));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Friends &amp; People
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Find members, manage friend requests, and start conversations
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter people…"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-slate-900 rounded-lg">
        {(
          [
            { id: 'discover', label: `People (${others.length})` },
            { id: 'requests', label: `Requests (${incomingRequests.length})` },
            { id: 'friends', label: `My Friends (${myFriends.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              subTab === tab.id
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'requests' && (
        <div className="space-y-3">
          {incomingRequests.length === 0 ? (
            <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No pending friend requests right now.
            </div>
          ) : (
            incomingRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenProfile(req.fromUid)}
                  className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                >
                  <Avatar name={req.fromName} src={req.fromPhoto} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {req.fromName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      @{req.fromHandle}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      acceptFriendRequest(req).catch((err) =>
                        onError(getFirebaseErrorMessage(err))
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      removeFriendRequest(req.id).catch((err) =>
                        onError(getFirebaseErrorMessage(err))
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Decline</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'friends' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myFriends.length === 0 ? (
            <div className="md:col-span-2 bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              You have not added any friends yet. Send a request from the People tab.
            </div>
          ) : (
            myFriends.map((friend) => (
              <div
                key={friend.uid}
                className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onOpenProfile(friend.uid)}
                  className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                >
                  <Avatar name={friend.displayName} src={friend.photoURL} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {friend.displayName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      @{friend.handle}
                      {friend.location ? ` · ${friend.location}` : ''}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStartChat(friend)}
                    aria-label={`Message ${friend.displayName}`}
                    className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/60 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      unfriend(currentUser.uid, friend.uid).catch((err) =>
                        onError(getFirebaseErrorMessage(err))
                      );
                    }}
                    aria-label={`Remove ${friend.displayName}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <UserMinus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'discover' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {others.length === 0 ? (
            <div className="md:col-span-2 bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No other members found yet. Invite friends to join Xevora using your live link.
            </div>
          ) : (
            others.map((user) => {
              const isFriend = friendIds.has(user.uid);
              const outgoing = outgoingByToUid.get(user.uid);
              const incoming = incomingByFromUid.get(user.uid);

              return (
                <div
                  key={user.uid}
                  className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(user.uid)}
                    className="flex items-start gap-3 text-left cursor-pointer"
                  >
                    <Avatar name={user.displayName} src={user.photoURL} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {user.displayName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        @{user.handle}
                        {user.location ? ` · ${user.location}` : ''}
                      </div>
                      {user.bio && (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {user.bio}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    {isFriend ? (
                      <button
                        type="button"
                        onClick={() => onStartChat(user)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Message</span>
                      </button>
                    ) : incoming ? (
                      <button
                        type="button"
                        onClick={() => {
                          acceptFriendRequest(incoming).catch((err) =>
                            onError(getFirebaseErrorMessage(err))
                          );
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept Request</span>
                      </button>
                    ) : outgoing ? (
                      <button
                        type="button"
                        onClick={() => {
                          removeFriendRequest(outgoing.id).catch((err) =>
                            onError(getFirebaseErrorMessage(err))
                          );
                        }}
                        className="flex-1 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Cancel Request
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          sendFriendRequest(currentUser, user).catch((err) =>
                            onError(getFirebaseErrorMessage(err))
                          );
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Add Friend</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onStartChat(user)}
                      className="py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Chat
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

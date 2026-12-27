import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Bot,
  Check,
  Film,
  HelpCircle,
  Home,
  Loader2,
  LogOut,
  MessageSquare,
  Moon,
  Search,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { auth, getFirebaseErrorMessage } from './lib/firebase';
import {
  acceptFriendRequest,
  ensureChatThread,
  ensureUserProfile,
  removeFriendRequest,
  subscribeChats,
  subscribeFriendships,
  subscribeIncomingRequests,
  subscribeOutgoingRequests,
  subscribePosts,
  subscribeQuestions,
  subscribeReels,
  subscribeUsers,
} from './lib/dataService';
import type {
  AppTab,
  ChatSummary,
  FriendRequestItem,
  FriendshipItem,
  PostItem,
  QuestionItem,
  ReelItem,
  UserProfile,
} from './types/xevora';
import { AuthScreen } from './components/AuthScreen';
import { Avatar } from './components/Avatar';
import { FeedView } from './components/FeedView';
import { ReelsView } from './components/ReelsView';
import { QAView } from './components/QAView';
import { FriendsView } from './components/FriendsView';
import { ChatView } from './components/ChatView';
import { SearchEngineView } from './components/SearchEngineView';
import { AiAssistantView } from './components/AiAssistantView';
import { ProfileView } from './components/ProfileView';

export default function App() {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('xevora_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [viewingProfileUid, setViewingProfileUid] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [globalSearchInput, setGlobalSearchInput] = useState('');
  const [submittedSearchQuery, setSubmittedSearchQuery] = useState('');
  const [quickQuestion, setQuickQuestion] = useState('');

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [reels, setReels] = useState<ReelItem[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestItem[]>([]);
  const [friendships, setFriendships] = useState<FriendshipItem[]>([]);
  const [chats, setChats] = useState<ChatSummary[]>([]);

  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingReels, setLoadingReels] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [toastError, setToastError] = useState('');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('xevora_theme', dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [dark]);

  const showError = useCallback((message: string) => {
    setToastError(message);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCurrentUser(null);
        setAuthReady(true);
        return;
      }
      try {
        const profile = await ensureUserProfile(firebaseUser);
        setCurrentUser(profile);
      } catch (err) {
        showError(getFirebaseErrorMessage(err));
        setCurrentUser({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Member',
          handle: `user_${firebaseUser.uid.slice(0, 6).toLowerCase()}`,
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || '',
          coverURL: '',
          bio: '',
          location: '',
          createdAt: Date.now(),
        });
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [showError]);

  // Firestore real-time subscriptions once authenticated
  useEffect(() => {
    if (!currentUser?.uid) return;
    const uid = currentUser.uid;
    const onErr = (err: unknown) => showError(getFirebaseErrorMessage(err));

    const unsubs = [
      subscribeUsers(setUsers, onErr),
      subscribePosts(
        (list) => {
          setPosts(list);
          setLoadingPosts(false);
        },
        (err) => {
          setLoadingPosts(false);
          onErr(err);
        }
      ),
      subscribeReels(
        (list) => {
          setReels(list);
          setLoadingReels(false);
        },
        (err) => {
          setLoadingReels(false);
          onErr(err);
        }
      ),
      subscribeQuestions(
        (list) => {
          setQuestions(list);
          setLoadingQuestions(false);
        },
        (err) => {
          setLoadingQuestions(false);
          onErr(err);
        }
      ),
      subscribeIncomingRequests(uid, setIncomingRequests, onErr),
      subscribeOutgoingRequests(uid, setOutgoingRequests, onErr),
      subscribeFriendships(uid, setFriendships, onErr),
      subscribeChats(uid, setChats, onErr),
    ];

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [currentUser?.uid, showError]);

  const friendIds = useMemo(() => {
    const set = new Set<string>();
    if (!currentUser) return set;
    for (const f of friendships) {
      const other = f.users.find((u) => u !== currentUser.uid);
      if (other) set.add(other);
    }
    return set;
  }, [friendships, currentUser]);

  const handleOpenProfile = (uid: string) => {
    setViewingProfileUid(uid);
    setActiveTab('profile');
  };

  const handleStartChat = async (target: UserProfile) => {
    if (!currentUser) return;
    try {
      const chatId = await ensureChatThread(currentUser, target);
      setActiveChatId(chatId);
      setActiveTab('chat');
    } catch (err) {
      showError(getFirebaseErrorMessage(err));
    }
  };

  const handleGlobalSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = globalSearchInput.trim();
    if (!q) return;
    setSubmittedSearchQuery(q);
    setActiveTab('search');
  };

  const handleQuickAskSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = quickQuestion.trim();
    if (!q) return;
    setSubmittedSearchQuery(q);
    setGlobalSearchInput(q);
    setQuickQuestion('');
    setActiveTab('search');
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveTab('feed');
      setViewingProfileUid(null);
      setActiveChatId(null);
    } catch (err) {
      showError(getFirebaseErrorMessage(err));
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B0F17] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen dark={dark} onToggleTheme={() => setDark((prev) => !prev)} />;
  }

  const profileToView =
    users.find((u) => u.uid === (viewingProfileUid || currentUser.uid)) ?? currentUser;

  const incomingForViewed = incomingRequests.find((r) => r.fromUid === profileToView.uid);
  const outgoingForViewed = outgoingRequests.find((r) => r.toUid === profileToView.uid);

  const navItems: Array<{ id: AppTab; label: string; icon: typeof Home; count?: number }> = [
    { id: 'feed', label: 'Feed', icon: Home },
    { id: 'reels', label: 'Reels', icon: Film },
    { id: 'qa', label: 'Q&A', icon: HelpCircle },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'ai', label: 'Xevora AI', icon: Bot },
    { id: 'friends', label: 'Friends', icon: Users, count: incomingRequests.length || undefined },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const showRightRail = activeTab !== 'chat' && activeTab !== 'ai';
  const suggestedPeople = users
    .filter(
      (u) =>
        u.uid !== currentUser.uid &&
        !friendIds.has(u.uid) &&
        !outgoingRequests.some((r) => r.toUid === u.uid) &&
        !incomingRequests.some((r) => r.fromUid === u.uid)
    )
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-15 bg-white/95 dark:bg-[#0F1523]/95 backdrop-blur border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('feed');
              setViewingProfileUid(null);
            }}
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Xevora
          </button>

          {/* Instant Search Engine Input */}
          <form onSubmit={handleGlobalSearch} className="flex-1 max-w-md hidden sm:block">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearchInput}
                onChange={(e) => setGlobalSearchInput(e.target.value)}
                placeholder="Search anything or ask Xevora…"
                className="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-100/90 dark:bg-slate-900 border border-transparent focus:border-blue-600 focus:bg-white dark:focus:bg-[#121826] text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none transition-colors"
              />
            </div>
          </form>

          {/* Right Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDark((prev) => !prev)}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => handleOpenProfile(currentUser.uid)}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Avatar name={currentUser.displayName} src={currentUser.photoURL} size="xs" />
              <span className="hidden md:inline text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[110px] truncate whitespace-nowrap">
                {currentUser.displayName}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Non-blocking Error Banner */}
      {toastError && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-3">
          <div className="flex items-start justify-between gap-3 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/70 text-xs text-red-700 dark:text-red-300">
            <span className="leading-relaxed">{toastError}</span>
            <button
              type="button"
              onClick={() => setToastError('')}
              aria-label="Dismiss message"
              className="p-0.5 text-red-500 hover:text-red-700 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main 3-Column Workspace */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-8 flex gap-6 items-start">
        {/* Left Navigation Sidebar */}
        <aside className="hidden lg:flex flex-col w-56 shrink-0 sticky top-20 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'profile') setViewingProfileUid(currentUser.uid);
                  setActiveTab(item.id);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.count ? (
                  <span className="text-xs font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-slate-800/80">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Center Content Column */}
        <main className={`flex-1 min-w-0 ${showRightRail ? 'max-w-2xl mx-auto lg:mx-0' : ''}`}>
          {activeTab === 'feed' && (
            <FeedView
              currentUser={currentUser}
              posts={posts}
              friendIds={friendIds}
              onOpenProfile={handleOpenProfile}
              onError={showError}
              loading={loadingPosts}
            />
          )}

          {activeTab === 'reels' && (
            <ReelsView
              currentUser={currentUser}
              reels={reels}
              onOpenProfile={handleOpenProfile}
              onError={showError}
              loading={loadingReels}
            />
          )}

          {activeTab === 'qa' && (
            <QAView
              currentUser={currentUser}
              questions={questions}
              onOpenProfile={handleOpenProfile}
              onError={showError}
              loading={loadingQuestions}
            />
          )}

          {activeTab === 'search' && (
            <SearchEngineView
              initialQuery={submittedSearchQuery}
              users={users}
              posts={posts}
              reels={reels}
              questions={questions}
              onOpenProfile={handleOpenProfile}
              onJumpToTab={(t) => setActiveTab(t)}
            />
          )}

          {activeTab === 'ai' && <AiAssistantView currentUser={currentUser} />}

          {activeTab === 'friends' && (
            <FriendsView
              currentUser={currentUser}
              users={users}
              friendIds={friendIds}
              incomingRequests={incomingRequests}
              outgoingRequests={outgoingRequests}
              onOpenProfile={handleOpenProfile}
              onStartChat={handleStartChat}
              onError={showError}
            />
          )}

          {activeTab === 'chat' && (
            <ChatView
              currentUser={currentUser}
              users={users}
              chats={chats}
              activeChatId={activeChatId}
              onSelectChat={setActiveChatId}
              onError={showError}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              profile={profileToView}
              currentUser={currentUser}
              posts={posts}
              reels={reels}
              questions={questions}
              friendsCount={friendIds.size}
              isFriend={friendIds.has(profileToView.uid)}
              incomingReq={incomingForViewed}
              outgoingReq={outgoingForViewed}
              onStartChat={handleStartChat}
              onProfileUpdated={setCurrentUser}
              onError={showError}
            />
          )}
        </main>

        {/* Right Contextual Rail */}
        {showRightRail && (
          <aside className="hidden xl:flex flex-col w-72 shrink-0 sticky top-20 space-y-5">
            {/* Instant Search Quick Ask */}
            <form
              onSubmit={handleQuickAskSubmit}
              className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-4 space-y-2.5"
            >
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Instant Search
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Get live answers directly from the web and Xevora.
              </p>
              <input
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="Ask anything…"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
              <button
                type="submit"
                disabled={!quickQuestion.trim()}
                className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Search Answer
              </button>
            </form>

            {/* Pending Friend Requests */}
            {incomingRequests.length > 0 && (
              <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    Friend Requests
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {incomingRequests.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {incomingRequests.slice(0, 3).map((req) => (
                    <div key={req.id} className="space-y-2">
                      <button
                        type="button"
                        onClick={() => handleOpenProfile(req.fromUid)}
                        className="flex items-center gap-2.5 text-left w-full cursor-pointer"
                      >
                        <Avatar name={req.fromName} src={req.fromPhoto} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {req.fromName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            @{req.fromHandle}
                          </div>
                        </div>
                      </button>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            acceptFriendRequest(req).catch((err) =>
                              showError(getFirebaseErrorMessage(err))
                            );
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            removeFriendRequest(req.id).catch((err) =>
                              showError(getFirebaseErrorMessage(err))
                            );
                          }}
                          className="flex-1 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* People on Xevora */}
            <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  People
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('friends')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  See all
                </button>
              </div>
              {suggestedPeople.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  More members will appear here as they join Xevora.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {suggestedPeople.map((person) => (
                    <button
                      key={person.uid}
                      type="button"
                      onClick={() => handleOpenProfile(person.uid)}
                      className="w-full flex items-center gap-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-900 p-1.5 -mx-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      <Avatar name={person.displayName} src={person.photoURL} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {person.displayName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          @{person.handle}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Bottom Navigation (compact, single-row) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-[#0F1523]/95 backdrop-blur border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-around px-1"
      >
        {(
          [
            { id: 'feed', label: 'Feed', icon: Home },
            { id: 'reels', label: 'Reels', icon: Film },
            { id: 'search', label: 'Search', icon: Search },
            { id: 'qa', label: 'Q&A', icon: HelpCircle },
            { id: 'ai', label: 'AI', icon: Bot },
            { id: 'chat', label: 'Chat', icon: MessageSquare },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[10px] font-medium cursor-pointer ${
                active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

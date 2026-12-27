import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import type { ChatMessage, ChatSummary, UserProfile } from '../types/xevora';
import {
  ensureChatThread,
  sendChatMessage,
  subscribeChatMessages,
} from '../lib/dataService';
import { formatRelativeTime } from '../lib/constants';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { Avatar } from './Avatar';

interface ChatViewProps {
  currentUser: UserProfile;
  users: UserProfile[];
  chats: ChatSummary[];
  activeChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onError: (msg: string) => void;
}

export function ChatView({
  currentUser,
  users,
  chats,
  activeChatId,
  onSelectChat,
  onError,
}: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;

  useEffect(() => {
    if (!activeChatId) {
      setMessages([]);
      return;
    }
    return subscribeChatMessages(activeChatId, setMessages, (err) =>
      onError(getFirebaseErrorMessage(err))
    );
  }, [activeChatId, onError]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const getOtherParticipant = (chat: ChatSummary) => {
    const otherUid = chat.participants.find((id) => id !== currentUser.uid) ?? currentUser.uid;
    return (
      chat.participantMeta?.[otherUid] ?? {
        displayName: 'Member',
        handle: 'member',
        photoURL: '',
      }
    );
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeChatId || !text.trim()) return;
    setSending(true);
    try {
      await sendChatMessage(activeChatId, currentUser.uid, text);
      setText('');
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleStartWith = async (user: UserProfile) => {
    try {
      const chatId = await ensureChatThread(currentUser, user);
      onSelectChat(chatId);
    } catch (err) {
      onError(getFirebaseErrorMessage(err));
    }
  };

  const availableContacts = users.filter((u) => u.uid !== currentUser.uid);

  return (
    <div className="bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800/80 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[600px] max-h-[calc(100vh-140px)]">
      {/* Threads sidebar */}
      <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200/80 dark:border-slate-800/80 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Messages</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Real-time chat</p>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
          {chats.length > 0 ? (
            chats.map((chat) => {
              const other = getOtherParticipant(chat);
              const isSelected = chat.id === activeChatId;
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => onSelectChat(chat.id)}
                  className={`w-full p-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/80 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                  }`}
                >
                  <Avatar name={other.displayName} src={other.photoURL} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {other.displayName}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {formatRelativeTime(chat.updatedAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {chat.lastMessage || 'Start the conversation'}
                    </p>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
              No conversations yet. Pick a member below to start chatting.
            </div>
          )}

          {availableContacts.length > 0 && (
            <div className="p-3 bg-slate-50/70 dark:bg-slate-900/40">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1 mb-2">
                Members
              </div>
              <div className="space-y-1">
                {availableContacts.slice(0, 8).map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => handleStartWith(u)}
                    className="w-full px-2 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                  >
                    <Avatar name={u.displayName} src={u.photoURL} size="xs" />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                      {u.displayName}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Active Chat Panel */}
      <section className="md:col-span-8 flex flex-col overflow-hidden bg-slate-50/40 dark:bg-[#0D1320]/60">
        {activeChat ? (
          <>
            <div className="p-4 bg-white dark:bg-[#121826] border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
              {(() => {
                const other = getOtherParticipant(activeChat);
                return (
                  <>
                    <Avatar name={other.displayName} src={other.photoURL} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {other.displayName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        @{other.handle}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Say hello to start your conversation.
                </div>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === currentUser.uid;
                  return (
                    <div
                      key={m.id}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          mine
                            ? 'bg-blue-600 text-white rounded-br-sm'
                            : 'bg-white dark:bg-[#1A2235] border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        <div
                          className={`mt-1 text-[10px] tabular-nums ${
                            mine ? 'text-blue-100 text-right' : 'text-slate-400'
                          }`}
                        >
                          {formatRelativeTime(m.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="p-3.5 bg-white dark:bg-[#121826] border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={2000}
                placeholder="Type a message…"
                className="flex-1 px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <MessageSquare className="w-9 h-9 text-slate-400 mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Select a conversation
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-xs">
              Choose an existing thread or click any member on the left to chat in real time.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

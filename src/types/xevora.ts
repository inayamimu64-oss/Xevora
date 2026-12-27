export type AppTab = 'feed' | 'reels' | 'qa' | 'search' | 'ai' | 'friends' | 'chat' | 'profile';

export interface CitationSource {
  url: string;
  title?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  handle: string;
  email: string;
  photoURL: string;
  coverURL: string;
  bio: string;
  location: string;
  createdAt: number;
}

export interface PostItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorPhoto: string;
  content: string;
  mediaURL?: string;
  mediaType?: 'image' | 'video' | 'none';
  topic?: string;
  likedBy: string[];
  likeCount: number;
  commentCount: number;
  createdAt: number;
}

export interface CommentItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorPhoto: string;
  text: string;
  createdAt: number;
}

export interface ReelItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorPhoto: string;
  caption: string;
  videoURL?: string;
  posterURL: string;
  topic?: string;
  likedBy: string[];
  likeCount: number;
  commentCount: number;
  createdAt: number;
}

export interface QuestionItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorPhoto: string;
  title: string;
  details: string;
  topic?: string;
  aiAnswer?: string;
  aiSources?: CitationSource[];
  upvotedBy: string[];
  upvotes: number;
  answerCount: number;
  createdAt: number;
}

export interface AnswerItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorPhoto: string;
  text: string;
  createdAt: number;
}

export interface FriendRequestItem {
  id: string;
  fromUid: string;
  fromName: string;
  fromHandle: string;
  fromPhoto: string;
  toUid: string;
  toName: string;
  toHandle: string;
  toPhoto: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

export interface FriendshipItem {
  id: string;
  users: [string, string];
  createdAt: number;
}

export interface ChatSummary {
  id: string;
  participants: string[];
  participantMeta: Record<string, { displayName: string; handle: string; photoURL: string }>;
  lastMessage: string;
  lastSenderId: string;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: number;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: CitationSource[];
  createdAt: number;
}

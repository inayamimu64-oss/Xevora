import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';
import { ASSETS, buildHandle, getPairId } from './constants';
import type {
  AnswerItem,
  ChatMessage,
  ChatSummary,
  CitationSource,
  CommentItem,
  FriendRequestItem,
  FriendshipItem,
  PostItem,
  QuestionItem,
  ReelItem,
  UserProfile,
} from '../types/xevora';

export async function ensureUserProfile(
  user: User,
  overrides?: { displayName?: string }
): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return snap.data() as UserProfile;
  }
  const displayName =
    overrides?.displayName?.trim() ||
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    'Xevora Member';
  const profile: UserProfile = {
    uid: user.uid,
    displayName,
    handle: buildHandle(displayName, user.uid),
    email: user.email || '',
    photoURL: user.photoURL || '',
    coverURL: ASSETS.defaultCover,
    bio: '',
    location: '',
    createdAt: Date.now(),
  };
  await setDoc(ref, profile);
  return profile;
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'handle' | 'bio' | 'location' | 'photoURL' | 'coverURL'>>
): Promise<void> {
  const ref = doc(db, 'users', uid);
  await updateDoc(ref, {
    ...updates,
    ...(updates.displayName ? { displayName: updates.displayName.trim().slice(0, 80) } : {}),
    ...(updates.handle ? { handle: updates.handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) } : {}),
    ...(updates.bio !== undefined ? { bio: updates.bio.trim().slice(0, 300) } : {}),
    ...(updates.location !== undefined ? { location: updates.location.trim().slice(0, 80) } : {}),
  });
}

export function subscribeUsers(
  callback: (users: UserProfile[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => d.data() as UserProfile));
    },
    onError
  );
}

// Posts
export function subscribePosts(
  callback: (posts: PostItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PostItem, 'id'>),
        }))
      );
    },
    onError
  );
}

export async function createPost(
  author: UserProfile,
  payload: { content: string; mediaURL?: string; mediaType?: 'image' | 'video' | 'none'; topic?: string }
): Promise<void> {
  await addDoc(collection(db, 'posts'), {
    authorId: author.uid,
    authorName: author.displayName,
    authorHandle: author.handle,
    authorPhoto: author.photoURL,
    content: payload.content.trim().slice(0, 3000),
    mediaURL: payload.mediaURL?.trim() || '',
    mediaType: payload.mediaType || 'none',
    topic: payload.topic?.trim() || 'General',
    likedBy: [],
    likeCount: 0,
    commentCount: 0,
    createdAt: Date.now(),
  });
}

export async function togglePostLike(postId: string, uid: string, isLiked: boolean): Promise<void> {
  const ref = doc(db, 'posts', postId);
  await updateDoc(ref, {
    likedBy: isLiked ? arrayRemove(uid) : arrayUnion(uid),
    likeCount: increment(isLiked ? -1 : 1),
  });
}

export async function deletePost(postId: string): Promise<void> {
  await deleteDoc(doc(db, 'posts', postId));
}

export function subscribePostComments(
  postId: string,
  callback: (comments: CommentItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'posts', postId, 'comments'),
    orderBy('createdAt', 'asc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommentItem, 'id'>),
        }))
      );
    },
    onError
  );
}

export async function addPostComment(
  postId: string,
  author: UserProfile,
  text: string
): Promise<void> {
  await addDoc(collection(db, 'posts', postId, 'comments'), {
    authorId: author.uid,
    authorName: author.displayName,
    authorHandle: author.handle,
    authorPhoto: author.photoURL,
    text: text.trim().slice(0, 1000),
    createdAt: Date.now(),
  });
  await updateDoc(doc(db, 'posts', postId), {
    commentCount: increment(1),
  });
}

// Reels
export function subscribeReels(
  callback: (reels: ReelItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'reels'), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ReelItem, 'id'>),
        }))
      );
    },
    onError
  );
}

export async function createReel(
  author: UserProfile,
  payload: { caption: string; videoURL?: string; posterURL: string; topic?: string }
): Promise<void> {
  await addDoc(collection(db, 'reels'), {
    authorId: author.uid,
    authorName: author.displayName,
    authorHandle: author.handle,
    authorPhoto: author.photoURL,
    caption: payload.caption.trim().slice(0, 500),
    videoURL: payload.videoURL?.trim() || '',
    posterURL: payload.posterURL || ASSETS.reelCity,
    topic: payload.topic?.trim() || 'Reel',
    likedBy: [],
    likeCount: 0,
    commentCount: 0,
    createdAt: Date.now(),
  });
}

export async function toggleReelLike(reelId: string, uid: string, isLiked: boolean): Promise<void> {
  const ref = doc(db, 'reels', reelId);
  await updateDoc(ref, {
    likedBy: isLiked ? arrayRemove(uid) : arrayUnion(uid),
    likeCount: increment(isLiked ? -1 : 1),
  });
}

export async function deleteReel(reelId: string): Promise<void> {
  await deleteDoc(doc(db, 'reels', reelId));
}

export function subscribeReelComments(
  reelId: string,
  callback: (comments: CommentItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'reels', reelId, 'comments'),
    orderBy('createdAt', 'asc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommentItem, 'id'>),
        }))
      );
    },
    onError
  );
}

export async function addReelComment(
  reelId: string,
  author: UserProfile,
  text: string
): Promise<void> {
  await addDoc(collection(db, 'reels', reelId, 'comments'), {
    authorId: author.uid,
    authorName: author.displayName,
    authorHandle: author.handle,
    authorPhoto: author.photoURL,
    text: text.trim().slice(0, 600),
    createdAt: Date.now(),
  });
  await updateDoc(doc(db, 'reels', reelId), {
    commentCount: increment(1),
  });
}

// Q&A
export function subscribeQuestions(
  callback: (questions: QuestionItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'questions'), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QuestionItem, 'id'>),
        }))
      );
    },
    onError
  );
}

export async function createQuestion(
  author: UserProfile,
  payload: { title: string; details: string; topic?: string }
): Promise<string> {
  const docRef = await addDoc(collection(db, 'questions'), {
    authorId: author.uid,
    authorName: author.displayName,
    authorHandle: author.handle,
    authorPhoto: author.photoURL,
    title: payload.title.trim().slice(0, 240),
    details: payload.details.trim().slice(0, 1200),
    topic: payload.topic?.trim() || 'General',
    aiAnswer: '',
    aiSources: [],
    upvotedBy: [author.uid],
    upvotes: 1,
    answerCount: 0,
    createdAt: Date.now(),
  });
  return docRef.id;
}

export async function saveQuestionAiAnswer(
  questionId: string,
  aiAnswer: string,
  aiSources: CitationSource[]
): Promise<void> {
  await updateDoc(doc(db, 'questions', questionId), {
    aiAnswer,
    aiSources,
  });
}

export async function toggleQuestionUpvote(
  questionId: string,
  uid: string,
  isUpvoted: boolean
): Promise<void> {
  await updateDoc(doc(db, 'questions', questionId), {
    upvotedBy: isUpvoted ? arrayRemove(uid) : arrayUnion(uid),
    upvotes: increment(isUpvoted ? -1 : 1),
  });
}

export async function deleteQuestion(questionId: string): Promise<void> {
  await deleteDoc(doc(db, 'questions', questionId));
}

export function subscribeQuestionAnswers(
  questionId: string,
  callback: (answers: AnswerItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'questions', questionId, 'answers'),
    orderBy('createdAt', 'asc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AnswerItem, 'id'>),
        }))
      );
    },
    onError
  );
}

export async function addQuestionAnswer(
  questionId: string,
  author: UserProfile,
  text: string
): Promise<void> {
  await addDoc(collection(db, 'questions', questionId, 'answers'), {
    authorId: author.uid,
    authorName: author.displayName,
    authorHandle: author.handle,
    authorPhoto: author.photoURL,
    text: text.trim().slice(0, 2500),
    createdAt: Date.now(),
  });
  await updateDoc(doc(db, 'questions', questionId), {
    answerCount: increment(1),
  });
}

// Friend Requests & Friendships
export function subscribeIncomingRequests(
  uid: string,
  callback: (items: FriendRequestItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'friendRequests'),
    where('toUid', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestItem, 'id'>) }))
          .filter((r) => r.status === 'pending')
      );
    },
    onError
  );
}

export function subscribeOutgoingRequests(
  uid: string,
  callback: (items: FriendRequestItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'friendRequests'),
    where('fromUid', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestItem, 'id'>) }))
          .filter((r) => r.status === 'pending')
      );
    },
    onError
  );
}

export function subscribeFriendships(
  uid: string,
  callback: (items: FriendshipItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'friendships'),
    where('users', 'array-contains', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendshipItem, 'id'>) }))
      );
    },
    onError
  );
}

export async function sendFriendRequest(from: UserProfile, to: UserProfile): Promise<void> {
  const reqId = getPairId(from.uid, to.uid);
  await setDoc(doc(db, 'friendRequests', reqId), {
    fromUid: from.uid,
    fromName: from.displayName,
    fromHandle: from.handle,
    fromPhoto: from.photoURL,
    toUid: to.uid,
    toName: to.displayName,
    toHandle: to.handle,
    toPhoto: to.photoURL,
    status: 'pending',
    createdAt: Date.now(),
  });
}

export async function acceptFriendRequest(req: FriendRequestItem): Promise<void> {
  const pairId = getPairId(req.fromUid, req.toUid);
  const sortedUsers = [req.fromUid, req.toUid].sort() as [string, string];
  await setDoc(doc(db, 'friendships', pairId), {
    users: sortedUsers,
    createdAt: Date.now(),
  });
  await updateDoc(doc(db, 'friendRequests', req.id), {
    status: 'accepted',
  });
}

export async function removeFriendRequest(requestId: string): Promise<void> {
  await deleteDoc(doc(db, 'friendRequests', requestId));
}

export async function unfriend(uidA: string, uidB: string): Promise<void> {
  const pairId = getPairId(uidA, uidB);
  await deleteDoc(doc(db, 'friendships', pairId));
}

// Chats
export function subscribeChats(
  uid: string,
  callback: (chats: ChatSummary[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChatSummary, 'id'>),
      }));
      list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      callback(list);
    },
    onError
  );
}

export async function ensureChatThread(me: UserProfile, other: UserProfile): Promise<string> {
  const chatId = getPairId(me.uid, other.uid);
  const ref = doc(db, 'chats', chatId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      participants: [me.uid, other.uid].sort(),
      participantMeta: {
        [me.uid]: {
          displayName: me.displayName,
          handle: me.handle,
          photoURL: me.photoURL,
        },
        [other.uid]: {
          displayName: other.displayName,
          handle: other.handle,
          photoURL: other.photoURL,
        },
      },
      lastMessage: '',
      lastSenderId: '',
      updatedAt: Date.now(),
    });
  }
  return chatId;
}

export function subscribeChatMessages(
  chatId: string,
  callback: (messages: ChatMessage[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }))
      );
    },
    onError
  );
}

export async function sendChatMessage(
  chatId: string,
  senderId: string,
  text: string
): Promise<void> {
  const clean = text.trim().slice(0, 2000);
  if (!clean) return;
  const now = Date.now();
  await addDoc(collection(db, 'chats', chatId, 'messages'), {
    senderId,
    text: clean,
    createdAt: now,
  });
  await updateDoc(doc(db, 'chats', chatId), {
    lastMessage: clean,
    lastSenderId: senderId,
    updatedAt: now,
  });
}

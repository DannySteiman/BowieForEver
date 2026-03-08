import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  updateDoc,
  doc,
  getDoc,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './config';
import { Memory, MediaItem, ReactionType, Comment, MemoryLocation } from './types';

export async function addMemory(data: {
  memorialId: string;
  authorId: string;
  authorName: string;
  text: string;
  mediaUris: { uri: string; type: 'photo' | 'video' }[];
  tags?: string[];
  location?: MemoryLocation;
}): Promise<string> {
  const mediaUrls: MediaItem[] = [];

  for (const media of data.mediaUris) {
    const response = await fetch(media.uri);
    const blob = await response.blob();
    const ext = media.type === 'video' ? 'mp4' : 'jpg';
    const storageRef = ref(
      storage,
      `memorials/${data.memorialId}/memories/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
    );
    await uploadBytes(storageRef, blob);
    const url = await getDownloadURL(storageRef);
    mediaUrls.push({ url, type: media.type });
  }

  const docRef = await addDoc(
    collection(db, 'memorials', data.memorialId, 'memories'),
    {
      authorId: data.authorId,
      authorName: data.authorName,
      text: data.text,
      mediaUrls,
      likes: [],
      aiResponse: null,
      tags: data.tags ?? [],
      location: data.location ?? null,
      createdAt: serverTimestamp(),
    }
  );
  return docRef.id;
}

export function subscribeToMemories(
  memorialId: string,
  cb: (memories: Memory[]) => void
): () => void {
  const q = query(
    collection(db, 'memorials', memorialId, 'memories'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) =>
    cb(
      snap.docs.map((d) => ({
        id: d.id,
        memorialId,
        ...d.data(),
      } as Memory))
    )
  );
}

export async function getMemory(memorialId: string, memoryId: string): Promise<Memory | null> {
  const snap = await getDoc(doc(db, 'memorials', memorialId, 'memories', memoryId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Memory;
}

export async function toggleReaction(
  memorialId: string,
  memoryId: string,
  userId: string,
  reaction: ReactionType
): Promise<void> {
  const memoryRef = doc(db, 'memorials', memorialId, 'memories', memoryId);
  const snap = await getDoc(memoryRef);
  if (!snap.exists()) return;

  const data = snap.data();
  const reactions: Record<string, string[]> = data.reactions ?? {
    love: [], missYou: [], funny: [], like: [],
  };

  const currentList: string[] = reactions[reaction] ?? [];
  const alreadyReacted = currentList.includes(userId);

  // Remove from all reaction types first (one reaction per user)
  const updated: Record<string, string[]> = {
    love: (reactions.love ?? []).filter((id: string) => id !== userId),
    missYou: (reactions.missYou ?? []).filter((id: string) => id !== userId),
    funny: (reactions.funny ?? []).filter((id: string) => id !== userId),
    like: (reactions.like ?? []).filter((id: string) => id !== userId),
  };

  // Then add if not already on this reaction
  if (!alreadyReacted) {
    updated[reaction] = [...updated[reaction], userId];
  }

  await updateDoc(memoryRef, { reactions: updated });
}

export async function addComment(
  memorialId: string,
  memoryId: string,
  data: { authorId: string; authorName: string; text: string }
): Promise<string> {
  const ref = await addDoc(
    collection(db, 'memorials', memorialId, 'memories', memoryId, 'comments'),
    { ...data, memoryId, createdAt: serverTimestamp() }
  );
  return ref.id;
}

export function subscribeToComments(
  memorialId: string,
  memoryId: string,
  cb: (comments: Comment[]) => void
): () => void {
  const q = query(
    collection(db, 'memorials', memorialId, 'memories', memoryId, 'comments'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Comment)))
  );
}

export async function toggleLike(
  memorialId: string,
  memoryId: string,
  userId: string,
  currentlyLiked: boolean
): Promise<void> {
  const memRef = doc(db, 'memorials', memorialId, 'memories', memoryId);
  await updateDoc(memRef, {
    likes: currentlyLiked ? arrayRemove(userId) : arrayUnion(userId),
  });
}

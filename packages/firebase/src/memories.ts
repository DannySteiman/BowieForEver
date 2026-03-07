import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  updateDoc,
  doc,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './config';
import { Memory, MediaItem } from './types';

export async function addMemory(data: {
  memorialId: string;
  authorId: string;
  authorName: string;
  text: string;
  mediaUris: { uri: string; type: 'photo' | 'video' }[];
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

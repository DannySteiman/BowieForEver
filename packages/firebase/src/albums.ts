import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp, query, orderBy, getDoc,
} from 'firebase/firestore';
import { db } from './config';
import type { Album, MediaItem } from './types';

export async function createAlbum(
  memorialId: string,
  name: string
): Promise<string> {
  const ref = await addDoc(
    collection(db, 'memorials', memorialId, 'albums'),
    { memorialId, name, mediaUrls: [], coverUrl: null, createdAt: serverTimestamp() }
  );
  return ref.id;
}

export async function addToAlbum(
  memorialId: string,
  albumId: string,
  items: MediaItem[]
): Promise<void> {
  const ref = doc(db, 'memorials', memorialId, 'albums', albumId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const existing: MediaItem[] = snap.data().mediaUrls ?? [];
  const merged = [
    ...existing,
    ...items.filter((i) => !existing.some((e) => e.url === i.url)),
  ];
  await updateDoc(ref, {
    mediaUrls: merged,
    coverUrl: merged[0]?.url ?? null,
  });
}

export function subscribeToAlbums(
  memorialId: string,
  cb: (albums: Album[]) => void
): () => void {
  const q = query(
    collection(db, 'memorials', memorialId, 'albums'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Album)))
  );
}

export async function deleteAlbum(memorialId: string, albumId: string): Promise<void> {
  await deleteDoc(doc(db, 'memorials', memorialId, 'albums', albumId));
}

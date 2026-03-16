import {
  collection, addDoc, onSnapshot,
  query, orderBy, serverTimestamp, limit,
  getDocs, writeBatch,
} from 'firebase/firestore';
import { db } from './config';
import type { ChatMessage } from './types';

export async function addChatMessage(
  memorialId: string,
  role: 'user' | 'assistant',
  text: string
): Promise<string> {
  const ref = await addDoc(
    collection(db, 'memorials', memorialId, 'chat'),
    { memorialId, role, text, createdAt: serverTimestamp() }
  );
  return ref.id;
}

export async function clearChat(memorialId: string): Promise<void> {
  const chatRef = collection(db, 'memorials', memorialId, 'chat');
  const snapshot = await getDocs(chatRef);
  const batch = writeBatch(db);
  snapshot.docs.forEach(doc => batch.delete(doc.ref));
  await batch.commit();
}

export function subscribeToChat(
  memorialId: string,
  cb: (messages: ChatMessage[]) => void
): () => void {
  const q = query(
    collection(db, 'memorials', memorialId, 'chat'),
    orderBy('createdAt', 'asc'),
    limit(50)
  );
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ChatMessage)))
  );
}

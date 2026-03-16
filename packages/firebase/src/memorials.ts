import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './config';
import { Memorial, MemorialMember } from './types';

export async function createMemorial(data: {
  name: string;
  species: string;
  breed?: string;
  ownerId: string;
  ownerName: string;
}): Promise<string> {
  const docRef = await addDoc(collection(db, 'memorials'), {
    name: data.name,
    species: data.species,
    breed: data.breed ?? '',
    ownerId: data.ownerId,
    memberIds: [data.ownerId],
    members: [{ userId: data.ownerId, role: 'owner' }],
    aiEnabled: true,
    heroImageUrl: null,
    petAsset: {
      status: 'not_started',
      sourcePhotoUrls: [],
    },
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function uploadHeroImage(
  memorialId: string,
  uri: string
): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  const storageRef = ref(storage, `memorials/${memorialId}/hero.jpg`);
  await uploadBytes(storageRef, blob);
  const url = await getDownloadURL(storageRef);
  await updateDoc(doc(db, 'memorials', memorialId), { heroImageUrl: url });
  return url;
}

export async function getMemorial(id: string): Promise<Memorial | null> {
  const snap = await getDoc(doc(db, 'memorials', id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Memorial;
}

export function subscribeToUserMemorials(
  userId: string,
  cb: (memorials: Memorial[]) => void
): () => void {
  const q = query(
    collection(db, 'memorials'),
    where('memberIds', 'array-contains', userId)
  );
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Memorial)))
  );
}

export async function addMemberToMemorial(
  memorialId: string,
  userId: string,
  role: MemorialMember['role']
): Promise<void> {
  await updateDoc(doc(db, 'memorials', memorialId), {
    memberIds: arrayUnion(userId),
    members: arrayUnion({ userId, role }),
  });
}

export async function updateMemorial(
  memorialId: string,
  data: Partial<Pick<Memorial, 'aiEnabled' | 'name' | 'species' | 'breed' | 'heroImageUrl' | 'environment' | 'petAsset'>>
): Promise<void> {
  await updateDoc(doc(db, 'memorials', memorialId), data);
}

export async function deleteMemorial(memorialId: string): Promise<void> {
  await deleteDoc(doc(db, 'memorials', memorialId));
}

import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  updateDoc,
  doc,
  arrayUnion,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './config';

function generateToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 24; i++) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return token;
}

export async function createInviteLink(
  memorialId: string,
  role: 'contributor' | 'viewer' = 'contributor'
): Promise<string> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await addDoc(collection(db, 'invites'), {
    memorialId,
    role,
    token,
    expiresAt,
    used: false,
    createdAt: serverTimestamp(),
  });

  return `bowieforever://invite?token=${token}`;
}

export async function acceptInvite(
  token: string,
  userId: string
): Promise<string | null> {
  const q = query(
    collection(db, 'invites'),
    where('token', '==', token),
    where('used', '==', false)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;

  const inviteDoc = snap.docs[0];
  const invite = inviteDoc.data();

  const expiresAt = invite.expiresAt?.toDate?.() ?? new Date(invite.expiresAt);
  if (expiresAt < new Date()) return null;

  const memorialId = invite.memorialId as string;
  const role = invite.role as string;

  await updateDoc(doc(db, 'memorials', memorialId), {
    memberIds: arrayUnion(userId),
    members: arrayUnion({ userId, role }),
  });

  await updateDoc(inviteDoc.ref, { used: true });

  return memorialId;
}

import { Timestamp } from 'firebase/firestore';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  pushToken?: string;
  createdAt: Timestamp;
}

export interface MemorialMember {
  userId: string;
  role: 'owner' | 'contributor' | 'viewer';
}

export interface Memorial {
  id: string;
  name: string;
  species: string;
  breed?: string;
  heroImageUrl?: string;
  ownerId: string;
  memberIds: string[];
  members: MemorialMember[];
  aiEnabled: boolean;
  aiPersonaPrompt?: string;
  createdAt: Timestamp;
}

export interface MediaItem {
  url: string;
  type: 'photo' | 'video';
}

export interface AIResponse {
  text: string;
  generatedAt: Timestamp;
}

export interface Memory {
  id: string;
  memorialId: string;
  authorId: string;
  authorName: string;
  text: string;
  mediaUrls: MediaItem[];
  aiResponse?: AIResponse;
  likes: string[];
  createdAt: Timestamp;
}

export interface Invite {
  id: string;
  memorialId: string;
  email?: string;
  role: 'contributor' | 'viewer';
  token: string;
  expiresAt: Timestamp;
  used: boolean;
}

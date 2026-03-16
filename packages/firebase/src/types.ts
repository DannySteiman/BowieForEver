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

export type PresenceEnvironment = 'field' | 'park' | 'white' | 'night';

// ─── Pet Asset System ────────────────────────────────────────────────────────

export type PetAssetStatus =
  | 'not_started'
  | 'uploading'
  | 'processing'
  | 'ready'
  | 'failed';

export interface PetAsset {
  status: PetAssetStatus;
  sourcePhotoUrls: string[];
  cutoutUrl?: string;
  previewUrl?: string;
  animationAssetUrl?: string;
  generatedAt?: Timestamp;
  failureReason?: string;
  version?: number;
}

export interface PetAnalysis {
  dominantColors?: string[];
  earType?: string;
  furPattern?: string;
  bodyType?: string;
  faceShape?: string;
  confidence?: number;
}

// ─── Memorial ────────────────────────────────────────────────────────────────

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
  environment?: PresenceEnvironment;
  petAsset?: PetAsset;
  petAnalysis?: PetAnalysis;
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

export type ReactionType = 'love' | 'missYou' | 'funny' | 'like';

export interface Reactions {
  love: string[];
  missYou: string[];
  funny: string[];
  like: string[];
}

export interface MemoryLocation {
  lat: number;
  lng: number;
  name?: string;
}

export interface Memory {
  id: string;
  memorialId: string;
  authorId: string;
  authorName: string;
  text: string;
  mediaUrls: MediaItem[];
  aiResponse?: AIResponse;
  likes: string[];          // keep for backwards compat during migration
  reactions?: Reactions;    // new reactions map
  tags?: string[];
  location?: MemoryLocation;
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

export interface Album {
  id: string;
  memorialId: string;
  name: string;
  coverUrl?: string;
  mediaUrls: MediaItem[];
  createdAt: Timestamp;
}

export interface Comment {
  id: string;
  memoryId: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: Timestamp;
}

export interface ChatMessage {
  id: string;
  memorialId: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: Timestamp;
}

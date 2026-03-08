# Bowie Living Memorial — Design Document

**Date:** 2026-03-07
**Status:** Approved

---

## Overview

A multi-pet living memorial platform where family and friends share memories (text, photos, videos) and receive AI-generated responses written from the pet's perspective. Built with Expo (React Native + Web), Firebase, and Claude API.

---

## Architecture

**Monorepo structure:**

```
BowieForEver/
├── apps/
│   ├── mobile/        # Expo (iOS + Android)
│   └── web/           # React Native Web (browser)
├── packages/
│   ├── ui/            # Shared components
│   ├── firebase/      # Shared Firebase config, hooks, types
│   └── ai/            # Claude API integration
└── docs/plans/
```

**Firebase services:**
- Auth — Email/password + Google + Apple login
- Firestore — memorials, memories, users, invites
- Storage — photos and videos
- Cloud Functions — server-side Claude API calls

**Data flow:** User posts memory → Firestore → Cloud Function onCreate trigger → Claude generates pet's response → written back to Firestore → all contributors see it in real-time via snapshot listener.

---

## Data Model

```
users/{userId}
  - name, email, avatarUrl, createdAt

memorials/{memorialId}
  - name, species, breed
  - heroImageUrl
  - ownerId
  - members: [{ userId, role: "owner"|"contributor"|"viewer" }]
  - aiPersonaPrompt
  - aiEnabled: boolean
  - createdAt

memorials/{memorialId}/memories/{memoryId}
  - authorId, authorName
  - text
  - mediaUrls: [{ url, type: "photo"|"video" }]
  - aiResponse: { text, generatedAt }
  - createdAt
  - likes: [userId]

invites/{inviteId}
  - memorialId, email, role, token, expiresAt
```

**Access rules:**
- Owner: full control (edit memorial, manage members, disable AI)
- Contributor: post memories, view all content
- Viewer: read-only
- Invite via shareable token link (no account required to accept)

---

## UI/UX Screens

```
Auth Stack
  └── Welcome → Login / Register (email or Google/Apple)

App Stack
  ├── Home — list of memorials
  ├── Memorial Screen (main)
  │     ├── Hero image (full-width)
  │     ├── Name + "Living Memorial" subtitle
  │     ├── Nav: Feed | Gallery | Members
  │     ├── Memory feed (chat-style cards + AI responses)
  │     └── Bottom input + photo/video attach + Send
  ├── Memory Detail — full memory + AI response + likes
  ├── Gallery — photo/video grid
  ├── Members — manage contributors, copy invite link
  └── Create Memorial — name, species, hero photo, invite
```

**Language:** Portuguese (pt-BR) primary, with multilingual AI responses (matches memory language).

---

## AI Persona

**Model:** claude-sonnet-4-6
**Trigger:** Firestore Cloud Function `onCreate` on any memory document
**Max tokens:** 500 per response
**Rate limit:** 1 AI response per memory (no regeneration)

**System prompt structure:**
```
You are [pet name], a loving [species] who has passed away.
You speak warmly and playfully in short messages.
Respond in the same language as the memory.
Based on these memories people shared about you: [last 20 memories]
Respond to this new memory: [memory text]
```

**Cost controls:**
- Max 500 tokens per response
- AI can be disabled per memorial by owner
- API key lives only in Cloud Functions environment (never client-side)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile | Expo (React Native) |
| Web | React Native Web |
| State | Zustand + React Query |
| Backend | Firebase (Auth, Firestore, Storage, Functions) |
| AI | Claude API via Anthropic SDK (Cloud Functions) |
| Styling | NativeWind (Tailwind for RN) |
| Navigation | Expo Router |
| Monorepo | Turborepo |
| Language | TypeScript |

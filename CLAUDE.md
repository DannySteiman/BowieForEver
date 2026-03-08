<!-- CLAUDE.md
This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository. -->

# BowieForEver

A pet memorial app built with Expo (React Native), Firebase, and Claude AI. Families create memorials for deceased pets, post memories (with photos/video), and an AI persona channels the pet's voice in response.

## Monorepo Structure

Turborepo with three workspaces:

- **`apps/mobile`** (`@bowie/mobile`) — Expo Router app targeting iOS, Android, and web
- **`packages/firebase`** (`@bowie/firebase`) — shared Firebase client SDK wrappers (auth, CRUD, types)
- **`packages/ui`** (`@bowie/ui`) — shared React Native components (MemoryCard, MemoryInput, ReactionBar)
- **`functions/`** — Firebase Cloud Functions (AI persona generation, push notifications)

## Commands

```bash
# From repo root
npm run dev          # Run all packages in watch mode (Turbo)
npm run build        # Build all packages
npm run lint         # Lint all packages

# From apps/mobile
npm start            # Expo dev server
npm run android      # Run on Android emulator/device
npm run ios          # Run on iOS simulator/device
npm run web          # Run in browser

# From functions/
npm run build        # Compile TypeScript
npm run serve        # Firebase emulators (local dev for functions)
npm run deploy       # Deploy functions to Firebase
```

## Architecture

### Routing (Expo Router file-based)

```
app/
  index.tsx              → auth guard: redirects to (auth) or (app)
  _layout.tsx            → Firebase auth listener, pushes to /home or /welcome
  (auth)/                → unauthenticated screens (welcome, register, login)
  (app)/
    home.tsx             → memorial list
    create-memorial.tsx
    memorial/[id].tsx    → tabs: Feed | Gallery | Members
    memorial/[id]/memory/[memoryId].tsx → memory detail
```

Deep links: `bowieforever://invite?token=...` handled in `(app)/home.tsx`.

### State & Data Flow

- **Zustand** (`stores/authStore.ts`) — single store for the authenticated `User | null` + loading flag
- **Firestore real-time** — `onSnapshot` in screen components for memorials and memories feeds
- **No Redux / React Query** — Firebase listeners are subscribed/unsubscribed directly in `useEffect`

### Firebase Data Model

```
users/{userId}
memorials/{memorialId}
  .memberIds[]           → used in Firestore security rules for read access
  .members[]             → {userId, name, role: 'owner'|'contributor'|'viewer'}
  /memories/{memoryId}
    .reactions           → {love, missYou, funny, like} each = userId[]
    .aiResponse          → {text, generatedAt} written by Cloud Function
invites/{inviteId}       → 7-day expiry, single-use
```

### AI Persona (Cloud Function)

`functions/src/aiPersona.ts` — `generateAIResponse` triggers on memory creation:
1. Fetches the last 20 memories for context
2. Calls Claude (`claude-sonnet-4-6`) with the memorial's `aiPersonaPrompt`
3. Writes the response back to `memory.aiResponse` via Admin SDK
4. Sends Expo push notifications to all other memorial members

### Platform-Aware UI

Some components use `Platform.OS === 'web'` branches and `createPortal` for modals on web. The NativeWind className approach is used throughout; native-only APIs (haptics, notifications) are guarded.

## Environment Variables

Required in `apps/mobile/.env`:
```
EXPO_PUBLIC_FIREBASE_API_KEY
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN
EXPO_PUBLIC_FIREBASE_PROJECT_ID
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
EXPO_PUBLIC_FIREBASE_APP_ID
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
```

Required as a Firebase Function secret:
```
ANTHROPIC_API_KEY
```

## Key Conventions

- **Styling**: NativeWind (`className` prop) with Tailwind. Brand palette: `bowie-50` … `bowie-900` (blues, `#f0f7ff`–`#1e3a5f`); background cream `#faf8f5`. Defined in `apps/mobile/tailwind.config.js`.
- **Auth providers**: email/password, Google (`@react-native-google-signin`), Apple (`expo-apple-authentication`). `ensureUserDocument` in `packages/firebase/src/auth.ts` creates the Firestore user profile on first social login.
- **Media**: Images and videos stored in Firebase Storage at `memorials/{memorialId}/memories/{timestamp}_{id}.{ext}`. Uploads use `expo-image-picker`.
- **Roles**: `owner` can delete memorial/memories; `contributor` can create memories; `viewer` is read-only. Enforced in both `firestore.rules` and UI.
- **Shared types**: All TypeScript types (`User`, `Memorial`, `Memory`, `Invite`, `ReactionType`) are defined in `packages/firebase/src/types.ts` and imported from `@bowie/firebase`.

# Bowie Forever — Project Report

---

## Project Overview

**BowieForEver** (Firebase project ID: `bowie-forever`) is a multilingual pet memorial mobile and web application. Families who have lost a pet create a private digital memorial, share written memories and photo/video posts, and interact with an AI persona that responds *as the pet* — channelling its voice in warm, short, in-character replies. The product is built on Expo (React Native), Firebase, and Anthropic's Claude API, deployed as a Turborepo monorepo.

---

## Concept

When a beloved pet dies, families often wish they could preserve not just photos but the *feeling* of that animal's presence. BowieForEver gives every pet a "Living Memorial" — a collaborative space where family members post memories, react with emoji, comment, and receive a gentle AI-generated reply written from the pet's perspective. The AI is instructed never to break character and to detect the user's language (English, Portuguese, or Hebrew) automatically. Beyond the feed, the app offers a timeline view, photo gallery, album organiser, a geolocation memory map, a memory book PDF export, and a dedicated chat interface for conversing with the pet's AI persona directly.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo 55 (Expo Router file-based navigation) |
| Platforms | iOS, Android, Web (React Native Web) |
| Language | TypeScript 5.x |
| State management | Zustand 5 |
| Styling | NativeWind 4 (Tailwind CSS via `className`) |
| Backend / DB | Firebase (Firestore, Auth, Storage) |
| Cloud Functions | Firebase Functions v2 (Node 20, TypeScript) |
| AI | Anthropic Claude (`claude-sonnet-4-6`) via `@anthropic-ai/sdk` |
| Push notifications | Expo Push Notifications + `expo-server-sdk` |
| Monorepo tooling | Turborepo 2 |
| Maps | `react-native-maps` (native only) |
| Animation | `react-native-reanimated` 4 |
| Auth providers | Email/password, Google (`@react-native-google-signin`), Apple (`expo-apple-authentication`) |
| PDF export | `expo-print` + `expo-sharing` |

---

## Architecture

### Monorepo Structure

```
bowie-forever/
├── apps/
│   └── mobile/                   # @bowie/mobile — Expo Router app
│       ├── app/                  # File-based routes
│       │   ├── _layout.tsx       # Root layout — auth listener + redirect guard
│       │   ├── index.tsx         # Entry point (immediate redirect)
│       │   ├── (auth)/           # Unauthenticated screens
│       │   │   ├── _layout.tsx
│       │   │   ├── welcome.tsx
│       │   │   ├── login.tsx
│       │   │   └── register.tsx
│       │   └── (app)/            # Authenticated screens
│       │       ├── _layout.tsx
│       │       ├── home.tsx
│       │       ├── create-memorial.tsx
│       │       ├── profile.tsx
│       │       └── memorial/
│       │           ├── [id].tsx               # Memorial feed (main tab view)
│       │           └── [id]/
│       │               ├── presence.tsx       # Animated "living" landing screen
│       │               ├── chat.tsx           # Direct AI chat
│       │               ├── gallery.tsx        # Photo/video grid
│       │               ├── timeline.tsx       # Chronological memory timeline
│       │               ├── albums.tsx         # Curated photo albums
│       │               ├── map.tsx            # Geolocated memory map
│       │               ├── members.tsx        # Member list + invite link
│       │               ├── settings.tsx       # AI toggle + memorial info
│       │               ├── book.tsx           # Memory book PDF generator
│       │               ├── environments.ts    # Presence environment definitions
│       │               ├── usePetAnimation.ts # Breathing/floating animation hook
│       │               └── memory/
│       │                   └── [memoryId].tsx # Memory detail + comments
│       ├── stores/
│       │   └── authStore.ts      # Zustand auth store
│       ├── utils/
│       │   ├── notifications.ts
│       │   └── memoryBookTemplate.ts
│       ├── global.css
│       └── tailwind.config.js
├── packages/
│   ├── firebase/                 # @bowie/firebase — shared SDK wrappers
│   │   └── src/
│   │       ├── config.ts         # Firebase app initialisation
│   │       ├── types.ts          # All shared TypeScript interfaces
│   │       ├── auth.ts           # Auth functions
│   │       ├── memorials.ts      # Memorial CRUD
│   │       ├── memories.ts       # Memory CRUD + reactions
│   │       ├── invites.ts        # Invite link creation/redemption
│   │       ├── albums.ts         # Album CRUD
│   │       ├── chat.ts           # Chat message CRUD
│   │       └── index.ts          # Re-exports everything
│   └── ui/                       # @bowie/ui — shared React Native components
│       └── src/
│           ├── MemoryCard.tsx
│           ├── MemoryInput.tsx
│           └── ReactionBar.tsx
└── functions/                    # Firebase Cloud Functions
    └── src/
        ├── index.ts              # Exports both functions
        ├── aiPersona.ts          # generateAIResponse — memory trigger
        ├── chatPersona.ts        # respondToChat — chat trigger
        └── bowiePersona.ts       # Shared system prompt builder
```

### Routing and Auth Guard

The root `_layout.tsx` subscribes to Firebase Auth with `onAuthStateChanged`. When auth state resolves:
- Unauthenticated users are redirected to `/(auth)/welcome`
- Authenticated users are redirected to `/(app)/home`

`index.tsx` is the initial entry but immediately defers to the layout redirect. All screens inside `(app)/` require authentication; all screens inside `(auth)/` are inaccessible once logged in.

### State Management

A single **Zustand** store (`stores/authStore.ts`) holds the current Firebase `User | null` and a `loading` boolean. Firestore data (memorials, memories, chat) is loaded with `onSnapshot` listeners directly inside each screen's `useEffect`, unsubscribed on unmount. There is no Redux or React Query.

### Platform-Aware UI

Components use `Platform.OS === 'web'` guards where necessary:
- **Modals**: `createPortal` to `document.body` on web instead of `<Modal>`
- **Maps**: `react-native-maps` dynamically required only on native; web shows a message
- **Haptics / notifications**: guarded behind native-only checks

---

## Feature Breakdown

| Feature | Description |
|---|---|
| Memorial creation | Name, species, breed, hero image (16:9) upload |
| Memory feed | Real-time list of memories with text, photos/videos, tags, location |
| Tag filtering | Horizontal chip bar to filter feed by tag |
| Reactions | Four emoji reactions: Love, Miss You, Funny, Like — per-user toggle |
| Comments | Threaded comments on each memory detail screen |
| AI memory response | Cloud Function auto-generates a pet-voice reply on every new memory |
| AI chat | Full conversational chat session with the pet persona, context-aware |
| Gallery | 3-column grid of all media across all memories |
| Albums | Named curated photo albums, creatable in-app |
| Timeline | Memories grouped and sorted by month |
| Memory map | Geolocated pin map of memories with location data (native only) |
| Presence screen | Animated hero screen with breathing pet photo and selectable environment (night, field, park, white memorial space) |
| Memory Book PDF | HTML-templated PDF of all memories, shareable via native share sheet or opened in browser on web |
| Members & invites | Invite link generation (7-day expiry, single-use), member role display |
| Profile | Avatar upload, display name, sign out |
| Push notifications | Sent to all other memorial members when a new memory is posted |
| Multi-language AI | Pet persona auto-detects and replies in Portuguese, English, or Hebrew |
| Role-based access | owner / contributor / viewer roles enforced in Firestore rules and UI |

---

## Database Structure

All data lives in **Cloud Firestore**. Collections:

### `users/{userId}`
| Field | Type | Description |
|---|---|---|
| `name` | string | Display name |
| `email` | string | Email address |
| `avatarUrl` | string? | Profile photo URL |
| `pushToken` | string? | Expo push token for notifications |
| `createdAt` | Timestamp | Account creation time |

### `memorials/{memorialId}`
| Field | Type | Description |
|---|---|---|
| `name` | string | Pet's name |
| `species` | string | e.g. "Cachorro", "Gato" |
| `breed` | string? | Breed (optional) |
| `heroImageUrl` | string? | Cover image URL |
| `ownerId` | string | Creator's userId |
| `memberIds` | string[] | All member userIds (used in Firestore security rules) |
| `members` | MemorialMember[] | `{userId, role}` — role is `owner`, `contributor`, or `viewer` |
| `aiEnabled` | boolean | Whether AI responses are active |
| `aiPersonaPrompt` | string? | Custom system prompt override (optional) |
| `environment` | string? | Presence screen background: `field`, `park`, `white`, `night` |
| `createdAt` | Timestamp | Creation time |

### `memorials/{memorialId}/memories/{memoryId}`
| Field | Type | Description |
|---|---|---|
| `memorialId` | string | Parent memorial ID |
| `authorId` | string | Author's userId |
| `authorName` | string | Author's display name |
| `text` | string | Memory text body |
| `mediaUrls` | MediaItem[] | `{url, type: 'photo'|'video'}` array |
| `tags` | string[]? | User-applied tags |
| `location` | MemoryLocation? | `{lat, lng, name?}` |
| `reactions` | Reactions? | `{love, missYou, funny, like}` — each is a userId[] |
| `likes` | string[] | Legacy like array (backwards compat) |
| `aiResponse` | AIResponse? | `{text, generatedAt}` — written by Cloud Function |
| `createdAt` | Timestamp | Creation time |

### `memorials/{memorialId}/chat/{messageId}`
| Field | Type | Description |
|---|---|---|
| `memorialId` | string | Parent memorial ID |
| `role` | `'user'` or `'assistant'` | Message sender |
| `text` | string | Message content |
| `createdAt` | Timestamp | Creation time |

### `memorials/{memorialId}/albums/{albumId}`
| Field | Type | Description |
|---|---|---|
| `memorialId` | string | Parent memorial ID |
| `name` | string | Album name |
| `coverUrl` | string? | Cover image URL |
| `mediaUrls` | MediaItem[] | Photos in the album |
| `createdAt` | Timestamp | Creation time |

### `invites/{inviteId}`
| Field | Type | Description |
|---|---|---|
| `memorialId` | string | Target memorial |
| `email` | string? | Optional targeted email |
| `role` | `'contributor'` or `'viewer'` | Role to assign on acceptance |
| `token` | string | Unique invite token |
| `expiresAt` | Timestamp | 7-day expiry |
| `used` | boolean | Whether the invite has been consumed |

Deep-link scheme: `bowieforever://invite?token=...` handled in `(app)/home.tsx`.

### Firebase Storage paths

- Hero images: `memorials/{memorialId}/hero.jpg`
- Memory media: `memorials/{memorialId}/memories/{timestamp}_{id}.{ext}`
- User avatars: `users/{userId}/avatar.jpg`

---

## AI System

### Overview

Two Firebase Cloud Functions (v2) handle all AI interactions. Both use the shared `buildBowieSystemPrompt()` from `functions/src/bowiePersona.ts`, which constructs a rich system prompt instructing Claude to:

- Speak as the pet in first person, with warmth and gentle humour
- Keep responses to 2–4 sentences maximum
- Auto-detect the incoming language (Portuguese, English, Hebrew) and reply in kind
- Never break character or mention being an AI
- Reference specific details from the triggering message or context memories

### Function 1 — `generateAIResponse` (`aiPersona.ts`)

**Trigger**: `onDocumentCreated` on `memorials/{memorialId}/memories/{memoryId}`

**Flow**:
1. Checks `memorial.aiEnabled === true`; exits silently if disabled
2. Fetches the last 20 memories (excluding the new one) as context
3. Calls `claude-sonnet-4-6` with `max_tokens: 300`
4. Writes the AI reply to `memory.aiResponse = { text, generatedAt }`
5. Fetches Expo push tokens for all members except the memory author
6. Sends push notifications announcing the new memory

### Function 2 — `respondToChat` (`chatPersona.ts`)

**Trigger**: `onDocumentCreated` on `memorials/{memorialId}/chat/{messageId}`

**Flow**:
1. Only processes messages with `role === 'user'` (prevents infinite loops)
2. Checks `memorial.aiEnabled === true`
3. Fetches up to 10 recent memories for persona background context
4. Fetches the last 10 chat messages for conversational continuity
5. Calls `claude-sonnet-4-6` with full conversation history
6. Writes the assistant reply as a new document in the `chat` subcollection

### Pet Persona Prompt

The system prompt describes the pet as: *"a loyal, gentle dog with one bright blue eye and one dark eye … calm but playful … a quiet guardian."* The name is dynamically injected. Recent memories are appended as bullet points to ground the persona in real family moments.

The `ANTHROPIC_API_KEY` is stored as a Firebase Functions secret (not in source code).

---

## UI Screens

All screens use the brand palette (`bowie-50` to `bowie-900`, blues from `#f0f7ff` to `#1e3a5f`) and the cream background (`#faf8f5`) via NativeWind/Tailwind. The app is primarily in Brazilian Portuguese.

---

### Welcome Screen

**Route**: `/(auth)/welcome`
**Access**: Unauthenticated only

Landing screen displaying the "Bowie — Living Memorial" branding. Offers four entry points: Create Account, Already Have Account (login), Continue with Google, and Continue with Apple (iOS only). The Apple button is conditionally rendered using `Platform.OS === 'ios'`.

![Welcome](project-report-assets/welcome.png)

---

### Login Screen

**Route**: `/(auth)/login`
**Access**: Unauthenticated only

Email and password fields with a submit button. Handles `auth/invalid-credential` Firebase error with a user-friendly Portuguese message. On success, the root layout's auth listener automatically redirects to home. Includes a link to Register.

![Login](project-report-assets/login.png)

---

### Register Screen

**Route**: `/(auth)/register`
**Access**: Unauthenticated only

Name, email, and password fields (minimum 6-character password validation). Creates a Firebase Auth user and writes a Firestore `users/{uid}` document. On success, the root layout's auth listener automatically redirects to home. Includes a link to Login.

![Register](project-report-assets/register.png)

---

### Home Screen (Memorial List)

**Route**: `/(app)/home`
**Access**: Authenticated

Displays all memorials the authenticated user belongs to, loaded via a real-time Firestore `onSnapshot` subscription. Each memorial card shows the hero image (or a paw emoji placeholder), pet name, and a settings gear icon. Tapping a card navigates to the **Presence Screen** for that memorial. The header contains an avatar button (navigates to Profile) and a "+ Novo" button to create a new memorial. Long-pressing the settings icon opens an action sheet (web: a portal modal) to change hero photo or delete the memorial (owner only).

![Home Screen](project-report-assets/home.png)

---

### Create Memorial Screen

**Route**: `/(app)/create-memorial`
**Access**: Authenticated

Form with a photo picker (16:9 hero image), pet name field, species field (defaults to "Cachorro"), and optional breed field. On submission, creates a Firestore `memorials` document, uploads the hero image to Firebase Storage, then navigates to the new memorial's feed.

![Create Memorial Screen](project-report-assets/create-memorial.png)

---

### Profile Screen

**Route**: `/(app)/profile`
**Access**: Authenticated

Displays the user's avatar (tappable to pick a new one from the gallery), display name, and email. Provides a sign-out button. Avatar uploads are stored at `users/{userId}/avatar.jpg` in Firebase Storage and the URL is synced to both Firebase Auth profile and the Firestore user document.

![Profile Screen](project-report-assets/profile.png)

---

### Presence Screen (Living Memorial Landing)

**Route**: `/(app)/memorial/[id]/presence`
**Access**: Authenticated member

The emotional "entrance" to a memorial. Displays the pet's hero photo with a looping breathing/floating animation (`react-native-reanimated`). A gradient background is applied based on the selected environment. Users can switch between four environments:

| Environment | Emoji | Theme |
|---|---|---|
| Noite Estrelada (night) | 🌌 | Deep navy gradient |
| Campo Aberto (field) | 🌿 | Forest green gradient |
| Parque (park) | 🌳 | Leaf green gradient |
| Espaço Memorial (white) | 🕊️ | Light grey/white gradient |

The selected environment is persisted to Firestore via `updateMemorial`. An "Entrar" button navigates to the memorial feed.

![Presence Screen](project-report-assets/memorial-detail.png)

---

### Memorial Feed Screen

**Route**: `/(app)/memorial/[id]`
**Access**: Authenticated member

The main screen for a memorial. Contains:
- A hero image header (260px tall) with a gradient fade, pet name overlay, a back button, a chat button (💬), and a settings button (⚙️, owner only)
- A horizontal tab bar with tabs: **Lembranças** (feed), **Galeria**, **Linha do Tempo**, **Álbuns**, **Mapa**, **Membros**
- A tag filter chip bar (rendered only when tags exist)
- A real-time feed of `MemoryCard` components
- A `MemoryInput` component at the bottom for posting new memories (text + optional media + optional tags + optional location)

Each `MemoryCard` shows author, timestamp, text, media thumbnail, and reaction counts. Tapping a card navigates to the Memory Detail screen.

![Memorial Feed Screen](project-report-assets/memorial-feed.png)

---

### Memory Detail Screen

**Route**: `/(app)/memorial/[id]/memory/[memoryId]`
**Access**: Authenticated member

Full-detail view for a single memory:
- Horizontal paginated media carousel (photos/videos)
- Author avatar, name, and formatted date
- Full memory text
- `ReactionBar` for Love, Miss You, Funny, Like reactions
- AI response block (shown when `memory.aiResponse` exists) — styled with a bowie-blue tint and a "Resposta do memorial ✨" label
- Comments section with all existing comments and an input field to add new ones

---

### Gallery Screen

**Route**: `/(app)/memorial/[id]/gallery`
**Access**: Authenticated member

A 3-column photo/video grid aggregating all media from all memories in the memorial. Uses `expo-image` for efficient rendering. Dark background for visual focus. Empty state shown when no media has been posted.

![Gallery Screen](project-report-assets/gallery.png)

---

### Timeline Screen

**Route**: `/(app)/memorial/[id]/timeline`
**Access**: Authenticated member

Memories grouped by month and displayed chronologically. Each month group has a blue dot marker, a bold month/year label, and a horizontal divider. Each memory item within a group shows a small thumbnail (if media exists), a 2-line text preview, date, and author name.

![Timeline Screen](project-report-assets/timeline.png)

---

### Albums Screen

**Route**: `/(app)/memorial/[id]/albums`
**Access**: Authenticated member

A 2-column grid of named photo albums. A "+ Novo álbum" button opens a modal with a text input to name the new album. Albums are created in the Firestore `albums` subcollection. Each album card shows the cover photo (or a placeholder), album name, and photo count.

![Albums Screen](project-report-assets/albums.png)

---

### Map Screen

**Route**: `/(app)/memorial/[id]/map`
**Access**: Authenticated member

Displays a `react-native-maps` map with pin markers for all memories that have geolocation data attached. Each marker shows the location name and first 60 characters of the memory text. On web, a message is shown instead ("Mapa disponível no app móvel") along with a count of located memories. When no memories have location data, an empty state is shown.

![Map Screen](project-report-assets/map.png)

---

### Chat Screen

**Route**: `/(app)/memorial/[id]/chat`
**Access**: Authenticated member

A full-screen chat interface for conversing directly with the pet's AI persona. Messages are stored in the Firestore `chat` subcollection and displayed in real time. User messages appear on the right in dark blue; AI replies appear on the left in white with a blue border. While waiting for the Cloud Function to respond, a typing indicator is shown: `[pet name] está pensando...` with an activity spinner. A trash icon in the header clears the entire conversation history. The Cloud Function (`respondToChat`) is triggered by the new Firestore document and writes the assistant reply automatically.

![Chat Screen](project-report-assets/chat.png)

---

### Members Screen

**Route**: `/(app)/memorial/[id]/members`
**Access**: Authenticated member

Lists all current members with their userId and role badge (Criador / Colaborador / Visualizador). Contains an invite link generator that creates a single-use, 7-day Firestore `invites` document and returns a `bowieforever://invite?token=...` deep link. The generated link can be copied to clipboard or shared via the native share sheet.

![Members Screen](project-report-assets/members.png)

![Invite Flow](project-report-assets/invite.png)

---

### Memorial Settings Screen

**Route**: `/(app)/memorial/[id]/settings`
**Access**: Authenticated member (write actions: owner only)

Provides:
- An **AI Memory Companion toggle** (Switch) to enable/disable AI responses for this memorial. Only the owner can modify this; non-owners see a note explaining the restriction.
- A read-only summary of the memorial's name, species, and breed.
- A navigation row to the **Memory Book** screen.

![Memorial Settings Screen](project-report-assets/settings.png)

---

### Memory Book Screen

**Route**: `/(app)/memorial/[id]/book`
**Access**: Authenticated member

Generates a formatted HTML memory book for the pet. Shows a preview card with the pet name, species, memory count, and photo count. On native (iOS/Android), uses `expo-print` to render a PDF and `expo-sharing` to share it. On web, opens the HTML in a new browser tab. The PDF is disabled and grayed out if there are no memories yet.

---

## Brand & Design System

The design system is defined in `apps/mobile/tailwind.config.js`:

| Token | Value | Use |
|---|---|---|
| `bowie-50` | `#f0f7ff` | Lightest blue tint (backgrounds) |
| `bowie-100` | `#dbeafe` | Light blue (avatar bg, AI response bg) |
| `bowie-300` | `#93c5fd` | Mid blue (track colour, accents) |
| `bowie-500` | `#3b82f6` | Interactive blue (links, back buttons) |
| `bowie-900` | `#1e3a5f` | Primary dark navy (headings, buttons) |
| `cream` | `#faf8f5` | Screen background |

NativeWind v4 is used throughout, enabling Tailwind's `className` prop on React Native components, with a shared preset applied across both `apps/mobile` and `packages/ui`.

---

## Environment Variables

### `apps/mobile/.env`

```
EXPO_PUBLIC_FIREBASE_API_KEY
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN
EXPO_PUBLIC_FIREBASE_PROJECT_ID
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
EXPO_PUBLIC_FIREBASE_APP_ID
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
```

### Firebase Function Secret

```
ANTHROPIC_API_KEY     # Set via: firebase functions:secrets:set ANTHROPIC_API_KEY
```

---

## Development Commands

```bash
# From repo root
npm run dev          # Run all packages in watch mode (Turbo)
npm run build        # Build all packages
npm run lint         # Lint all packages

# From apps/mobile
npm start            # Expo dev server
npm run android      # Android emulator/device
npm run ios          # iOS simulator/device
npm run web          # Browser (default port 8083 in dev)

# From functions/
npm run build        # Compile TypeScript
npm run serve        # Firebase emulators (local functions dev)
npm run deploy       # Deploy functions to Firebase
```

---

*Report generated: 2026-03-09*

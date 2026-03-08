# Bowie Living Memorial — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a multi-pet living memorial platform where contributors share memories and receive AI-generated responses written from the pet's perspective.

**Architecture:** Turborepo monorepo with Expo (iOS/Android) and React Native Web (browser) apps sharing UI components, Firebase hooks, and types. Firebase handles auth, database, storage, and server-side AI calls via Cloud Functions.

**Tech Stack:** Turborepo, Expo SDK 52, Expo Router v4, React Native Web, NativeWind v4, Zustand, Firebase v10, TypeScript, Claude API (claude-sonnet-4-6), EAS Build.

---

## Sprint 0: Monorepo & Project Scaffolding

**Sprint Goal:** Working monorepo with Expo app running on iOS, Android, and web with Firebase connected.

**Packages to install this sprint:**
- `turbo` — monorepo task runner
- `expo` SDK 52, `expo-router`, `expo-status-bar`
- `react-native-web`, `@expo/webpack-config`
- `nativewind` v4, `tailwindcss`
- `firebase` v10
- `typescript`, `@types/react`, `@types/react-native`

---

### Task 0.1: Initialize Turborepo monorepo

**Files:**
- Create: `package.json` (root)
- Create: `turbo.json`
- Create: `apps/mobile/` (Expo app)
- Create: `apps/web/` (RN Web app)
- Create: `packages/ui/`
- Create: `packages/firebase/`
- Create: `packages/ai/`

**Step 1: Scaffold the monorepo**

```bash
mkdir -p apps/mobile apps/web packages/ui packages/firebase packages/ai
```

**Step 2: Create root package.json**

```json
{
  "name": "bowie-forever",
  "private": true,
  "workspaces": ["apps/*", "packages/*"],
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "lint": "turbo run lint",
    "test": "turbo run test"
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.4.0"
  }
}
```

**Step 3: Create turbo.json**

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
    "dev": { "cache": false, "persistent": true },
    "lint": {},
    "test": {}
  }
}
```

**Step 4: Run install**

```bash
npm install
```
Expected: `node_modules/` created at root, workspaces linked.

**Step 5: Commit**

```bash
git init
git add .
git commit -m "chore: initialize Turborepo monorepo"
```

---

### Task 0.2: Create Expo mobile app

**Files:**
- Create: `apps/mobile/package.json`
- Create: `apps/mobile/app.json`
- Create: `apps/mobile/tsconfig.json`
- Create: `apps/mobile/app/_layout.tsx`
- Create: `apps/mobile/app/index.tsx`

**Step 1: Scaffold Expo app**

```bash
cd apps/mobile
npx create-expo-app@latest . --template blank-typescript
```
Expected: Expo project created with `app/`, `assets/`.

**Step 2: Update apps/mobile/package.json to add workspace name**

```json
{
  "name": "@bowie/mobile",
  "version": "0.0.1"
}
```
(merge with existing fields from create-expo-app)

**Step 3: Add Expo Router**

```bash
npx expo install expo-router expo-linking expo-constants expo-status-bar
```

**Step 4: Update app.json for Expo Router**

```json
{
  "expo": {
    "name": "Bowie Forever",
    "slug": "bowie-forever",
    "scheme": "bowieforever",
    "version": "1.0.0",
    "orientation": "portrait",
    "web": { "bundler": "metro" },
    "plugins": ["expo-router"]
  }
}
```

**Step 5: Create apps/mobile/app/_layout.tsx**

```tsx
import { Stack } from 'expo-router';

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

**Step 6: Create apps/mobile/app/index.tsx**

```tsx
import { Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>Bowie Forever</Text>
    </View>
  );
}
```

**Step 7: Run and verify**

```bash
npx expo start
```
Expected: Metro bundler starts, app loads on simulator showing "Bowie Forever".

**Step 8: Commit**

```bash
git add apps/mobile/
git commit -m "feat: scaffold Expo mobile app with Router"
```

---

### Task 0.3: Setup NativeWind (Tailwind for React Native)

**Files:**
- Modify: `apps/mobile/package.json`
- Create: `apps/mobile/tailwind.config.js`
- Create: `apps/mobile/global.css`
- Modify: `apps/mobile/babel.config.js`

**Step 1: Install NativeWind**

```bash
cd apps/mobile
npx expo install nativewind tailwindcss react-native-reanimated react-native-safe-area-context
```

**Step 2: Create tailwind.config.js**

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', '../../packages/ui/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bowie: {
          50: '#f0f7ff',
          500: '#3b82f6',
          900: '#1e3a5f',
        },
        cream: '#faf8f5',
      },
      fontFamily: {
        serif: ['Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
```

**Step 3: Create global.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

**Step 4: Update babel.config.js**

```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
```

**Step 5: Update apps/mobile/app/_layout.tsx to import CSS**

```tsx
import '../global.css';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

**Step 6: Test NativeWind in index.tsx**

```tsx
import { Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-cream">
      <Text className="text-3xl font-bold text-bowie-900">Bowie Forever</Text>
    </View>
  );
}
```

**Step 7: Run and verify**

```bash
npx expo start
```
Expected: App shows styled text with custom colors.

**Step 8: Commit**

```bash
git add .
git commit -m "feat: add NativeWind Tailwind styling"
```

---

### Task 0.4: Setup Firebase package

**Files:**
- Create: `packages/firebase/package.json`
- Create: `packages/firebase/tsconfig.json`
- Create: `packages/firebase/src/index.ts`
- Create: `packages/firebase/src/config.ts`
- Create: `packages/firebase/src/types.ts`

**Step 1: Create packages/firebase/package.json**

```json
{
  "name": "@bowie/firebase",
  "version": "0.0.1",
  "main": "src/index.ts",
  "dependencies": {
    "firebase": "^10.12.0"
  }
}
```

**Step 2: Go to console.firebase.google.com, create project "bowie-forever"**

Enable:
- Authentication (Email/Password, Google, Apple)
- Firestore Database (start in test mode)
- Storage
- Functions (requires Blaze plan)

**Step 3: Create packages/firebase/src/config.ts**

```ts
import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
```

**Step 4: Create apps/mobile/.env.local with your Firebase values**

```
EXPO_PUBLIC_FIREBASE_API_KEY=your_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

**Step 5: Create packages/firebase/src/types.ts**

```ts
export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  createdAt: Date;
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
  members: MemorialMember[];
  aiEnabled: boolean;
  aiPersonaPrompt?: string;
  createdAt: Date;
}

export interface MediaItem {
  url: string;
  type: 'photo' | 'video';
}

export interface AIResponse {
  text: string;
  generatedAt: Date;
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
  createdAt: Date;
}

export interface Invite {
  id: string;
  memorialId: string;
  email?: string;
  role: 'contributor' | 'viewer';
  token: string;
  expiresAt: Date;
}
```

**Step 6: Create packages/firebase/src/index.ts**

```ts
export * from './config';
export * from './types';
```

**Step 7: Add .gitignore entry for env files**

Add to `.gitignore`:
```
.env.local
.env*.local
```

**Step 8: Commit**

```bash
git add packages/firebase/ .gitignore
git commit -m "feat: add Firebase package with types and config"
```

---

## Sprint 1: Authentication

**Sprint Goal:** Users can sign up/login with email, Google, or Apple. Auth state persists across app restarts.

**Packages to install this sprint:**
- `expo-auth-session`, `expo-crypto` — OAuth helpers
- `@react-native-google-signin/google-signin` — Google auth
- `expo-apple-authentication` — Apple auth
- `zustand` — global auth state
- `react-native-safe-area-context` — safe area layout

---

### Task 1.1: Auth store with Zustand

**Files:**
- Create: `packages/firebase/src/auth.ts`
- Create: `apps/mobile/stores/authStore.ts`

**Step 1: Create packages/firebase/src/auth.ts**

```ts
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithCredential,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './config';

export async function registerWithEmail(email: string, password: string, name: string) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  await setDoc(doc(db, 'users', cred.user.uid), {
    name,
    email,
    createdAt: serverTimestamp(),
  });
  return cred.user;
}

export async function loginWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signInWithGoogle(idToken: string) {
  const credential = GoogleAuthProvider.credential(idToken);
  const cred = await signInWithCredential(auth, credential);
  await ensureUserDocument(cred.user);
  return cred.user;
}

export async function signInWithApple(identityToken: string) {
  const provider = new OAuthProvider('apple.com');
  const credential = provider.credential({ idToken: identityToken });
  const cred = await signInWithCredential(auth, credential);
  await ensureUserDocument(cred.user);
  return cred.user;
}

async function ensureUserDocument(user: FirebaseUser) {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      name: user.displayName || 'Anonymous',
      email: user.email,
      avatarUrl: user.photoURL,
      createdAt: serverTimestamp(),
    });
  }
}

export async function signOut() {
  await firebaseSignOut(auth);
}

export function onAuthChanged(callback: (user: FirebaseUser | null) => void) {
  return onAuthStateChanged(auth, callback);
}
```

**Step 2: Install Zustand**

```bash
cd apps/mobile
npx expo install zustand
```

**Step 3: Create apps/mobile/stores/authStore.ts**

```ts
import { create } from 'zustand';
import { User as FirebaseUser } from 'firebase/auth';

interface AuthState {
  user: FirebaseUser | null;
  loading: boolean;
  setUser: (user: FirebaseUser | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
}));
```

**Step 4: Wire auth listener in _layout.tsx**

```tsx
import '../global.css';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { onAuthChanged } from '@bowie/firebase';
import { useAuthStore } from '../stores/authStore';

export default function RootLayout() {
  const { setUser, setLoading, user, loading } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const unsub = onAuthChanged((u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === '(auth)';
    if (!user && !inAuth) router.replace('/(auth)/welcome');
    if (user && inAuth) router.replace('/(app)/home');
  }, [user, loading]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
```

**Step 5: Commit**

```bash
git add .
git commit -m "feat: auth store and Firebase auth helpers"
```

---

### Task 1.2: Welcome & Login screens

**Files:**
- Create: `apps/mobile/app/(auth)/_layout.tsx`
- Create: `apps/mobile/app/(auth)/welcome.tsx`
- Create: `apps/mobile/app/(auth)/login.tsx`
- Create: `apps/mobile/app/(auth)/register.tsx`

**Step 1: Create apps/mobile/app/(auth)/_layout.tsx**

```tsx
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

**Step 2: Create apps/mobile/app/(auth)/welcome.tsx**

```tsx
import { View, Text, Image, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 items-center justify-center px-8 gap-6">
        <Text className="font-serif text-5xl text-bowie-900">Bowie</Text>
        <Text className="text-base text-gray-500 tracking-widest uppercase">Living Memorial</Text>

        <View className="w-full gap-3 mt-8">
          <Pressable
            className="bg-bowie-900 rounded-2xl py-4 items-center"
            onPress={() => router.push('/(auth)/register')}
          >
            <Text className="text-white text-base font-semibold">Criar conta</Text>
          </Pressable>

          <Pressable
            className="border border-bowie-900 rounded-2xl py-4 items-center"
            onPress={() => router.push('/(auth)/login')}
          >
            <Text className="text-bowie-900 text-base font-semibold">Entrar</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
```

**Step 3: Create apps/mobile/app/(auth)/login.tsx**

```tsx
import { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { loginWithEmail } from '@bowie/firebase';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogin() {
    if (!email || !password) return;
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      // auth listener in _layout will redirect
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 px-8 justify-center gap-4">
        <Text className="font-serif text-3xl text-bowie-900 mb-4">Entrar</Text>

        <TextInput
          className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base"
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base"
          placeholder="Senha"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Pressable
          className="bg-bowie-900 rounded-2xl py-4 items-center mt-2"
          onPress={handleLogin}
          disabled={loading}
        >
          <Text className="text-white text-base font-semibold">
            {loading ? 'Entrando...' : 'Entrar'}
          </Text>
        </Pressable>

        <Pressable onPress={() => router.back()}>
          <Text className="text-center text-gray-500 mt-2">Voltar</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
```

**Step 4: Create apps/mobile/app/(auth)/register.tsx** (same pattern as login, calls `registerWithEmail`)

```tsx
import { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { registerWithEmail } from '@bowie/firebase';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleRegister() {
    if (!name || !email || !password) return;
    setLoading(true);
    try {
      await registerWithEmail(email, password, name);
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 px-8 justify-center gap-4">
        <Text className="font-serif text-3xl text-bowie-900 mb-4">Criar conta</Text>

        <TextInput
          className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base"
          placeholder="Seu nome"
          value={name}
          onChangeText={setName}
        />
        <TextInput
          className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base"
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base"
          placeholder="Senha (min. 6 caracteres)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Pressable
          className="bg-bowie-900 rounded-2xl py-4 items-center mt-2"
          onPress={handleRegister}
          disabled={loading}
        >
          <Text className="text-white text-base font-semibold">
            {loading ? 'Criando...' : 'Criar conta'}
          </Text>
        </Pressable>

        <Pressable onPress={() => router.back()}>
          <Text className="text-center text-gray-500 mt-2">Voltar</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
```

**Step 5: Run and test auth flow**

```bash
npx expo start
```
Expected: Welcome → Register → creates user in Firebase Auth + Firestore → redirects to (app)/home (which will 404 for now, that's ok).

**Step 6: Commit**

```bash
git add .
git commit -m "feat: auth screens - welcome, login, register"
```

---

### Task 1.3: Google Sign-In

**Files:**
- Modify: `packages/firebase/src/auth.ts`
- Modify: `apps/mobile/app/(auth)/welcome.tsx`

**Step 1: Install**

```bash
npx expo install @react-native-google-signin/google-signin
```

**Step 2: Configure in welcome.tsx — add Google button**

```tsx
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { signInWithGoogle } from '@bowie/firebase';

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});

async function handleGoogle() {
  try {
    await GoogleSignin.hasPlayServices();
    const { data } = await GoogleSignin.signIn();
    if (data?.idToken) await signInWithGoogle(data.idToken);
  } catch (e: any) {
    if (e.code !== statusCodes.SIGN_IN_CANCELLED) Alert.alert('Erro', e.message);
  }
}
```

Add button in welcome.tsx:
```tsx
<Pressable
  className="bg-white border border-gray-200 rounded-2xl py-4 items-center flex-row justify-center gap-2"
  onPress={handleGoogle}
>
  <Text className="text-gray-700 text-base font-semibold">Continuar com Google</Text>
</Pressable>
```

**Step 3: Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to .env.local**

Get this from Google Cloud Console → OAuth credentials.

**Step 4: Commit**

```bash
git add .
git commit -m "feat: Google Sign-In"
```

---

### Task 1.4: Apple Sign-In

**Files:**
- Modify: `apps/mobile/app/(auth)/welcome.tsx`
- Modify: `apps/mobile/app.json`

**Step 1: Install**

```bash
npx expo install expo-apple-authentication
```

**Step 2: Enable in app.json**

```json
{
  "expo": {
    "plugins": ["expo-router", "expo-apple-authentication"]
  }
}
```

**Step 3: Add Apple button in welcome.tsx (iOS only)**

```tsx
import * as AppleAuthentication from 'expo-apple-authentication';
import { signInWithApple } from '@bowie/firebase';

// In JSX, conditionally render:
{Platform.OS === 'ios' && (
  <AppleAuthentication.AppleAuthenticationButton
    buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
    buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
    cornerRadius={16}
    style={{ width: '100%', height: 52 }}
    onPress={async () => {
      try {
        const cred = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
        });
        if (cred.identityToken) await signInWithApple(cred.identityToken);
      } catch (e: any) {
        if (e.code !== 'ERR_REQUEST_CANCELED') Alert.alert('Erro', e.message);
      }
    }}
  />
)}
```

**Step 4: Commit**

```bash
git add .
git commit -m "feat: Apple Sign-In (iOS)"
```

---

## Sprint 2: Memorial Creation & Home

**Sprint Goal:** Users can create a memorial with a hero photo, see a list of their memorials, and navigate into one.

**Packages to install this sprint:**
- `expo-image-picker` — select hero photo
- `expo-image` — performant image rendering
- `@react-native-firebase/storage` — or use Firebase JS SDK upload

---

### Task 2.1: Firestore memorial helpers

**Files:**
- Create: `packages/firebase/src/memorials.ts`
- Modify: `packages/firebase/src/index.ts`

**Step 1: Create packages/firebase/src/memorials.ts**

```ts
import {
  collection, doc, addDoc, updateDoc, getDoc, getDocs,
  query, where, onSnapshot, serverTimestamp, arrayUnion,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './config';
import { Memorial } from './types';

export async function createMemorial(data: {
  name: string;
  species: string;
  breed?: string;
  ownerId: string;
  ownerName: string;
}) {
  const docRef = await addDoc(collection(db, 'memorials'), {
    ...data,
    members: [{ userId: data.ownerId, role: 'owner' }],
    aiEnabled: true,
    heroImageUrl: null,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function uploadHeroImage(memorialId: string, uri: string): Promise<string> {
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

export function subscribeToUserMemorials(userId: string, cb: (memorials: Memorial[]) => void) {
  const q = query(
    collection(db, 'memorials'),
    where('members', 'array-contains', { userId, role: 'owner' })
  );
  // Note: array-contains on objects is limited in Firestore.
  // Use a denormalized memberIds array for querying:
  return onSnapshot(
    query(collection(db, 'memorials'), where('memberIds', 'array-contains', userId)),
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Memorial)))
  );
}
```

> **Note:** Add `memberIds: string[]` to Memorial type and include it when creating/updating members. This allows Firestore `array-contains` queries on user IDs without querying nested objects.

**Step 2: Update Memorial type in types.ts**

```ts
export interface Memorial {
  // ... existing fields
  memberIds: string[]; // flat array for Firestore querying
}
```

**Step 3: Update createMemorial to include memberIds**

```ts
memberIds: [data.ownerId],
```

**Step 4: Export from index.ts**

```ts
export * from './memorials';
```

**Step 5: Commit**

```bash
git add .
git commit -m "feat: Firestore memorial CRUD helpers"
```

---

### Task 2.2: Create Memorial screen

**Files:**
- Create: `apps/mobile/app/(app)/_layout.tsx`
- Create: `apps/mobile/app/(app)/home.tsx`
- Create: `apps/mobile/app/(app)/create-memorial.tsx`

**Step 1: Create apps/mobile/app/(app)/_layout.tsx**

```tsx
import { Stack } from 'expo-router';

export default function AppLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

**Step 2: Create apps/mobile/app/(app)/create-memorial.tsx**

```tsx
import { useState } from 'react';
import { View, Text, TextInput, Pressable, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { createMemorial, uploadHeroImage } from '@bowie/firebase';
import { useAuthStore } from '../../stores/authStore';

export default function CreateMemorialScreen() {
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('Cachorro');
  const [breed, setBreed] = useState('');
  const [heroUri, setHeroUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { user } = useAuthStore();
  const router = useRouter();

  async function pickHero() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      aspect: [16, 9],
    });
    if (!result.canceled) setHeroUri(result.assets[0].uri);
  }

  async function handleCreate() {
    if (!name || !user) return;
    setLoading(true);
    try {
      const id = await createMemorial({
        name,
        species,
        breed,
        ownerId: user.uid,
        ownerName: user.displayName || 'Anônimo',
      });
      if (heroUri) await uploadHeroImage(id, heroUri);
      router.replace(`/(app)/memorial/${id}`);
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 px-6 py-4 gap-4">
        <Text className="font-serif text-3xl text-bowie-900">Novo Memorial</Text>

        <Pressable
          onPress={pickHero}
          className="w-full h-48 bg-gray-100 rounded-2xl overflow-hidden items-center justify-center"
        >
          {heroUri ? (
            <Image source={{ uri: heroUri }} className="w-full h-full" resizeMode="cover" />
          ) : (
            <Text className="text-gray-400 text-base">Adicionar foto principal</Text>
          )}
        </Pressable>

        <TextInput
          className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base"
          placeholder="Nome do pet (ex: Bowie)"
          value={name}
          onChangeText={setName}
        />

        <TextInput
          className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base"
          placeholder="Espécie (ex: Cachorro, Gato)"
          value={species}
          onChangeText={setSpecies}
        />

        <TextInput
          className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base"
          placeholder="Raça (opcional)"
          value={breed}
          onChangeText={setBreed}
        />

        <Pressable
          className="bg-bowie-900 rounded-2xl py-4 items-center mt-4"
          onPress={handleCreate}
          disabled={loading || !name}
        >
          <Text className="text-white text-base font-semibold">
            {loading ? 'Criando...' : 'Criar memorial'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
```

**Step 3: Create apps/mobile/app/(app)/home.tsx**

```tsx
import { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { subscribeToUserMemorials } from '@bowie/firebase';
import { Memorial } from '@bowie/firebase';
import { useAuthStore } from '../../stores/authStore';

export default function HomeScreen() {
  const [memorials, setMemorials] = useState<Memorial[]>([]);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!user) return;
    return subscribeToUserMemorials(user.uid, setMemorials);
  }, [user]);

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 px-6">
        <View className="flex-row justify-between items-center py-4">
          <Text className="font-serif text-2xl text-bowie-900">Seus memoriais</Text>
          <Pressable
            className="bg-bowie-900 px-4 py-2 rounded-xl"
            onPress={() => router.push('/(app)/create-memorial')}
          >
            <Text className="text-white font-semibold">+ Novo</Text>
          </Pressable>
        </View>

        <FlatList
          data={memorials}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/(app)/memorial/${item.id}`)}
              className="mb-4 rounded-2xl overflow-hidden bg-white shadow-sm"
            >
              {item.heroImageUrl && (
                <Image
                  source={{ uri: item.heroImageUrl }}
                  style={{ width: '100%', height: 160 }}
                  contentFit="cover"
                />
              )}
              <View className="p-4">
                <Text className="font-serif text-xl text-bowie-900">{item.name}</Text>
                <Text className="text-gray-400 text-sm tracking-widest uppercase">
                  Living Memorial
                </Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-20">
              <Text className="text-gray-400 text-base">Nenhum memorial ainda.</Text>
              <Text className="text-gray-400 text-sm mt-1">Crie o primeiro!</Text>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}
```

**Step 4: Install expo-image and expo-image-picker**

```bash
npx expo install expo-image expo-image-picker
```

**Step 5: Run and test**

```bash
npx expo start
```
Expected: Login → Home (empty state) → Create memorial → form → creates in Firestore → redirects.

**Step 6: Commit**

```bash
git add .
git commit -m "feat: memorial creation and home screen"
```

---

## Sprint 3: Memorial Screen & Memory Feed

**Sprint Goal:** The main memorial screen matches the mockup — hero image, pet name, chat-style memory feed with real-time updates.

**Packages to install this sprint:**
- `expo-linear-gradient` — gradient overlays on hero
- `react-native-gesture-handler` — swipe/scroll interactions
- `@gorhom/bottom-sheet` — media attach bottom sheet

---

### Task 3.1: Firestore memory helpers

**Files:**
- Create: `packages/firebase/src/memories.ts`
- Modify: `packages/firebase/src/index.ts`

**Step 1: Create packages/firebase/src/memories.ts**

```ts
import {
  collection, addDoc, onSnapshot, query,
  orderBy, serverTimestamp, updateDoc, doc, arrayUnion, arrayRemove,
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
}) {
  // Upload media first
  const mediaUrls: MediaItem[] = [];
  for (const media of data.mediaUris) {
    const response = await fetch(media.uri);
    const blob = await response.blob();
    const ext = media.type === 'photo' ? 'jpg' : 'mp4';
    const storageRef = ref(
      storage,
      `memorials/${data.memorialId}/memories/${Date.now()}.${ext}`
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

export function subscribeToMemories(memorialId: string, cb: (memories: Memory[]) => void) {
  const q = query(
    collection(db, 'memorials', memorialId, 'memories'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, memorialId, ...d.data() } as Memory)))
  );
}

export async function toggleLike(memorialId: string, memoryId: string, userId: string, liked: boolean) {
  const ref = doc(db, 'memorials', memorialId, 'memories', memoryId);
  await updateDoc(ref, {
    likes: liked ? arrayRemove(userId) : arrayUnion(userId),
  });
}
```

**Step 2: Export from index.ts**

```ts
export * from './memories';
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: Firestore memory CRUD helpers"
```

---

### Task 3.2: Memorial screen (main screen from mockup)

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id].tsx`
- Create: `packages/ui/src/MemoryCard.tsx`
- Create: `packages/ui/src/MemoryInput.tsx`

**Step 1: Create packages/ui/package.json**

```json
{
  "name": "@bowie/ui",
  "version": "0.0.1",
  "main": "src/index.ts"
}
```

**Step 2: Create packages/ui/src/MemoryCard.tsx**

```tsx
import { View, Text, Image, Pressable } from 'react-native';
import { Memory } from '@bowie/firebase';

interface Props {
  memory: Memory;
  currentUserId: string;
  onLike: () => void;
}

export function MemoryCard({ memory, currentUserId, onLike }: Props) {
  const liked = memory.likes.includes(currentUserId);
  const date = memory.createdAt
    ? new Date(memory.createdAt.seconds * 1000).toLocaleDateString('pt-BR')
    : '';

  return (
    <View className="mb-4">
      {/* User memory bubble */}
      <View className="bg-white rounded-2xl rounded-tl-sm p-4 mx-4 shadow-sm">
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-sm font-semibold text-bowie-900">{memory.authorName}</Text>
          <Text className="text-xs text-gray-400">{date}</Text>
        </View>
        <Text className="text-base text-gray-700 leading-6">{memory.text}</Text>

        {/* Media grid */}
        {memory.mediaUrls.length > 0 && (
          <View className="flex-row flex-wrap gap-2 mt-3">
            {memory.mediaUrls.map((m, i) => (
              <Image
                key={i}
                source={{ uri: m.url }}
                className="w-24 h-24 rounded-xl"
                resizeMode="cover"
              />
            ))}
          </View>
        )}

        {/* Like button */}
        <Pressable onPress={onLike} className="flex-row items-center gap-1 mt-3">
          <Text className="text-lg">{liked ? '❤️' : '🤍'}</Text>
          <Text className="text-sm text-gray-400">{memory.likes.length}</Text>
        </Pressable>
      </View>

      {/* AI response bubble */}
      {memory.aiResponse && (
        <View className="bg-bowie-50 rounded-2xl rounded-tr-sm p-4 mx-4 mt-2 ml-10 shadow-sm border border-bowie-100">
          <Text className="text-xs font-semibold text-bowie-500 mb-1">
            {/* pet name will be passed as prop in later refactor */}
            Memorial
          </Text>
          <Text className="text-base text-bowie-900 leading-6 italic">
            "{memory.aiResponse.text}"
          </Text>
        </View>
      )}
    </View>
  );
}
```

**Step 3: Create packages/ui/src/MemoryInput.tsx**

```tsx
import { useState } from 'react';
import { View, TextInput, Pressable, Text } from 'react-native';

interface Props {
  onSend: (text: string, mediaUris: { uri: string; type: 'photo' | 'video' }[]) => Promise<void>;
  onPickMedia: () => void;
}

export function MemoryInput({ onSend, onPickMedia }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSend() {
    if (!text.trim()) return;
    setSending(true);
    await onSend(text.trim(), []);
    setText('');
    setSending(false);
  }

  return (
    <View className="border-t border-gray-100 bg-white px-4 py-3 flex-row items-end gap-3">
      <Pressable onPress={onPickMedia} className="pb-2">
        <Text className="text-2xl">📷</Text>
      </Pressable>
      <TextInput
        className="flex-1 bg-gray-50 rounded-xl px-4 py-3 text-base max-h-32"
        placeholder="Escreva uma lembrança..."
        value={text}
        onChangeText={setText}
        multiline
      />
      <Pressable
        onPress={handleSend}
        disabled={sending || !text.trim()}
        className="bg-bowie-900 rounded-xl px-4 py-3"
      >
        <Text className="text-white font-semibold text-sm">
          {sending ? '...' : 'Enviar'}
        </Text>
      </Pressable>
    </View>
  );
}
```

**Step 4: Create packages/ui/src/index.ts**

```ts
export * from './MemoryCard';
export * from './MemoryInput';
```

**Step 5: Create apps/mobile/app/(app)/memorial/[id].tsx**

```tsx
import { useEffect, useState } from 'react';
import { View, Text, FlatList, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import {
  getMemorial, subscribeToMemories, addMemory, toggleLike,
  Memorial, Memory,
} from '@bowie/firebase';
import { MemoryCard, MemoryInput } from '@bowie/ui';
import { useAuthStore } from '../../../stores/authStore';

export default function MemorialScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const { user } = useAuthStore();

  useEffect(() => {
    getMemorial(id).then(setMemorial);
    return subscribeToMemories(id, setMemories);
  }, [id]);

  async function handleSend(text: string, mediaUris: { uri: string; type: 'photo' | 'video' }[]) {
    if (!user || !memorial) return;
    try {
      await addMemory({
        memorialId: id,
        authorId: user.uid,
        authorName: user.displayName || 'Anônimo',
        text,
        mediaUris,
      });
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    }
  }

  return (
    <View className="flex-1 bg-cream">
      {/* Hero */}
      <View className="h-64 w-full">
        {memorial?.heroImageUrl ? (
          <Image
            source={{ uri: memorial.heroImageUrl }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
        ) : (
          <View className="flex-1 bg-bowie-100" />
        )}
        <LinearGradient
          colors={['transparent', 'rgba(250,248,245,0.95)']}
          className="absolute bottom-0 left-0 right-0 h-24"
        />
        <View className="absolute bottom-4 left-0 right-0 items-center">
          <Text className="font-serif text-4xl text-bowie-900">{memorial?.name}</Text>
          <Text className="text-xs tracking-widest uppercase text-gray-500 mt-1">
            Living Memorial
          </Text>
        </View>
      </View>

      {/* Memory feed */}
      <FlatList
        data={memories}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MemoryCard
            memory={item}
            currentUserId={user?.uid || ''}
            onLike={() => toggleLike(id, item.id, user!.uid, item.likes.includes(user!.uid))}
          />
        )}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 16 }}
        inverted={false}
        ListEmptyComponent={
          <View className="items-center py-12">
            <Text className="text-gray-400">Seja o primeiro a compartilhar uma lembrança.</Text>
          </View>
        }
      />

      {/* Input */}
      <MemoryInput onSend={handleSend} onPickMedia={() => {}} />
    </View>
  );
}
```

**Step 6: Install expo-linear-gradient**

```bash
npx expo install expo-linear-gradient
```

**Step 7: Run and test**

```bash
npx expo start
```
Expected: Memorial screen renders with hero image, feed (empty), input bar. Post a memory — appears in feed in real-time.

**Step 8: Commit**

```bash
git add .
git commit -m "feat: memorial screen with real-time memory feed"
```

---

## Sprint 4: Media Attachments

**Sprint Goal:** Users can attach photos and videos to memories. Gallery screen shows all media.

**Packages to install this sprint:**
- `expo-video` — video playback
- `expo-image-picker` (already installed)

---

### Task 4.1: Photo/video picker in MemoryInput

**Files:**
- Modify: `packages/ui/src/MemoryInput.tsx`
- Modify: `apps/mobile/app/(app)/memorial/[id].tsx`

**Step 1: Update MemoryInput to hold selected media**

```tsx
import { useState } from 'react';
import { View, TextInput, Pressable, Text, Image, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

interface MediaPreview {
  uri: string;
  type: 'photo' | 'video';
}

interface Props {
  onSend: (text: string, media: MediaPreview[]) => Promise<void>;
}

export function MemoryInput({ onSend }: Props) {
  const [text, setText] = useState('');
  const [media, setMedia] = useState<MediaPreview[]>([]);
  const [sending, setSending] = useState(false);

  async function pickMedia() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: 4,
    });
    if (!result.canceled) {
      const picked = result.assets.map((a) => ({
        uri: a.uri,
        type: (a.type === 'video' ? 'video' : 'photo') as 'photo' | 'video',
      }));
      setMedia((prev) => [...prev, ...picked].slice(0, 4));
    }
  }

  async function handleSend() {
    if (!text.trim() && media.length === 0) return;
    setSending(true);
    await onSend(text.trim(), media);
    setText('');
    setMedia([]);
    setSending(false);
  }

  return (
    <View className="border-t border-gray-100 bg-white">
      {media.length > 0 && (
        <ScrollView horizontal className="px-4 py-2" showsHorizontalScrollIndicator={false}>
          {media.map((m, i) => (
            <View key={i} className="relative mr-2">
              <Image source={{ uri: m.uri }} className="w-16 h-16 rounded-xl" resizeMode="cover" />
              <Pressable
                className="absolute -top-1 -right-1 bg-gray-800 rounded-full w-5 h-5 items-center justify-center"
                onPress={() => setMedia((prev) => prev.filter((_, j) => j !== i))}
              >
                <Text className="text-white text-xs">x</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}
      <View className="flex-row items-end gap-3 px-4 py-3">
        <Pressable onPress={pickMedia} className="pb-2">
          <Text className="text-2xl">📷</Text>
        </Pressable>
        <TextInput
          className="flex-1 bg-gray-50 rounded-xl px-4 py-3 text-base max-h-32"
          placeholder="Escreva uma lembrança..."
          value={text}
          onChangeText={setText}
          multiline
        />
        <Pressable
          onPress={handleSend}
          disabled={sending || (!text.trim() && media.length === 0)}
          className="bg-bowie-900 rounded-xl px-4 py-3"
        >
          <Text className="text-white font-semibold text-sm">
            {sending ? '...' : 'Enviar'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
```

**Step 2: Create Gallery screen**

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/gallery.tsx`

```tsx
import { useEffect, useState } from 'react';
import { View, FlatList, Dimensions, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { subscribeToMemories, Memory } from '@bowie/firebase';

const COLS = 3;
const SIZE = Dimensions.get('window').width / COLS;

export default function GalleryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [allMedia, setAllMedia] = useState<{ url: string; type: string }[]>([]);

  useEffect(() => {
    return subscribeToMemories(id, (memories) => {
      const media = memories.flatMap((m) => m.mediaUrls);
      setAllMedia(media);
    });
  }, [id]);

  return (
    <View className="flex-1 bg-black">
      <FlatList
        data={allMedia}
        numColumns={COLS}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => (
          <Image
            source={{ uri: item.url }}
            style={{ width: SIZE, height: SIZE }}
            contentFit="cover"
          />
        )}
      />
    </View>
  );
}
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: photo/video attachments and gallery screen"
```

---

## Sprint 5: AI Pet Persona

**Sprint Goal:** When a memory is posted, a Cloud Function calls Claude and stores the pet's response. UI shows it as a typed bubble.

**Packages to install this sprint:**
- `firebase-admin`, `firebase-functions` — Cloud Functions
- `@anthropic-ai/sdk` — Claude API (server-side only)

---

### Task 5.1: Firebase Cloud Functions setup

**Files:**
- Create: `functions/package.json`
- Create: `functions/tsconfig.json`
- Create: `functions/src/index.ts`
- Create: `functions/src/aiPersona.ts`

**Step 1: Initialize Firebase Functions**

```bash
cd functions
npm init -y
npm install firebase-admin firebase-functions @anthropic-ai/sdk
npm install -D typescript @types/node
```

**Step 2: Create functions/tsconfig.json**

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "noImplicitReturns": true,
    "outDir": "lib",
    "sourceMap": true,
    "strict": true,
    "target": "es2019",
    "skipLibCheck": true
  },
  "compileOnSave": true,
  "include": ["src"]
}
```

**Step 3: Create functions/src/aiPersona.ts**

```ts
import * as admin from 'firebase-admin';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export const generateAIResponse = onDocumentCreated(
  'memorials/{memorialId}/memories/{memoryId}',
  async (event) => {
    const memorialId = event.params.memorialId;
    const memoryId = event.params.memoryId;
    const memoryData = event.data?.data();

    if (!memoryData) return;

    const db = admin.firestore();

    // Check if AI is enabled for this memorial
    const memorialSnap = await db.doc(`memorials/${memorialId}`).get();
    const memorial = memorialSnap.data();
    if (!memorial?.aiEnabled) return;

    // Get last 20 memories for context
    const memoriesSnap = await db
      .collection(`memorials/${memorialId}/memories`)
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();

    const contextMemories = memoriesSnap.docs
      .filter((d) => d.id !== memoryId)
      .map((d) => d.data().text)
      .filter(Boolean)
      .join('\n- ');

    const systemPrompt = `Você é ${memorial.name}, um ${memorial.species} amado que já partiu.
Você fala de forma carinhosa, brincalhona, em mensagens curtas — como um pet faria, cheio de amor e gratidão.
Responda na mesma língua da lembrança enviada.
${contextMemories ? `Baseado nessas lembranças que as pessoas compartilharam sobre você:\n- ${contextMemories}` : ''}
Responda à nova lembrança de forma tocante e breve (máximo 3 frases).`;

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 500,
      system: systemPrompt,
      messages: [{ role: 'user', content: memoryData.text }],
    });

    const aiText =
      response.content[0].type === 'text' ? response.content[0].text : '';

    await db.doc(`memorials/${memorialId}/memories/${memoryId}`).update({
      aiResponse: {
        text: aiText,
        generatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
    });
  }
);
```

**Step 4: Create functions/src/index.ts**

```ts
import * as admin from 'firebase-admin';

admin.initializeApp();

export { generateAIResponse } from './aiPersona';
```

**Step 5: Set Claude API key in Firebase**

```bash
firebase functions:secrets:set ANTHROPIC_API_KEY
# Enter your Claude API key when prompted
```

**Step 6: Deploy functions**

```bash
cd functions
npm run build
firebase deploy --only functions
```
Expected: `generateAIResponse` function deployed. Check Firebase console → Functions.

**Step 7: Test end-to-end**

Post a memory in the app. Wait 5-10 seconds. The memory card should show the AI response bubble.

**Step 8: Commit**

```bash
git add functions/
git commit -m "feat: AI pet persona via Cloud Functions + Claude API"
```

---

### Task 5.2: Typing animation for AI response

**Files:**
- Modify: `packages/ui/src/MemoryCard.tsx`

**Step 1: Add typing animation hook**

```tsx
import { useEffect, useState } from 'react';

function useTypingText(text: string, speed = 30) {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    setDisplayed('');
    if (!text) return;
    let i = 0;
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, i + 1));
      i++;
      if (i >= text.length) clearInterval(interval);
    }, speed);
    return () => clearInterval(interval);
  }, [text]);

  return displayed;
}
```

**Step 2: Use in MemoryCard AI bubble**

```tsx
const typedResponse = useTypingText(memory.aiResponse?.text || '');

// In render:
<Text className="text-base text-bowie-900 leading-6 italic">
  "{typedResponse}"
  {typedResponse.length < (memory.aiResponse?.text.length || 0) && (
    <Text className="text-bowie-300">|</Text>
  )}
</Text>
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: typing animation for AI pet response"
```

---

## Sprint 6: Multi-user & Invites

**Sprint Goal:** Memorial owners can invite family/friends via shareable link. Role-based access enforced.

**Packages to install this sprint:**
- `expo-sharing` — share invite link
- `expo-clipboard` — copy link to clipboard

---

### Task 6.1: Invite system backend

**Files:**
- Create: `packages/firebase/src/invites.ts`
- Create: `functions/src/invites.ts`

**Step 1: Create packages/firebase/src/invites.ts**

```ts
import { collection, addDoc, getDocs, query, where, updateDoc, doc, arrayUnion } from 'firebase/firestore';
import { db } from './config';

function generateToken() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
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
  });

  // Deep link: bowieforever://invite?token=xxx
  // Web: https://bowieforever.app/invite?token=xxx
  return `bowieforever://invite?token=${token}`;
}

export async function acceptInvite(token: string, userId: string): Promise<string | null> {
  const q = query(
    collection(db, 'invites'),
    where('token', '==', token),
    where('used', '==', false)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;

  const inviteDoc = snap.docs[0];
  const invite = inviteDoc.data();

  if (new Date(invite.expiresAt.toDate()) < new Date()) return null;

  // Add user to memorial
  await updateDoc(doc(db, 'memorials', invite.memorialId), {
    memberIds: arrayUnion(userId),
    members: arrayUnion({ userId, role: invite.role }),
  });

  // Mark invite used
  await updateDoc(inviteDoc.ref, { used: true });

  return invite.memorialId;
}
```

**Step 2: Create Members screen**

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/members.tsx`

```tsx
import { useState } from 'react';
import { View, Text, Pressable, Alert, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { createInviteLink } from '@bowie/firebase';
import { useLocalSearchParams } from 'expo-router';

export default function MembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [link, setLink] = useState('');

  async function handleCreateLink() {
    try {
      const url = await createInviteLink(id);
      setLink(url);
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    }
  }

  async function handleShare() {
    await Share.share({ message: `Venha compartilhar lembranças do Bowie: ${link}` });
  }

  async function handleCopy() {
    await Clipboard.setStringAsync(link);
    Alert.alert('Copiado!', 'Link copiado para a área de transferência.');
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 px-6 py-4">
        <Text className="font-serif text-2xl text-bowie-900 mb-6">Convidar pessoas</Text>

        <Pressable
          className="bg-bowie-900 rounded-2xl py-4 items-center"
          onPress={handleCreateLink}
        >
          <Text className="text-white font-semibold">Gerar link de convite</Text>
        </Pressable>

        {link !== '' && (
          <View className="mt-4 bg-white rounded-2xl p-4 gap-3">
            <Text className="text-gray-600 text-sm break-all">{link}</Text>
            <View className="flex-row gap-3">
              <Pressable
                className="flex-1 bg-gray-100 rounded-xl py-3 items-center"
                onPress={handleCopy}
              >
                <Text className="font-semibold text-gray-700">Copiar</Text>
              </Pressable>
              <Pressable
                className="flex-1 bg-bowie-900 rounded-xl py-3 items-center"
                onPress={handleShare}
              >
                <Text className="font-semibold text-white">Compartilhar</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
```

**Step 3: Handle deep link in _layout.tsx**

```tsx
import * as Linking from 'expo-linking';
import { acceptInvite } from '@bowie/firebase';

// Inside RootLayout useEffect:
const url = await Linking.getInitialURL();
if (url) {
  const parsed = Linking.parse(url);
  const token = parsed.queryParams?.token as string;
  if (token && user) {
    const memorialId = await acceptInvite(token, user.uid);
    if (memorialId) router.push(`/(app)/memorial/${memorialId}`);
  }
}
```

**Step 4: Commit**

```bash
git add .
git commit -m "feat: invite links and members screen"
```

---

## Sprint 7: Firestore Security Rules

**Sprint Goal:** Proper security — only members can read a memorial, only contributors/owners can write memories.

**Files:**
- Create: `firestore.rules`
- Create: `storage.rules`

---

### Task 7.1: Firestore security rules

**Step 1: Create firestore.rules**

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }

    function isMember(memorialId) {
      return isSignedIn() &&
        request.auth.uid in get(/databases/$(database)/documents/memorials/$(memorialId)).data.memberIds;
    }

    function isOwner(memorialId) {
      let memorial = get(/databases/$(database)/documents/memorials/$(memorialId)).data;
      return isSignedIn() && memorial.ownerId == request.auth.uid;
    }

    match /users/{userId} {
      allow read: if isSignedIn();
      allow write: if request.auth.uid == userId;
    }

    match /memorials/{memorialId} {
      allow read: if isMember(memorialId);
      allow create: if isSignedIn();
      allow update: if isOwner(memorialId);
      allow delete: if isOwner(memorialId);

      match /memories/{memoryId} {
        allow read: if isMember(memorialId);
        allow create: if isMember(memorialId);
        allow update: if isMember(memorialId) &&
          request.resource.data.diff(resource.data).affectedKeys().hasOnly(['likes']);
        allow delete: if isOwner(memorialId);
      }
    }

    match /invites/{inviteId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn();
      allow update: if isSignedIn(); // accepting invite
    }
  }
}
```

**Step 2: Create storage.rules**

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /memorials/{memorialId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
        && request.resource.size < 100 * 1024 * 1024; // 100MB max
    }
  }
}
```

**Step 3: Deploy rules**

```bash
firebase deploy --only firestore:rules,storage:rules
```
Expected: Rules deployed. Test by trying to read a memorial as a non-member (should fail).

**Step 4: Commit**

```bash
git add firestore.rules storage.rules
git commit -m "feat: Firestore and Storage security rules"
```

---

## Sprint 8: Polish, Navigation & Web

**Sprint Goal:** Memorial tab bar navigation, responsive web layout, loading/error states throughout, push notifications.

**Packages to install this sprint:**
- `expo-notifications` — push notifications
- `@expo/vector-icons` — tab bar icons
- `react-native-skeleton-content` — loading skeletons

---

### Task 8.1: Tab navigation in Memorial screen

**Files:**
- Modify: `apps/mobile/app/(app)/memorial/[id].tsx`

**Step 1: Add tab bar to memorial screen**

```tsx
// Add state for active tab
const [activeTab, setActiveTab] = useState<'feed' | 'gallery' | 'members'>('feed');

// Add tab bar below hero:
<View className="flex-row border-b border-gray-100 bg-white">
  {(['feed', 'gallery', 'members'] as const).map((tab) => (
    <Pressable
      key={tab}
      onPress={() => setActiveTab(tab)}
      className={`flex-1 py-3 items-center border-b-2 ${
        activeTab === tab ? 'border-bowie-900' : 'border-transparent'
      }`}
    >
      <Text className={activeTab === tab ? 'text-bowie-900 font-semibold' : 'text-gray-400'}>
        {tab === 'feed' ? 'Lembranças' : tab === 'gallery' ? 'Galeria' : 'Membros'}
      </Text>
    </Pressable>
  ))}
</View>
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: tab navigation in memorial screen"
```

---

### Task 8.2: Push notifications for new memories

**Files:**
- Modify: `apps/mobile/app/(app)/_layout.tsx`
- Modify: `functions/src/aiPersona.ts`

**Step 1: Install**

```bash
npx expo install expo-notifications expo-device
```

**Step 2: Register for push in _layout.tsx**

```tsx
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@bowie/firebase';

async function registerForPushNotifications(userId: string) {
  if (!Device.isDevice) return;
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return;
  const token = (await Notifications.getExpoPushTokenAsync()).data;
  await updateDoc(doc(db, 'users', userId), { pushToken: token });
}

// Call in useEffect when user is set
```

**Step 3: Send notification from Cloud Function when memory is created**

In `functions/src/aiPersona.ts`, after generating AI response, send push to all memorial members (except the author).

```ts
// After storing aiResponse:
const { Expo } = require('expo-server-sdk');
const expo = new Expo();

const memberIds: string[] = memorial.memberIds.filter(
  (uid: string) => uid !== memoryData.authorId
);

const tokens: string[] = [];
for (const uid of memberIds) {
  const userSnap = await db.doc(`users/${uid}`).get();
  const token = userSnap.data()?.pushToken;
  if (token && Expo.isExpoPushToken(token)) tokens.push(token);
}

if (tokens.length > 0) {
  await expo.sendPushNotificationsAsync(
    tokens.map((to) => ({
      to,
      title: `Nova lembrança de ${memoryData.authorName}`,
      body: memoryData.text.slice(0, 80),
      data: { memorialId },
    }))
  );
}
```

Install in functions: `npm install expo-server-sdk`

**Step 4: Commit**

```bash
git add .
git commit -m "feat: push notifications for new memories"
```

---

## Sprint 9: EAS Build & Deployment

**Sprint Goal:** App submitted to App Store (TestFlight) and Google Play (internal track). Web deployed to Firebase Hosting.

**Packages/tools:**
- `eas-cli` — Expo Application Services
- `firebase-tools` — Firebase Hosting

---

### Task 9.1: EAS Build setup

**Step 1: Install EAS CLI**

```bash
npm install -g eas-cli
eas login
```

**Step 2: Configure EAS**

```bash
cd apps/mobile
eas build:configure
```
Expected: `eas.json` created.

**Step 3: Update eas.json for production**

```json
{
  "cli": { "version": ">= 10.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "ios": { "simulator": false }
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

**Step 4: Build for iOS**

```bash
eas build --platform ios --profile production
```
Expected: Build queued on EAS servers. Takes ~10-15 minutes. Download .ipa when done.

**Step 5: Build for Android**

```bash
eas build --platform android --profile production
```

**Step 6: Submit to stores**

```bash
eas submit --platform ios
eas submit --platform android
```

**Step 7: Commit**

```bash
git add eas.json
git commit -m "chore: EAS build and submit configuration"
```

---

### Task 9.2: Firebase Hosting for web

**Step 1: Build web**

```bash
cd apps/mobile
npx expo export --platform web
```
Expected: `dist/` folder created.

**Step 2: Configure firebase.json**

```json
{
  "hosting": {
    "public": "apps/mobile/dist",
    "ignore": ["firebase.json", "**/.*"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  }
}
```

**Step 3: Deploy**

```bash
firebase deploy --only hosting
```
Expected: App live at `https://your-project.web.app`.

**Step 4: Commit**

```bash
git add firebase.json
git commit -m "chore: Firebase Hosting config for web"
```

---

## Sprint Summary

| Sprint | Goal | Key Deliverable |
|--------|------|-----------------|
| 0 | Monorepo & scaffolding | Turborepo + Expo + Firebase running |
| 1 | Authentication | Email + Google + Apple login |
| 2 | Memorial creation | Create memorial with hero photo |
| 3 | Memory feed | Real-time chat-style memory feed |
| 4 | Media attachments | Photos and videos in memories |
| 5 | AI persona | Claude responds as the pet |
| 6 | Multi-user & invites | Shareable invite links |
| 7 | Security | Firestore/Storage rules |
| 8 | Polish & notifications | Tabs, push notifications, web |
| 9 | Deployment | App Store, Play Store, web |

## Recommended Plugins / Packages Reference

| Category | Package | Sprint |
|----------|---------|--------|
| Monorepo | `turbo` | 0 |
| Framework | `expo`, `expo-router` | 0 |
| Styling | `nativewind`, `tailwindcss` | 0 |
| Backend | `firebase` v10 | 0 |
| Auth | `@react-native-google-signin/google-signin` | 1 |
| Auth | `expo-apple-authentication` | 1 |
| State | `zustand` | 1 |
| Images | `expo-image`, `expo-linear-gradient` | 2–3 |
| Media | `expo-image-picker`, `expo-video` | 4 |
| AI | `@anthropic-ai/sdk` (server-side) | 5 |
| Invites | `expo-sharing`, `expo-clipboard` | 6 |
| Notifications | `expo-notifications`, `expo-server-sdk` | 8 |
| Deployment | `eas-cli` | 9 |

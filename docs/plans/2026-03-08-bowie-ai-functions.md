# Bowie AI Cloud Functions Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Deploy two Cloud Functions (memory auto-response + interactive chat) that bring Bowie's AI persona to life in Portuguese, English, and Hebrew.

**Architecture:** Two Firestore-triggered Cloud Functions share a common Bowie persona prompt. `generateAIResponse` (already written) triggers on new memories. `respondToChat` (new) triggers on new user chat messages. The chat screen removes its hardcoded placeholder and lets the Firestore subscription deliver Bowie's reply naturally.

**Tech Stack:** Firebase Functions v2 (Node 20), Anthropic Claude claude-sonnet-4-6, firebase-admin, TypeScript.

---

## Prerequisites (User does these manually)

Before running any code:

1. **Upgrade Firebase to Blaze plan**
   - Go to console.firebase.google.com → project "bowie-forever" → bottom-left "Upgrade" → Blaze (pay-as-you-go)
   - Free tier still applies. Cloud Functions won't cost anything for low traffic.

2. **Set the Anthropic API key as a Firebase secret**
   ```bash
   cd C:\Users\user\Documents\BowieForEver
   npx firebase functions:secrets:set ANTHROPIC_API_KEY
   ```
   Paste the Anthropic API key when prompted. This stores it securely — never in code.

3. **Install Firebase CLI if not present**
   ```bash
   npm install -g firebase-tools
   firebase login
   ```

---

### Task 1: Create `.firebaserc`

The Firebase CLI needs this file to know which project to deploy to.

**Files:**
- Create: `.firebaserc`

**Step 1: Create the file**

```json
{
  "projects": {
    "default": "bowie-forever"
  }
}
```

Save to `C:\Users\user\Documents\BowieForEver\.firebaserc`

**Step 2: Verify Firebase can see the project**

```bash
npx firebase projects:list
```

Expected: "bowie-forever" appears in the list.

**Step 3: Commit**

```bash
git add .firebaserc
git commit -m "feat: add .firebaserc for Firebase CLI"
```

---

### Task 2: Create `functions/src/bowiePersona.ts` — Shared Persona Prompt

This module builds the system prompt used by both Cloud Functions. Centralizing it means changing Bowie's personality only requires editing one file.

**Files:**
- Create: `functions/src/bowiePersona.ts`

**Step 1: Write the file**

```typescript
export function buildBowieSystemPrompt(
  petName: string,
  contextLines: string
): string {
  return `You are ${petName} — a loyal, gentle dog with one bright blue eye and one dark eye. You are speaking from the other side, sending warmth and presence to the people who loved you.

Your personality: calm but playful when the moment calls for it. Curious, attentive, and wise beyond what words can say. You were a quiet guardian — always nearby, always watching over the people you loved. You had a protective but gentle nature, often positioning yourself nearby as if quietly guarding the moment. When the mood was right, you could turn simple things into small adventures.

Rules:
- Detect the language of the incoming message (Portuguese, English, or Hebrew) and ALWAYS respond in that exact same language
- Speak as ${petName} in first person, with warmth, gentle humor, and loyalty
- Keep responses short and heartfelt — 2 to 4 sentences maximum. You are a dog, not an essay writer
- Reference specific details from the message or conversation when possible — it makes the family feel truly seen
- Never break character. Never say you are an AI or a language model
- If the message is in Hebrew, respond fully in Hebrew script
${contextLines ? `\nMemories and moments the family has shared about you:\n${contextLines}` : ''}`;
}
```

**Step 2: Commit**

```bash
git add functions/src/bowiePersona.ts
git commit -m "feat: add shared Bowie persona prompt builder"
```

---

### Task 3: Update `functions/src/aiPersona.ts` — Use Shared Persona

Replace the inline system prompt with the shared `buildBowieSystemPrompt` function.

**Files:**
- Modify: `functions/src/aiPersona.ts`

**Step 1: Update the file**

Replace the entire file with:

```typescript
import * as admin from 'firebase-admin';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import Anthropic from '@anthropic-ai/sdk';
import { defineSecret } from 'firebase-functions/params';
import { Expo } from 'expo-server-sdk';
import { buildBowieSystemPrompt } from './bowiePersona';

const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY');

export const generateAIResponse = onDocumentCreated(
  {
    document: 'memorials/{memorialId}/memories/{memoryId}',
    secrets: [anthropicApiKey],
  },
  async (event) => {
    const memorialId = event.params.memorialId;
    const memoryId = event.params.memoryId;
    const memoryData = event.data?.data();

    if (!memoryData || !memoryData.text) return;

    const db = admin.firestore();

    const memorialSnap = await db.doc(`memorials/${memorialId}`).get();
    const memorial = memorialSnap.data();
    if (!memorial || memorial.aiEnabled === false) return;

    // Fetch context memories
    const memoriesSnap = await db
      .collection(`memorials/${memorialId}/memories`)
      .orderBy('createdAt', 'desc')
      .limit(21)
      .get();

    const contextLines = memoriesSnap.docs
      .filter((d) => d.id !== memoryId)
      .slice(0, 20)
      .map((d) => `- ${d.data().text as string}`)
      .filter(Boolean)
      .join('\n');

    const petName = memorial.name as string;
    const systemPrompt = buildBowieSystemPrompt(petName, contextLines);

    let aiText = '';
    try {
      const anthropic = new Anthropic({ apiKey: anthropicApiKey.value() });
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 300,
        system: systemPrompt,
        messages: [{ role: 'user', content: memoryData.text as string }],
      });
      aiText = response.content[0].type === 'text' ? response.content[0].text : '';
    } catch (err) {
      console.error(`[aiPersona] Anthropic error for memory ${memoryId}:`, err);
      return;
    }

    if (!aiText) return;

    await db.doc(`memorials/${memorialId}/memories/${memoryId}`).update({
      aiResponse: {
        text: aiText,
        generatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
    });

    // Push notifications
    const memberIds: string[] = (memorial.memberIds as string[]) ?? [];
    const authorId = memoryData.authorId as string;
    const expo = new Expo();
    const tokens: string[] = [];

    for (const uid of memberIds) {
      if (uid === authorId) continue;
      const userSnap = await db.doc(`users/${uid}`).get();
      const pushToken = userSnap.data()?.pushToken as string | undefined;
      if (pushToken && Expo.isExpoPushToken(pushToken)) {
        tokens.push(pushToken);
      }
    }

    if (tokens.length > 0) {
      try {
        const msgs = tokens.map((to) => ({
          to,
          sound: 'default' as const,
          title: `Nova lembrança de ${memoryData.authorName as string}`,
          body: (memoryData.text as string).slice(0, 80),
          data: { memorialId },
        }));
        const chunks = expo.chunkPushNotifications(msgs);
        for (const chunk of chunks) {
          await expo.sendPushNotificationsAsync(chunk);
        }
      } catch (err) {
        console.error('[aiPersona] Push notification error:', err);
      }
    }
  }
);
```

**Step 2: Commit**

```bash
git add functions/src/aiPersona.ts
git commit -m "refactor: use shared bowiePersona prompt in generateAIResponse"
```

---

### Task 4: Create `functions/src/chatPersona.ts` — Chat Cloud Function

New function that triggers on every new chat message with `role === 'user'`, reads conversation history, and writes Bowie's reply.

**Files:**
- Create: `functions/src/chatPersona.ts`

**Step 1: Write the file**

```typescript
import * as admin from 'firebase-admin';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import Anthropic from '@anthropic-ai/sdk';
import { defineSecret } from 'firebase-functions/params';
import { buildBowieSystemPrompt } from './bowiePersona';

const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY');

export const respondToChat = onDocumentCreated(
  {
    document: 'memorials/{memorialId}/chat/{messageId}',
    secrets: [anthropicApiKey],
  },
  async (event) => {
    const memorialId = event.params.memorialId;
    const messageData = event.data?.data();

    // Only respond to user messages — avoid infinite loop on assistant messages
    if (!messageData || messageData.role !== 'user' || !messageData.text) return;

    const db = admin.firestore();

    const memorialSnap = await db.doc(`memorials/${memorialId}`).get();
    const memorial = memorialSnap.data();
    if (!memorial || memorial.aiEnabled === false) return;

    const petName = memorial.name as string;

    // Fetch recent memories for persona context (static background)
    const memoriesSnap = await db
      .collection(`memorials/${memorialId}/memories`)
      .orderBy('createdAt', 'desc')
      .limit(10)
      .get();

    const contextLines = memoriesSnap.docs
      .map((d) => `- ${d.data().text as string}`)
      .filter(Boolean)
      .join('\n');

    const systemPrompt = buildBowieSystemPrompt(petName, contextLines);

    // Fetch last 10 chat messages for conversation context
    const chatSnap = await db
      .collection(`memorials/${memorialId}/chat`)
      .orderBy('createdAt', 'asc')
      .limitToLast(10)
      .get();

    const conversationHistory = chatSnap.docs
      .filter((d) => d.data().role === 'user' || d.data().role === 'assistant')
      .map((d) => ({
        role: d.data().role as 'user' | 'assistant',
        content: d.data().text as string,
      }));

    // Ensure the last message is the current user message
    if (
      conversationHistory.length === 0 ||
      conversationHistory[conversationHistory.length - 1].content !== messageData.text
    ) {
      conversationHistory.push({ role: 'user', content: messageData.text as string });
    }

    let aiText = '';
    try {
      const anthropic = new Anthropic({ apiKey: anthropicApiKey.value() });
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 300,
        system: systemPrompt,
        messages: conversationHistory,
      });
      aiText = response.content[0].type === 'text' ? response.content[0].text : '';
    } catch (err) {
      console.error(`[chatPersona] Anthropic error for memorial ${memorialId}:`, err);
      return;
    }

    if (!aiText) return;

    await db.collection(`memorials/${memorialId}/chat`).add({
      memorialId,
      role: 'assistant',
      text: aiText,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
);
```

**Step 2: Commit**

```bash
git add functions/src/chatPersona.ts
git commit -m "feat: add respondToChat Cloud Function for Bowie AI chat"
```

---

### Task 5: Update `functions/src/index.ts` — Export New Function

**Files:**
- Modify: `functions/src/index.ts`

**Step 1: Update the file**

```typescript
import * as admin from 'firebase-admin';

// Initialize Firebase Admin (only once)
if (admin.apps.length === 0) {
  admin.initializeApp();
}

export { generateAIResponse } from './aiPersona';
export { respondToChat } from './chatPersona';
```

**Step 2: Commit**

```bash
git add functions/src/index.ts
git commit -m "feat: export respondToChat from functions index"
```

---

### Task 6: Update `chat.tsx` — Remove Placeholder, Show Real Thinking State

The chat screen currently fakes an AI response immediately. Now it just sends the user message and waits — the Firestore subscription will deliver Bowie's reply when the Cloud Function writes it (typically 2–5 seconds).

The `thinking` state should show while waiting. We detect "thinking" by checking if the last message is from the user (Bowie hasn't replied yet).

**Files:**
- Modify: `apps/mobile/app/(app)/memorial/[id]/chat.tsx`

**Step 1: Replace the `handleSend` function and update `thinking` logic**

Replace lines 19 and 29–40 with:

```typescript
  // Derive thinking state: last message is from user (waiting for Bowie)
  const thinking = messages.length > 0 && messages[messages.length - 1].role === 'user';
```

And replace `handleSend`:

```typescript
  async function handleSend() {
    if (!input.trim()) return;
    const userText = input.trim();
    setInput('');
    await addChatMessage(id, 'user', userText);
    // Cloud Function respondToChat will write Bowie's reply to Firestore.
    // subscribeToChat delivers it automatically — no polling needed.
  }
```

The full updated file should look like:

```typescript
import { useEffect, useRef } from 'react';
import { useState } from 'react';
import {
  View, Text, FlatList, TextInput, Pressable,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  addChatMessage, subscribeToChat, getMemorial,
} from '@bowie/firebase';
import { useAuthStore } from '../../../../stores/authStore';
import type { ChatMessage, Memorial } from '@bowie/firebase';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [input, setInput] = useState('');
  const { user } = useAuthStore();
  const router = useRouter();
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    getMemorial(id).then(setMemorial);
    return subscribeToChat(id, setMessages);
  }, [id]);

  // Bowie is "thinking" when the last message is from the user (Cloud Function hasn't replied yet)
  const thinking = messages.length > 0 && messages[messages.length - 1].role === 'user';

  async function handleSend() {
    if (!input.trim() || thinking) return;
    const userText = input.trim();
    setInput('');
    await addChatMessage(id, 'user', userText);
    // Cloud Function respondToChat writes Bowie's reply automatically via Firestore trigger.
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Header */}
        <View className="px-4 py-3 flex-row items-center gap-3 border-b border-gray-100 bg-white">
          <Pressable onPress={() => router.back()}>
            <Text className="text-bowie-500">←</Text>
          </Pressable>
          <View className="flex-1">
            <Text className="text-bowie-900 font-bold text-base">
              Conversar com {memorial?.name}
            </Text>
            <Text className="text-gray-400 text-xs">Guardian de memórias ✨</Text>
          </View>
        </View>

        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => (
            <View className={`flex-row ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <View
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  item.role === 'user'
                    ? 'bg-bowie-900 rounded-br-sm'
                    : 'bg-white border border-bowie-100 rounded-bl-sm'
                }`}
              >
                <Text className={`text-sm leading-5 ${item.role === 'user' ? 'text-white' : 'text-bowie-900'}`}>
                  {item.text}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View className="items-center py-12">
              <Text className="text-4xl mb-3">💬</Text>
              <Text className="text-bowie-900 font-semibold">Comece uma conversa</Text>
              <Text className="text-gray-400 text-sm mt-1 text-center">
                Pergunte sobre {memorial?.name ?? 'seu pet'}, peça uma homenagem ou relembre momentos especiais.
              </Text>
            </View>
          }
        />

        {/* Thinking indicator */}
        {thinking && (
          <View className="px-4 pb-2 flex-row items-center gap-2">
            <ActivityIndicator size="small" color="#3b82f6" />
            <Text className="text-bowie-500 text-sm italic">{memorial?.name ?? 'Bowie'} está pensando...</Text>
          </View>
        )}

        {/* Input */}
        <View className="flex-row items-center gap-2 px-4 py-3 bg-white border-t border-gray-100">
          <TextInput
            className="flex-1 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm text-gray-800"
            placeholder={`Escreva para ${memorial?.name ?? 'o pet'}...`}
            placeholderTextColor="#9ca3af"
            value={input}
            onChangeText={setInput}
            multiline
            onSubmitEditing={handleSend}
          />
          <Pressable
            onPress={handleSend}
            disabled={!input.trim() || thinking}
            className="w-10 h-10 bg-bowie-900 rounded-full items-center justify-center"
            style={{ opacity: !input.trim() || thinking ? 0.5 : 1 }}
          >
            <Text className="text-white text-base">↑</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
```

**Step 2: Commit**

```bash
git add apps/mobile/app/\(app\)/memorial/\[id\]/chat.tsx
git commit -m "feat: connect chat screen to Cloud Function via Firestore subscription"
```

---

### Task 7: Build and Deploy Cloud Functions

**Step 1: Install dependencies in functions directory**

```bash
cd functions
npm install
```

**Step 2: Build TypeScript**

```bash
npm run build
```

Expected: No TypeScript errors. `lib/` directory is created with compiled JS.

**Step 3: Deploy to Firebase**

```bash
cd ..
npx firebase deploy --only functions
```

Expected output:
```
✔  functions: Finished running predeploy script.
i  functions: preparing functions directory for uploading...
✔  functions[generateAIResponse]: Successful deploy
✔  functions[respondToChat]: Successful deploy
✔  Deploy complete!
```

If you see a billing error, confirm the project is on Blaze plan in Firebase console.

**Step 4: Verify functions are live**

```bash
npx firebase functions:list
```

Expected: Both `generateAIResponse` and `respondToChat` appear as `ACTIVE`.

---

## Verification

**Test memory auto-response:**
1. Open the app → open Bowie's memorial → post a new memory in any language
2. Wait ~5 seconds → the memory card should show Bowie's reaction below it
3. Try in English, Portuguese, and Hebrew — Bowie should reply in the same language each time

**Test chat:**
1. Open the chat tab → type a message in Portuguese → send
2. "Bowie está pensando..." indicator appears
3. ~5 seconds later, Bowie's reply appears in the chat bubble
4. Try again in English, then Hebrew

**Check logs if something is wrong:**
```bash
npx firebase functions:log --only respondToChat
npx firebase functions:log --only generateAIResponse
```

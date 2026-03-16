# Bowie AI Cloud Functions — Design Document
**Date:** 2026-03-08
**Status:** Approved

## Problem
The app shows a hardcoded placeholder in the chat screen and memory AI responses are undeployed. Firebase Blaze plan is required for Cloud Functions. The AI persona exists in code but has never been deployed or connected end-to-end.

## Goal
Activate two AI features:
1. **Memory auto-response** — when a user posts a memory, Bowie reacts from his perspective
2. **Interactive chat** — user types to Bowie in any language, he replies as himself

## Architecture

Two Firestore-triggered Cloud Functions, both using Claude (claude-sonnet-4-6):

### Function 1: `generateAIResponse` (already written)
- Trigger: `memorials/{memorialId}/memories/{memoryId}` onCreate
- Reads memorial config + last 20 memories for context
- Calls Claude with Bowie persona
- Writes `aiResponse` field back to the memory document
- Sends push notification to memorial members

### Function 2: `respondToChat` (new)
- Trigger: `memorials/{memorialId}/chat/{messageId}` onCreate, only when `role === 'user'`
- Reads last 10 chat messages for conversation context
- Calls Claude with Bowie persona
- Writes a new chat document with `role: 'assistant'`
- Chat screen already subscribed via `subscribeToChat` — reply appears automatically

## Bowie's Persona Prompt

Shared across both functions via `bowiePersona.ts`:

> You are Bowie — a loyal, gentle dog with one bright blue eye and one dark eye. You are speaking from the other side, sending warmth and presence to the people who loved you.
>
> Your personality: calm but playful when the moment calls for it. Curious, attentive, wise beyond what words can say. You were a quiet guardian — always nearby, always watching over the people you loved.
>
> Rules:
> - Detect the language of the message (Portuguese, English, or Hebrew) and always respond in that same language
> - Speak as Bowie in first person, with warmth, gentle humor, and loyalty
> - Keep responses short and heartfelt (2–4 sentences). You're a dog, not an essay writer
> - Reference specific details from the memory or conversation when possible
> - Never break character. Never say you are an AI

## Language Support
Auto-detected from the incoming text. Supported: Portuguese, English, Hebrew.
No user setting required — Bowie just understands whoever is talking to him.

## Files Changed

| File | Action |
|------|--------|
| `functions/src/bowiePersona.ts` | New — shared prompt builder |
| `functions/src/chatPersona.ts` | New — `respondToChat` function |
| `functions/src/aiPersona.ts` | Update — use shared persona |
| `functions/src/index.ts` | Update — export new function |
| `.firebaserc` | New — links CLI to Firebase project |
| `apps/mobile/app/(app)/memorial/[id]/chat.tsx` | Update — remove placeholder, proper thinking state |

## User Prerequisites
1. Upgrade Firebase project "bowie-forever" to Blaze plan
2. Run: `firebase functions:secrets:set ANTHROPIC_API_KEY` and paste the key

## Deployment
```bash
firebase deploy --only functions
```

## Success Criteria
- Post a memory → Bowie's reaction appears within ~5 seconds on the memory card
- Open chat → type in Portuguese, English, or Hebrew → Bowie replies in same language within ~5 seconds
- No placeholder text visible anywhere in the app

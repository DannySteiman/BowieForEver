# Sprint 004 — AI Persona Enhancement

**Date:** TBD
**Status:** Complete
**Agent:** AI

---

## Goal

Deepen the emotional resonance of the pet persona. The AI should feel like it has a real personality that the family recognizes — not a generic warm bot. This sprint improves the system prompt structure, adds an "idle presence message" that appears on the Presence screen when the user first arrives (a welcome from the pet), and makes chat responses richer.

---

## Tasks

### Task 4.1 — Enrich `bowiePersona.ts` system prompt

**File:** `functions/src/bowiePersona.ts`

Current prompt structure:
- Speaks as pet in first person
- 2–4 sentences max
- Auto-detect language
- Never break character

Enhancements:
- Add personality traits derived from memories (if memorial has >3 memories, extract recurring themes: playful, calm, adventurous, cuddly)
- Add temporal grounding: "You know that time passes, but your love doesn't"
- Add sensory memory references: prompt the model to occasionally mention a smell, texture, or sound from the memories
- Strengthen "never say you are an AI" instruction with examples of what NOT to say

### Task 4.2 — "Idle presence message" Cloud Function endpoint

**File:** `functions/src/index.ts` + `functions/src/idlePresence.ts` (new)

Create a new callable Cloud Function `getIdlePresenceMessage`:
- Accepts `{ memorialId: string }`
- Fetches the memorial and last 5 memories
- Calls Claude with a special idle prompt: "Generate a single short sentence that [pet name] might say when they sense their family is thinking of them. Warm, present, like a quiet breath."
- Returns `{ text: string }`
- Max 80 tokens

### Task 4.3 — Show idle message on Presence screen arrival

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

On mount (after memorial loads):
- Call the `getIdlePresenceMessage` callable function
- Display result as a soft speech bubble above the pet photo
- Fade in after 1.5 seconds (not immediately)
- Auto-dismiss after 6 seconds

This creates the feeling that the pet "notices" you arrived.

---

## Files to Modify

- `functions/src/bowiePersona.ts`
- `functions/src/idlePresence.ts` (new)
- `functions/src/index.ts`
- `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

---

## Verification

- [ ] System prompt includes personality depth instructions
- [ ] Idle message appears ~1.5s after presence screen loads
- [ ] Message is short (1 sentence), warm, in correct language
- [ ] Message auto-dismisses
- [ ] Chat responses feel notably richer in character
- [ ] Function deploys without errors

---

## Next Sprint

Sprint 005 — Quick Memory Post

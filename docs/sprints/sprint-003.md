# Sprint 003 — Inline Chat on Presence

**Date:** TBD
**Status:** Complete
**Agent:** Engineering + AI

---

## Goal

Allow the user to speak to their pet without leaving the Presence screen. A minimal floating text input appears at the top of the bottom dock. The user types a message, sends it, and sees the pet's reply inline — a floating thought bubble above the pet photo.

For longer conversations, the full Chat screen remains accessible via the "Conversar" action button.

---

## Design Spec

```
[Pet Photo — animated]
[Pet Name]
[— Living Memorial —]

[ AI reply bubble — fades in above photo when response arrives ]

[  Type a message...                           → ]   ← floating input
[  Conversar  |  Lembranças  |  Galeria  |  ···  ]   ← existing action row
[  🌌  🌿  🌳  🕊️  ]                                ← env switcher
```

The input is a single-line text field with a send arrow. After sending:
1. User message disappears from input
2. Pet reply fades in as a speech bubble above the photo (auto-dismisses after 8 seconds or on next tap)
3. Message is written to Firestore `chat` subcollection (same as full chat screen — Cloud Function handles reply)

---

## Tasks

### Task 3.1 — Add inline message input to presence screen
Add a `TextInput` + send button above the action row.

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

Add state:
- `quickMessage: string` — input value
- `bubbleText: string | null` — AI reply to show as bubble
- `bubbleSending: boolean` — shows loading indicator

On send:
- Call `addChatMessage(id, 'user', quickMessage)` from `@bowie/firebase`
- Clear input
- Set `bubbleSending = true`

### Task 3.2 — Subscribe to latest chat message for bubble
In `useEffect`, subscribe to `subscribeToChat` limited to the last 2 messages.
When the last message has `role === 'assistant'`, show it as `bubbleText`.

Auto-dismiss bubble after 8 seconds using `setTimeout`.

### Task 3.3 — Speech bubble UI component
Render a translucent speech bubble above the pet photo when `bubbleText` is set.
- White/translucent background, rounded corners, small pointer at bottom
- Fade in with `react-native-reanimated` `withTiming`
- Tap to dismiss early

---

## Files to Modify

- `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

---

## Verification

- [ ] Input visible at bottom of presence screen
- [ ] Sending a message calls `addChatMessage`
- [ ] Bubble appears when Cloud Function replies
- [ ] Bubble auto-dismisses after 8 seconds
- [ ] Loading indicator shown while waiting
- [ ] Full chat screen still accessible via "Conversar" button
- [ ] No duplicate messages written

---

## Next Sprint

Sprint 004 — AI Persona Enhancement

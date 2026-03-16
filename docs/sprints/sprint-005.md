# Sprint 005 — Quick Memory Post from Presence

**Date:** TBD
**Status:** Complete
**Agent:** Engineering + UX

---

## Goal

Let the user post a memory without leaving the Presence screen. A "+" button appears subtly on the presence screen. Tapping it slides up a minimal bottom sheet with a text input and optional photo attach. On submit, the memory is posted to Firestore (same as the full feed), the sheet closes, and the pet "responds" via the bubble (Sprint 003 bubble system).

---

## Design Spec

```
[ + ]  ← small floating button, top right, beside back button

Tapping opens:

┌─────────────────────────────────┐
│ ╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌      │ ← handle
│ Compartilhar uma lembrança      │ ← title
│                                 │
│ [ TextInput — multiline ]       │
│                                 │
│ [📷 Foto]    [Publicar →]       │
└─────────────────────────────────┘
```

---

## Tasks

### Task 5.1 — Add "+" quick post button to presence screen

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

Add a small "+" circle button in the top-right area (beside the back button position).
Add state `showQuickPost: boolean`.

### Task 5.2 — Quick post bottom sheet

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

Add a bottom sheet (same pattern as "Mais" sheet from Sprint 001) containing:
- Title: "Compartilhar uma lembrança"
- `TextInput` multiline for memory text
- Optional photo picker button (uses `expo-image-picker`)
- "Publicar" send button

On submit:
- Call `addMemory(...)` from `@bowie/firebase`
- Close sheet
- Clear input

### Task 5.3 — Post confirmation feedback

After successful post:
- Close the sheet with a subtle success state
- If Sprint 003 bubble system is implemented, the pet's AI response will naturally appear as a bubble when the Cloud Function replies

---

## Files to Modify

- `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

---

## Verification

- [ ] "+" button visible on presence screen (non-intrusive)
- [ ] Sheet slides up on tap
- [ ] Text can be entered
- [ ] Photo can be optionally attached
- [ ] Publicar calls `addMemory` with correct parameters
- [ ] Sheet closes after posting
- [ ] Memory appears in feed when navigating to Lembranças

---

## Next Sprint

Sprint 006 — Micro-interactions & Touch Animations

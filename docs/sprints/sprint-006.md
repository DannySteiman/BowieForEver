# Sprint 006 — Micro-interactions & Touch Animations

**Date:** TBD
**Status:** Complete
**Agent:** Animation

---

## Goal

Make the pet feel alive through touch. Tapping the pet photo triggers a recognizable animation (tail wag, head tilt). Long-pressing triggers a special "resting" state. The environment switcher transitions smoothly with a crossfade gradient. These small interactions deepen the feeling of presence.

---

## Tasks

### Task 6.1 — Tap-to-animate pet photo

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`
**File:** `apps/mobile/app/(app)/memorial/[id]/usePetAnimation.ts`

Wrap the pet's `Animated.View` in a `Pressable`.

On `onPress`:
- Trigger `tailWag()` from `usePetAnimation`
- Return to `breathe()` after 2 seconds

On `onLongPress`:
- Trigger `lying()` animation
- Return to `breathe()` after 3 seconds

### Task 6.2 — Environment switcher crossfade

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

When switching environments, instead of an instant gradient change:
- Use a `useState` for `prevEnv` and `currentEnv`
- Fade in the new gradient on top of the old one using an `Animated.View` opacity transition (0 → 1 over 600ms)
- This creates a cinematic environment transition

### Task 6.3 — Action button press feedback

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

The action buttons (Conversar, Lembranças, Galeria, Mais) already use `({ pressed })` for background changes. Enhance with:
- A subtle `scale` press animation: `transform: [{ scale: pressed ? 0.95 : 1 }]`

### Task 6.4 — Haptic feedback (native only)

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

On pet photo tap: trigger `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)` (guarded behind `Platform.OS !== 'web'`).

On action button tap: trigger `Haptics.selectionAsync()`.

Import from `expo-haptics`.

---

## Files to Modify

- `apps/mobile/app/(app)/memorial/[id]/presence.tsx`
- `apps/mobile/app/(app)/memorial/[id]/usePetAnimation.ts`

---

## Verification

- [ ] Tapping pet photo triggers tail wag
- [ ] Long-pressing pet photo triggers lying animation
- [ ] Animations return to idle breathing after timeout
- [ ] Environment switch has visible crossfade (not instant jump)
- [ ] Action buttons have subtle scale-down press feedback
- [ ] Haptics fire on native (iOS/Android) — not on web
- [ ] No visual regressions on web

---

## Sprint Series Complete

After Sprint 006, the Presence-First evolution is complete:
- Presence is the hub (001)
- Presence feels cinematic (002)
- Users can talk to pet from presence (003)
- Pet feels alive and aware (004)
- Users can post from presence (005)
- Touch makes the pet respond (006)

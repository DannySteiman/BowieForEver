# Sprint 002 — Cinematic Depth

**Date:** TBD
**Status:** Complete
**Agent:** Animation + UX

---

## Goal

Make the presence screen feel truly cinematic. The pet photo should feel like it's glowing softly — alive. The name should feel monumental. Subtle atmospheric particles (stars for night, floating dust for field/park, soft light rays for white) reinforce the emotional environment.

---

## Tasks

### Task 2.1 — Glow ring around pet photo
Add a soft pulsing ring behind the pet's circular photo using `react-native-reanimated`. The ring color matches `activeEnv.accentColor`.

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

Steps:
- Add a `glowScale` shared value that pulses from 1.0 to 1.12 on a 4s repeat
- Render an `Animated.View` behind the photo circle styled as a larger circle with semi-transparent accentColor background
- Layer it under the photo using `position: 'absolute'`

### Task 2.2 — Larger, more dramatic name typography
- Increase pet name font size to 56 (was 48)
- Add a subtle `textShadowColor`/`textShadowRadius` for a soft glow effect on dark environments
- Apply `letterSpacing: 2` for a memorial feel

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

### Task 2.3 — Atmospheric particle overlay (web-safe)
Add `usePetAnimation` extension or a new `useAtmosphere` hook that renders 8–12 small animated dots/particles matching the environment:
- `night`: tiny white stars drifting slowly upward
- `field`/`park`: small green/white orbs floating gently
- `white`: soft light rays fading in/out

Use `react-native-reanimated` `withRepeat` + random initial positions.

**File:** `apps/mobile/app/(app)/memorial/[id]/useAtmosphere.ts` (new)
**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx` (import + render)

---

## Files to Modify

- `apps/mobile/app/(app)/memorial/[id]/presence.tsx`
- `apps/mobile/app/(app)/memorial/[id]/useAtmosphere.ts` (new)

---

## Verification

- [ ] Soft glow ring pulses behind pet photo
- [ ] Ring color matches active environment accent
- [ ] Pet name has gentle glow effect
- [ ] Particles visible and appropriate per environment
- [ ] No performance regression (animations run at 60fps)
- [ ] White environment particles are subtle (not distracting)

---

## Next Sprint

Sprint 003 — Inline Chat on Presence

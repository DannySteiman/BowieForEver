# Sprint 001 — Presence as Hub

**Date:** 2026-03-10
**Status:** Complete
**Agent:** Engineering + UX

---

## Goal

Transform the Presence Screen from a visual splash/gateway into the emotional hub of the application. All primary actions are accessible directly from presence. The single "Entrar" button is replaced with a 4-action panel. Secondary features live in a minimal dark bottom-sheet ("Mais").

---

## Context

### Current state
- `presence.tsx` shows pet photo + name + single "Entrar" button → navigates to `/(app)/memorial/${id}`
- The feed (`[id].tsx`) is the current functional hub with tabs

### Target state
- Presence screen exposes: **Conversar** (chat), **Lembranças** (feed), **Galeria** (gallery), **Mais** (drawer)
- "Mais" drawer exposes: Linha do Tempo, Álbuns, Mapa, Membros, Configurações, Livro de Memórias
- Environment switcher remains at the bottom
- Back button remains top-left

---

## Tasks

### Task 1.1 — Modify `presence.tsx`
- Replace "Entrar" Pressable with a 4-button action row
- Add `showMore` state for the bottom drawer
- Add "Mais" bottom sheet overlay with secondary navigation
- No changes to animation, environment switcher, or data fetching

**File:** `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

---

## Files Modified

- `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

---

## Verification

- [x] Pet photo and animations unchanged
- [x] 4 action buttons visible on presence screen (Conversar, Lembranças, Galeria, Mais)
- [x] Conversar → navigates to chat
- [x] Lembranças → navigates to feed
- [x] Galeria → navigates to gallery
- [x] Mais → opens bottom sheet
- [x] All 6 secondary items in "Mais" drawer (Timeline, Álbuns, Mapa, Membros, Configurações, Livro de Memórias)
- [x] Mais overlay dismisses on backdrop tap
- [x] Environment switcher still works
- [x] No TypeScript errors in presence.tsx

---

## Agent Contributions

- **Architect:** Sprint scope + UX spec
- **Engineering:** `presence.tsx` implementation
- **UX:** Action row layout, bottom sheet design

---

## Next Sprint

Sprint 002 — Cinematic Depth
Add particle/atmosphere overlay, glow ring around pet photo, larger name typography

# Sprint 007 — Pet Animation Creation System

**Date:** 2026-03-10
**Status:** Complete (Layer 1) / Stubbed (Layer 2)
**Agent:** Engineering + Architecture

---

## Goal

Replace single-photo memorial creation with a multi-step flow that collects
≥4 pet photos, stores them as source assets in Firebase Storage, tracks a
generation pipeline status on the Firestore document, and exposes clean stub
interfaces for future AI segmentation and animation generation.

---

## Files Changed

### New files
- `apps/mobile/components/create-memorial/PetBasicsStep.tsx`
- `apps/mobile/components/create-memorial/PetPhotoStep.tsx`
- `apps/mobile/components/create-memorial/ProcessingStep.tsx`
- `packages/firebase/src/petAsset.ts`
- `functions/src/petAssetPipeline.ts`
- `docs/sprints/sprint-007.md`

### Modified files
- `packages/firebase/src/types.ts` — added `PetAssetStatus`, `PetAsset`, `PetAnalysis`; extended `Memorial`
- `packages/firebase/src/memorials.ts` — `createMemorial` initializes `petAsset`; `updateMemorial` supports `petAsset`
- `packages/firebase/src/index.ts` — exports `petAsset.ts`
- `apps/mobile/app/(app)/create-memorial.tsx` — full refactor to 3-step flow
- `apps/mobile/app/(app)/memorial/[id]/presence.tsx` — `petImageUrl` priority chain added
- `functions/src/index.ts` — exports `processPetAsset` stub

---

## Schema Changes

### Memorial document — new optional fields
```
petAsset: {
  status: 'not_started' | 'uploading' | 'processing' | 'ready' | 'failed'
  sourcePhotoUrls: string[]          // uploaded source photos
  cutoutUrl?: string                 // background-removed PNG
  previewUrl?: string                // smaller preview version
  animationAssetUrl?: string         // Lottie/sprite sheet for presence screen
  generatedAt?: Timestamp
  failureReason?: string
  version?: number
}

petAnalysis?: {
  dominantColors?: string[]
  earType?: string
  furPattern?: string
  bodyType?: string
  faceShape?: string
  confidence?: number
}
```

### Firebase Storage paths
- Source photos: `memorials/{id}/pet-source/0.jpg … N.jpg`
- Generated cutout (future): `memorials/{id}/pet-assets/cutout.png`
- Generated preview (future): `memorials/{id}/pet-assets/preview.png`
- Generated animation (future): `memorials/{id}/pet-assets/animation.json`

---

## What Is Implemented (Layer 1) ✅

- 3-step memorial creation UI: Basics → Photos → Processing
- Minimum 4 photos enforced with live validation indicator
- Multi-select photo picker (`allowsMultipleSelection: true`)
- Photo grid with per-photo remove and index badge
- Usage guidelines panel (front face, side, body, lighting tips)
- Upload progress tracking (0–100%)
- `petAsset.status` state machine: `not_started → uploading → processing`
- All source photos uploaded to Firebase Storage under `pet-source/`
- First photo used as `heroImageUrl` (backwards compat with existing screens)
- `petAsset` initialized on memorial creation with `status: 'not_started'`
- Presence screen reads `petImageUrl` with priority chain:
  `animationAssetUrl → cutoutUrl → previewUrl → heroImageUrl`
- Auto-navigate to presence screen 2.5s after upload completes
- "Ir para o memorial" skip button during processing/failed states
- Cloud Function stub (`processPetAsset`) wired and deployed-ready

---

## What Remains Stubbed (Layer 2) 🔧

- `analyzePetPhotos()` — needs vision model integration
- `generatePetCutout()` — needs background removal service
- `generatePetPreview()` — resize + shadow pass
- `createAnimationReadyAsset()` — sprite sheet / Lottie generation
- `processPetAsset` Cloud Function body — currently logs TODOs only
- `status: 'ready'` UI state — no generated assets yet, won't trigger

---

## AI Generation Pipeline Contract

### Status flow
```
memorial created          → petAsset.status = 'not_started'
uploadPetSourcePhotos()   → petAsset.status = 'processing'
processPetAsset() runs    → (AI pipeline — see petAssetPipeline.ts)
markPetAssetReady()       → petAsset.status = 'ready' + URLs written
markPetAssetFailed()      → petAsset.status = 'failed' + reason written
```

### Client-side auto-update
The presence screen already reads `petAsset.cutoutUrl` etc. via `getMemorial`.
When the server writes the URLs, the next time the presence screen is visited
(or if a real-time listener is added), it will automatically use the generated
asset — no additional client changes needed.

### Server-side TODO (petAssetPipeline.ts)
```typescript
// When implementing, fill in these steps:
const bestPhoto = await selectBestPhoto(sourcePhotoUrls);
const cutoutUrl = await removePetBackground(memorialId, bestPhoto);
const analysis  = await analyzePetFeatures(sourcePhotoUrls);
const previewUrl = await generatePreview(memorialId, cutoutUrl);
// Optional:
const animationAssetUrl = await generateAnimationAsset(memorialId, cutoutUrl, analysis);

await admin.firestore().doc(`memorials/${memorialId}`).update({
  'petAsset.status': 'ready',
  'petAsset.cutoutUrl': cutoutUrl,
  'petAsset.previewUrl': previewUrl,
  'petAsset.animationAssetUrl': animationAssetUrl,
  'petAsset.generatedAt': admin.firestore.FieldValue.serverTimestamp(),
  petAnalysis: analysis,
});
```

---

## Next Sprint Recommendation

### Sprint 008 — Background Removal Integration

Implement the `processPetAsset` Cloud Function using the Remove.bg API:

1. Register at remove.bg, store API key as Firebase secret `REMOVEBG_API_KEY`
2. In `petAssetPipeline.ts`: select best source photo, POST to Remove.bg API
3. Download result, upload to `memorials/{id}/pet-assets/cutout.png`
4. Update `petAsset.status = 'ready'` and `petAsset.cutoutUrl`
5. Presence screen automatically shows the cutout instead of hero image

Estimated: 1 sprint (4–6 hours)

---

## Verification Checklist

- [ ] Step 1 "Próximo" disabled when pet name is empty
- [ ] Step 2 shows photo grid, guidelines, validation bar
- [ ] Cannot submit with fewer than 4 photos (button disabled + opacity 40%)
- [ ] After selecting 4+ photos, "Criar memorial" becomes active
- [ ] Submit enters Step 3 processing screen
- [ ] Firebase Storage: `memorials/{id}/pet-source/0.jpg` through `N.jpg` created
- [ ] Firestore: `petAsset.status === 'processing'` after upload
- [ ] Firestore: `petAsset.sourcePhotoUrls` has N entries
- [ ] Firestore: `heroImageUrl` set (first photo)
- [ ] App navigates to presence screen after ~2.5s
- [ ] "Ir para o memorial" button appears and works
- [ ] Presence screen shows hero image (petAsset fallback working)
- [ ] No TypeScript errors in any modified file

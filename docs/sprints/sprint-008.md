# Sprint 008 — Background Removal Integration

**Date:** 2026-03-10
**Status:** Complete (pending REMOVEBG_API_KEY secret + deploy)
**Agent:** Engineering

---

## Goal

Implement the `processPetAsset` Cloud Function to call the Remove.bg API,
producing a background-removed PNG cutout for each memorial's pet photos.
The cutout URL is written to `petAsset.cutoutUrl` and `petAsset.status = 'ready'`,
and the presence screen automatically uses it via the existing priority chain
(`animationAssetUrl → cutoutUrl → previewUrl → heroImageUrl`).

---

## Files Changed

### Modified files
- `functions/src/petAssetPipeline.ts` — full pipeline implementation (replaces Sprint 007 stub)

---

## What Is Implemented ✅

- `defineSecret('REMOVEBG_API_KEY')` — wired into the function options so the key is accessible at runtime
- `selectBestPhoto()` — picks `sourcePhotoUrls[0]` (creation UI instructs user to put best photo first)
- `callRemoveBg()` — POSTs source photo URL to Remove.bg REST API, returns PNG buffer
- `uploadCutoutToStorage()` — saves PNG to `memorials/{id}/pet-assets/cutout.png` with a permanent Firebase download token
- `processPetAsset` pipeline — try/catch wrapper: success writes `status: 'ready'` + `cutoutUrl` + `generatedAt`; failure writes `status: 'failed'` + `failureReason`
- No client changes required — presence screen priority chain was already set up in Sprint 007

---

## Deploy Prerequisite

Before deploying, the `REMOVEBG_API_KEY` secret must be set:

```bash
# Register at https://www.remove.bg/api to get a free API key (50 credits/month)
firebase secrets:set REMOVEBG_API_KEY
# paste key when prompted

# Then deploy
firebase deploy --only functions
```

---

## What Remains for Future Sprints 🔧

- `analyzePetFeatures()` — vision model analysis (dominantColors, earType, furPattern…)
- `generatePreview()` — resize cutout to ~400px + drop shadow, write `previewUrl`
- `generateAnimationAsset()` — Lottie / sprite sheet for animated presence, write `animationAssetUrl`
- Best photo scoring — currently just uses `sourcePhotoUrls[0]`; future: score with vision model

---

## Status Flow After Sprint 008

```
memorial created          → petAsset.status = 'not_started'
uploadPetSourcePhotos()   → petAsset.status = 'processing'
processPetAsset() runs:
  callRemoveBg()          → (Remove.bg API call)
  uploadCutoutToStorage() → cutoutUrl written to Storage
  Firestore update        → petAsset.status = 'ready' + petAsset.cutoutUrl
```

On failure:
```
  any error               → petAsset.status = 'failed' + petAsset.failureReason
```

---

## Verification Checklist

- [ ] `firebase secrets:set REMOVEBG_API_KEY` done
- [ ] `firebase deploy --only functions` succeeds
- [ ] Create new memorial with 4+ photos
- [ ] After ~10-30s, Firestore shows `petAsset.status === 'ready'`
- [ ] Firestore shows `petAsset.cutoutUrl` set
- [ ] Firebase Storage shows `memorials/{id}/pet-assets/cutout.png` exists
- [ ] Presence screen shows background-removed cutout (navigate away and back)
- [ ] Function logs show: `Starting pipeline` → `Selected photo` → `Background removed` → `Cutout uploaded` → `Done`

---

## Next Sprint Recommendation

### Sprint 009 — Animated Presence

Use the cutout PNG to drive reanimated animations on the presence screen:
breathing idle loop, tail-wag on tap, lie-down on long-press — all on the
real transparent cutout rather than the original rectangular photo.

Or alternatively:

### Sprint 009 — Real-Time `petAsset.status` Listener

Add an `onSnapshot` listener on the presence screen that watches
`memorial.petAsset.status` in real-time. When `status` transitions to
`'ready'`, automatically swap `heroImageUrl` for `cutoutUrl` — no
navigation required. Currently the user must navigate away and back to see
the cutout.

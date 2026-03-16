# Background Removal Integration — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement the `processPetAsset` Cloud Function to call the Remove.bg API and write a background-removed PNG cutout URL back to Firestore, advancing `petAsset.status` from `'processing'` to `'ready'`.

**Architecture:** The Cloud Function stub from Sprint 007 already triggers on `petAsset.status → 'processing'`. This sprint replaces the TODO log statements with real work: pick the first source photo, POST its URL to Remove.bg, upload the returned PNG to Firebase Storage, then update Firestore with the cutout URL and `status: 'ready'`. The presence screen priority chain (`animationAssetUrl → cutoutUrl → previewUrl → heroImageUrl`) is already in place — no client changes needed.

**Tech Stack:** Firebase Cloud Functions v2 (Node 20, global `fetch`), firebase-admin Storage + Firestore, Remove.bg REST API (`https://api.remove.bg/v1.0/removebg`), `defineSecret` for the API key.

---

## Prerequisite — Register at Remove.bg

1. Go to https://www.remove.bg/api and create a free account
2. Copy the API key from the dashboard
3. Store it as a Firebase secret:
   ```bash
   firebase secrets:set REMOVEBG_API_KEY
   # paste key when prompted
   ```
4. Verify it was saved:
   ```bash
   firebase secrets:access REMOVEBG_API_KEY
   ```

> **Free tier:** 50 API credits/month (one credit = one image). Plenty for testing.

---

### Task 1: Wire the secret into the Cloud Function

**Files:**
- Modify: `functions/src/petAssetPipeline.ts`

**Step 1: Add `defineSecret` import**

At the top of `petAssetPipeline.ts`, the import currently reads:
```typescript
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
```

Change it to:
```typescript
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';
```

**Step 2: Define the secret constant**

After the imports, add:
```typescript
const removeBgApiKey = defineSecret('REMOVEBG_API_KEY');
```

**Step 3: Attach the secret to the function**

The `onDocumentUpdated` call currently reads:
```typescript
export const processPetAsset = onDocumentUpdated(
  'memorials/{memorialId}',
  async (event) => {
```

Change it to:
```typescript
export const processPetAsset = onDocumentUpdated(
  { document: 'memorials/{memorialId}', secrets: [removeBgApiKey] },
  async (event) => {
```

**Step 4: Verify TypeScript compiles**

```bash
cd functions && npx tsc --noEmit --skipLibCheck
```
Expected: no output (no errors)

---

### Task 2: Implement `selectBestPhoto`

**Files:**
- Modify: `functions/src/petAssetPipeline.ts`

**Context:** For Sprint 008, "best photo" = first photo in `sourcePhotoUrls`. The creation UI in Sprint 007 already instructs users to put the clearest front-facing photo first. A future sprint can add AI scoring.

**Step 1: Add the helper function**

Add this before the `processPetAsset` export:

```typescript
/**
 * Select the best source photo for background removal.
 * Sprint 008: returns the first photo (user is instructed to put best photo first).
 * Future sprint: score photos using vision model, return highest-scoring URL.
 */
function selectBestPhoto(sourcePhotoUrls: string[]): string {
  return sourcePhotoUrls[0];
}
```

**Step 2: Verify TypeScript**

```bash
cd functions && npx tsc --noEmit --skipLibCheck
```
Expected: no output

---

### Task 3: Implement `callRemoveBg`

**Files:**
- Modify: `functions/src/petAssetPipeline.ts`

**Context:** Remove.bg REST API endpoint: `POST https://api.remove.bg/v1.0/removebg`
Auth header: `X-Api-Key: <key>`
We pass `image_url` (the Firebase Storage download URL) in form-data.
Response: binary PNG when status 200, JSON error body otherwise.

**Step 1: Add the helper**

```typescript
/**
 * Call the Remove.bg API to remove the background from a photo.
 * @param imageUrl  Public download URL of the source photo
 * @param apiKey    Remove.bg API key (from secret)
 * @returns         PNG image as a Buffer
 */
async function callRemoveBg(imageUrl: string, apiKey: string): Promise<Buffer> {
  const form = new URLSearchParams();
  form.append('image_url', imageUrl);
  form.append('size', 'auto');

  const res = await fetch('https://api.remove.bg/v1.0/removebg', {
    method: 'POST',
    headers: {
      'X-Api-Key': apiKey,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Remove.bg API error ${res.status}: ${errText}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
```

**Step 2: Verify TypeScript**

```bash
cd functions && npx tsc --noEmit --skipLibCheck
```
Expected: no output

---

### Task 4: Implement `uploadCutoutToStorage`

**Files:**
- Modify: `functions/src/petAssetPipeline.ts`

**Context:** Admin SDK storage upload. We generate a Firebase download token manually so the URL format matches what the client SDK produces (`?alt=media&token=UUID`). This is the standard pattern for making Admin-uploaded files accessible to Firebase clients without signing.

Add `import * as crypto from 'crypto';` at the top and add `import * as admin from 'firebase-admin';` if not already present.

**Step 1: Add crypto import at top**

The file currently has no crypto import. Add to imports:
```typescript
import * as crypto from 'crypto';
import * as admin from 'firebase-admin';
```

**Step 2: Add the helper**

```typescript
/**
 * Upload a PNG buffer to Firebase Storage at memorials/{id}/pet-assets/cutout.png
 * and return a permanent Firebase download URL.
 */
async function uploadCutoutToStorage(
  memorialId: string,
  pngBuffer: Buffer
): Promise<string> {
  const bucket = admin.storage().bucket();
  const filePath = `memorials/${memorialId}/pet-assets/cutout.png`;
  const file = bucket.file(filePath);
  const token = crypto.randomUUID();

  await file.save(pngBuffer, {
    metadata: {
      contentType: 'image/png',
      metadata: { firebaseStorageDownloadTokens: token },
    },
  });

  const encodedPath = encodeURIComponent(filePath);
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodedPath}?alt=media&token=${token}`;
}
```

**Step 3: Verify TypeScript**

```bash
cd functions && npx tsc --noEmit --skipLibCheck
```
Expected: no output

---

### Task 5: Wire the pipeline in `processPetAsset`

**Files:**
- Modify: `functions/src/petAssetPipeline.ts`

**Context:** Replace the current block of `console.log` TODO statements with the real pipeline. The `markPetAssetReady` and `markPetAssetFailed` patterns are already defined in `packages/firebase/src/petAsset.ts` for the client SDK — on the server we write directly to Firestore via Admin SDK (same field paths).

**Step 1: Replace the TODO block**

The current body after the early-return guards looks like:
```typescript
console.log(
  `[processPetAsset] STUB — received ${sourcePhotoUrls.length} photos for memorial ${memorialId}`
);
console.log('[processPetAsset] TODO: implement the following steps:');
// ... more console.logs and comments
```

Replace everything from that `console.log` block to the end of the try block (the closing `}` of the function body) with:

```typescript
console.log(
  `[processPetAsset] Starting pipeline for memorial ${memorialId} with ${sourcePhotoUrls.length} photos`
);

try {
  // Step 1 — Pick best photo
  const bestPhotoUrl = selectBestPhoto(sourcePhotoUrls);
  console.log(`[processPetAsset] Selected photo: ${bestPhotoUrl}`);

  // Step 2 — Remove background
  const apiKey = removeBgApiKey.value();
  const pngBuffer = await callRemoveBg(bestPhotoUrl, apiKey);
  console.log(`[processPetAsset] Background removed, PNG size: ${pngBuffer.length} bytes`);

  // Step 3 — Upload cutout to Storage
  const cutoutUrl = await uploadCutoutToStorage(memorialId, pngBuffer);
  console.log(`[processPetAsset] Cutout uploaded: ${cutoutUrl}`);

  // Step 4 — Mark ready in Firestore
  await admin.firestore().doc(`memorials/${memorialId}`).update({
    'petAsset.status': 'ready',
    'petAsset.cutoutUrl': cutoutUrl,
    'petAsset.generatedAt': admin.firestore.FieldValue.serverTimestamp(),
  });

  console.log(`[processPetAsset] Done — memorial ${memorialId} is ready`);
} catch (err: any) {
  console.error(`[processPetAsset] Pipeline failed for memorial ${memorialId}:`, err);

  await admin.firestore().doc(`memorials/${memorialId}`).update({
    'petAsset.status': 'failed',
    'petAsset.failureReason': err?.message ?? 'Unknown error',
  });
}
```

**Step 2: Verify TypeScript**

```bash
cd functions && npx tsc --noEmit --skipLibCheck
```
Expected: no output

---

### Task 6: Build and deploy

**Files:**
- No file changes — build + deploy only

**Step 1: Build**

```bash
cd functions && npm run build
```
Expected: `lib/` directory updated, no TypeScript errors printed.

**Step 2: Deploy**

```bash
firebase deploy --only functions
```
Expected: Output ends with `✔  Deploy complete!` and lists `processPetAsset` as updated.

---

### Task 7: End-to-end verification

**Manual test steps:**

1. Open the app (`npm start` in `apps/mobile`)
2. Navigate to "Novo Memorial"
3. Complete Step 1 (pet name, species)
4. Add exactly 4 photos (the more varied the better — dog photos work well)
5. Tap "Criar memorial →" and watch Step 3 processing screen
6. After the 2.5s delay, the app navigates to the presence screen
7. Open Firebase Console → Firestore → `memorials/{id}` document
8. Wait ~10–30 seconds (Remove.bg takes a moment)
9. Verify: `petAsset.status === 'ready'` and `petAsset.cutoutUrl` is set
10. In Firebase Console → Storage: verify `memorials/{id}/pet-assets/cutout.png` exists
11. Back in the app: refresh the presence screen (navigate away and back)
12. The pet image should now show the background-removed cutout PNG

**Checking function logs:**

```bash
firebase functions:log --only processPetAsset
```
Expected log sequence:
```
Starting pipeline for memorial {id} with N photos
Selected photo: https://...
Background removed, PNG size: XXXXX bytes
Cutout uploaded: https://firebasestorage.googleapis.com/...
Done — memorial {id} is ready
```

---

### Task 8: Write sprint doc

**Files:**
- Create: `docs/sprints/sprint-008.md`

Create the sprint documentation:

```markdown
# Sprint 008 — Background Removal Integration

**Date:** 2026-03-10
**Status:** Complete
**Agent:** Engineering

---

## Goal

Implement the `processPetAsset` Cloud Function to call the Remove.bg API,
producing a background-removed PNG cutout for each memorial's pet photos.
The cutout URL is written to `petAsset.cutoutUrl` and the presence screen
automatically uses it via the existing priority chain.

---

## Files Changed

### Modified files
- `functions/src/petAssetPipeline.ts` — full pipeline implementation

---

## What Is Implemented ✅

- `selectBestPhoto()` — picks first source photo (user-instructed ordering)
- `callRemoveBg()` — POSTs image URL to Remove.bg REST API, returns PNG buffer
- `uploadCutoutToStorage()` — saves PNG to `memorials/{id}/pet-assets/cutout.png` with Firebase download token
- `processPetAsset` pipeline — try/catch wrapper: success writes `status: 'ready'` + `cutoutUrl`; failure writes `status: 'failed'` + `failureReason`
- `REMOVEBG_API_KEY` wired via `defineSecret`

---

## What Remains for Future Sprints 🔧

- `analyzePetFeatures()` — vision model analysis (dominantColors, earType, furPattern…)
- `generatePreview()` — resize cutout to ~400px + drop shadow
- `generateAnimationAsset()` — Lottie / sprite sheet for animated presence
- Best photo scoring — currently just uses `sourcePhotoUrls[0]`

---

## Next Sprint Recommendation

### Sprint 009 — Animated Presence

Use the cutout PNG to drive a CSS/Reanimated animation on the presence screen:
breathing idle loop, tail-wag on tap, lie-down on long-press — all applied to
the real cutout rather than the original photo.

Or alternatively:
### Sprint 009 — Pet Feature Analysis

Use Gemini Vision / GPT-4V to analyze pet photos and write `petAnalysis`
fields (dominant colors, ear type, fur pattern) — enabling personalized
presence animations and UI theming.
```

---

## Summary of `petAssetPipeline.ts` after all tasks

The final file should look like this:

```typescript
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';
import * as crypto from 'crypto';
import * as admin from 'firebase-admin';

const removeBgApiKey = defineSecret('REMOVEBG_API_KEY');

function selectBestPhoto(sourcePhotoUrls: string[]): string {
  return sourcePhotoUrls[0];
}

async function callRemoveBg(imageUrl: string, apiKey: string): Promise<Buffer> {
  const form = new URLSearchParams();
  form.append('image_url', imageUrl);
  form.append('size', 'auto');

  const res = await fetch('https://api.remove.bg/v1.0/removebg', {
    method: 'POST',
    headers: {
      'X-Api-Key': apiKey,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Remove.bg API error ${res.status}: ${errText}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function uploadCutoutToStorage(
  memorialId: string,
  pngBuffer: Buffer
): Promise<string> {
  const bucket = admin.storage().bucket();
  const filePath = `memorials/${memorialId}/pet-assets/cutout.png`;
  const file = bucket.file(filePath);
  const token = crypto.randomUUID();

  await file.save(pngBuffer, {
    metadata: {
      contentType: 'image/png',
      metadata: { firebaseStorageDownloadTokens: token },
    },
  });

  const encodedPath = encodeURIComponent(filePath);
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodedPath}?alt=media&token=${token}`;
}

export const processPetAsset = onDocumentUpdated(
  { document: 'memorials/{memorialId}', secrets: [removeBgApiKey] },
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    const memorialId = event.params.memorialId;

    if (
      before?.petAsset?.status === after?.petAsset?.status ||
      after?.petAsset?.status !== 'processing'
    ) {
      return;
    }

    const sourcePhotoUrls: string[] = after?.petAsset?.sourcePhotoUrls ?? [];

    if (sourcePhotoUrls.length === 0) {
      console.log(`[processPetAsset] No source photos for memorial ${memorialId}, skipping`);
      return;
    }

    console.log(
      `[processPetAsset] Starting pipeline for memorial ${memorialId} with ${sourcePhotoUrls.length} photos`
    );

    try {
      const bestPhotoUrl = selectBestPhoto(sourcePhotoUrls);
      console.log(`[processPetAsset] Selected photo: ${bestPhotoUrl}`);

      const apiKey = removeBgApiKey.value();
      const pngBuffer = await callRemoveBg(bestPhotoUrl, apiKey);
      console.log(`[processPetAsset] Background removed, PNG size: ${pngBuffer.length} bytes`);

      const cutoutUrl = await uploadCutoutToStorage(memorialId, pngBuffer);
      console.log(`[processPetAsset] Cutout uploaded: ${cutoutUrl}`);

      await admin.firestore().doc(`memorials/${memorialId}`).update({
        'petAsset.status': 'ready',
        'petAsset.cutoutUrl': cutoutUrl,
        'petAsset.generatedAt': admin.firestore.FieldValue.serverTimestamp(),
      });

      console.log(`[processPetAsset] Done — memorial ${memorialId} is ready`);
    } catch (err: any) {
      console.error(`[processPetAsset] Pipeline failed for memorial ${memorialId}:`, err);

      await admin.firestore().doc(`memorials/${memorialId}`).update({
        'petAsset.status': 'failed',
        'petAsset.failureReason': err?.message ?? 'Unknown error',
      });
    }
  }
);
```

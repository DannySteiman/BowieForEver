import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';
import * as crypto from 'crypto';
import * as admin from 'firebase-admin';

const removeBgApiKey = defineSecret('REMOVEBG_API_KEY');

/**
 * Select the best source photo for background removal.
 * Sprint 008: returns the first photo (user is instructed to put best photo first).
 * Future sprint: score photos using vision model, return highest-scoring URL.
 */
function selectBestPhoto(sourcePhotoUrls: string[]): string {
  return sourcePhotoUrls[0];
}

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

/**
 * Triggered when a memorial document is updated.
 * Watches for petAsset.status transitioning to 'processing', then runs
 * the background removal pipeline via Remove.bg.
 */
export const processPetAsset = onDocumentUpdated(
  { document: 'memorials/{memorialId}', secrets: [removeBgApiKey] },
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    const memorialId = event.params.memorialId;

    // Only trigger when status transitions TO 'processing'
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
  }
);

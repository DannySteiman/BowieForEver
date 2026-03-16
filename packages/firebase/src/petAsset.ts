/**
 * petAsset.ts
 *
 * Handles pet source photo upload and status tracking for the Pet Animation
 * Creation System.
 *
 * Layer 1 (implemented): photo upload, status tracking, Firestore updates
 * Layer 2 (stubbed): AI segmentation, background removal, animation generation
 * — see the STUB PIPELINE CONTRACT section below.
 */

import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './config';
import type { PetAsset, PetAssetStatus, PetAnalysis } from './types';

// ─── Layer 1: Real implementations ──────────────────────────────────────────

/**
 * Upload N source pet photos to Firebase Storage under
 * memorials/{memorialId}/pet-source/{index}.jpg
 *
 * After all uploads complete, sets petAsset.status = 'processing'
 * and writes sourcePhotoUrls to Firestore.
 *
 * Returns the download URLs in order.
 */
export async function uploadPetSourcePhotos(
  memorialId: string,
  uris: string[]
): Promise<string[]> {
  const urls: string[] = [];

  for (let i = 0; i < uris.length; i++) {
    const response = await fetch(uris[i]);
    const blob = await response.blob();
    const storageRef = ref(
      storage,
      `memorials/${memorialId}/pet-source/${i}.jpg`
    );
    await uploadBytes(storageRef, blob);
    const url = await getDownloadURL(storageRef);
    urls.push(url);
  }

  await updateDoc(doc(db, 'memorials', memorialId), {
    'petAsset.sourcePhotoUrls': urls,
    'petAsset.status': 'processing' as PetAssetStatus,
  });

  return urls;
}

/**
 * Write a status update to the petAsset field on a memorial document.
 * Use this to transition between status states.
 */
export async function updatePetAssetStatus(
  memorialId: string,
  status: PetAssetStatus,
  extra?: Partial<Omit<PetAsset, 'status' | 'sourcePhotoUrls'>>
): Promise<void> {
  const update: Record<string, unknown> = {
    'petAsset.status': status,
  };

  if (extra?.cutoutUrl !== undefined)
    update['petAsset.cutoutUrl'] = extra.cutoutUrl;
  if (extra?.previewUrl !== undefined)
    update['petAsset.previewUrl'] = extra.previewUrl;
  if (extra?.animationAssetUrl !== undefined)
    update['petAsset.animationAssetUrl'] = extra.animationAssetUrl;
  if (extra?.failureReason !== undefined)
    update['petAsset.failureReason'] = extra.failureReason;
  if (extra?.version !== undefined)
    update['petAsset.version'] = extra.version;
  if (status === 'ready')
    update['petAsset.generatedAt'] = serverTimestamp();

  await updateDoc(doc(db, 'memorials', memorialId), update);
}

// ─── Layer 2: Stub AI Pipeline Contract ─────────────────────────────────────
//
// These functions define the interface that a future backend worker
// (Firebase Function, Cloud Run job, or external API) must fulfill.
// They are intentionally not implemented here — the actual AI work
// happens server-side after photos are uploaded.
//
// To implement: wire each stub to a Firebase callable function or
// a backend endpoint. The Firestore status fields drive UI reactivity
// automatically via onSnapshot listeners.

/**
 * [STUB] Trigger server-side pet photo analysis.
 * The server reads sourcePhotoUrls and writes back petAnalysis fields.
 *
 * Future implementation: call Firebase callable function
 * `analyzePetPhotos` which runs a vision model on the photos.
 */
export async function analyzePetPhotos(
  _memorialId: string,
  _photoUrls: string[]
): Promise<PetAnalysis> {
  // TODO: call httpsCallable('analyzePetPhotos', { memorialId, photoUrls })
  throw new Error('[STUB] analyzePetPhotos is not yet implemented server-side');
}

/**
 * [STUB] Trigger background removal and pet cutout generation.
 * The server writes cutoutUrl and updates status to 'ready' on success.
 *
 * Future implementation: call Firebase callable function
 * `generatePetCutout` which runs SAM / rembg / similar on the best source photo.
 */
export async function generatePetCutout(
  _memorialId: string,
  _photoUrls: string[]
): Promise<string> {
  // TODO: call httpsCallable('generatePetCutout', { memorialId, photoUrls })
  throw new Error('[STUB] generatePetCutout is not yet implemented server-side');
}

/**
 * [STUB] Generate a preview-sized version of the cutout.
 * Returns the preview URL.
 *
 * Future implementation: server resizes cutout + applies soft shadow.
 */
export async function generatePetPreview(
  _memorialId: string,
  _cutoutUrl: string
): Promise<string> {
  // TODO: call httpsCallable('generatePetPreview', { memorialId, cutoutUrl })
  throw new Error('[STUB] generatePetPreview is not yet implemented server-side');
}

/**
 * [STUB] Generate a Lottie/sprite animation asset from the cutout + analysis.
 * Returns the animation asset URL (JSON or sprite sheet).
 *
 * Future implementation: server takes cutout + petAnalysis, generates
 * animation poses, writes animationAssetUrl to Firestore.
 */
export async function createAnimationReadyAsset(
  _memorialId: string,
  _cutoutUrl: string,
  _analysis: PetAnalysis
): Promise<string> {
  // TODO: call httpsCallable('createAnimationReadyAsset', { ... })
  throw new Error('[STUB] createAnimationReadyAsset is not yet implemented server-side');
}

/**
 * Mark pet asset generation as complete.
 * Called by the server worker after all assets are written to Storage.
 */
export async function markPetAssetReady(
  memorialId: string,
  payload: {
    cutoutUrl: string;
    previewUrl?: string;
    animationAssetUrl?: string;
    version?: number;
  }
): Promise<void> {
  await updatePetAssetStatus(memorialId, 'ready', payload);
}

/**
 * Mark pet asset generation as failed.
 * Called by the server worker on unrecoverable error.
 */
export async function markPetAssetFailed(
  memorialId: string,
  reason: string
): Promise<void> {
  await updatePetAssetStatus(memorialId, 'failed', { failureReason: reason });
}

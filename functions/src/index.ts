import * as admin from 'firebase-admin';

// Initialize Firebase Admin (only once)
if (admin.apps.length === 0) {
  admin.initializeApp();
}

export { generateAIResponse } from './aiPersona';
export { respondToChat } from './chatPersona';
export { getIdlePresenceMessage } from './idlePresence';
export { processPetAsset } from './petAssetPipeline';

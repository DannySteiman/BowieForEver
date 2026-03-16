import * as admin from 'firebase-admin';
import { onCall } from 'firebase-functions/v2/https';
import Anthropic from '@anthropic-ai/sdk';
import { defineSecret } from 'firebase-functions/params';
import { buildIdlePresencePrompt } from './bowiePersona';

const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY');

export const getIdlePresenceMessage = onCall(
  { secrets: [anthropicApiKey] },
  async (request) => {
    const { memorialId } = request.data as { memorialId: string };

    if (!memorialId) return { text: '' };

    const db = admin.firestore();

    const memorialSnap = await db.doc(`memorials/${memorialId}`).get();
    const memorial = memorialSnap.data();

    if (!memorial || memorial.aiEnabled === false) {
      return { text: '' };
    }

    const petName = memorial.name as string;

    const memoriesSnap = await db
      .collection(`memorials/${memorialId}/memories`)
      .orderBy('createdAt', 'desc')
      .limit(5)
      .get();

    const contextLines = memoriesSnap.docs
      .map((d) => `- ${d.data().text as string}`)
      .filter(Boolean)
      .join('\n');

    const prompt = buildIdlePresencePrompt(petName, contextLines);

    try {
      const anthropic = new Anthropic({ apiKey: anthropicApiKey.value() });
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 80,
        messages: [{ role: 'user', content: prompt }],
      });
      const text = response.content[0].type === 'text' ? response.content[0].text.trim() : '';
      return { text };
    } catch (err) {
      console.error('[idlePresence] Anthropic error:', err);
      return { text: '' };
    }
  }
);

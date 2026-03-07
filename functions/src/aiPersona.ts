import * as admin from 'firebase-admin';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import Anthropic from '@anthropic-ai/sdk';
import { defineSecret } from 'firebase-functions/params';
import { Expo } from 'expo-server-sdk';

const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY');

export const generateAIResponse = onDocumentCreated(
  {
    document: 'memorials/{memorialId}/memories/{memoryId}',
    secrets: [anthropicApiKey],
  },
  async (event) => {
    const memorialId = event.params.memorialId;
    const memoryId = event.params.memoryId;
    const memoryData = event.data?.data();

    if (!memoryData || !memoryData.text) return;

    const db = admin.firestore();

    const memorialSnap = await db.doc(`memorials/${memorialId}`).get();
    const memorial = memorialSnap.data();
    if (!memorial || memorial.aiEnabled === false) return;

    // Fetch context memories
    const memoriesSnap = await db
      .collection(`memorials/${memorialId}/memories`)
      .orderBy('createdAt', 'desc')
      .limit(21)
      .get();

    const contextMemories = memoriesSnap.docs
      .filter((d) => d.id !== memoryId)
      .slice(0, 20)
      .map((d) => d.data().text as string)
      .filter(Boolean)
      .join('\n- ');

    const petName = memorial.name as string;
    const petSpecies = (memorial.species as string) || 'pet';

    const systemPrompt = `Você é ${petName}, um ${petSpecies} muito amado que já partiu.
Você fala de forma carinhosa, brincalhona e saudosa, em mensagens muito curtas (máximo 3 frases).
Responda sempre na mesma língua da lembrança enviada pela pessoa.
Mostre amor, gratidão e alegria ao lembrar dos momentos juntos.
${contextMemories ? `\nLembranças que as pessoas compartilharam sobre você:\n- ${contextMemories}` : ''}`;

    let aiText = '';
    try {
      const anthropic = new Anthropic({ apiKey: anthropicApiKey.value() });
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 500,
        system: systemPrompt,
        messages: [{ role: 'user', content: memoryData.text }],
      });
      aiText = response.content[0].type === 'text' ? response.content[0].text : '';
    } catch (err) {
      console.error(`[aiPersona] Anthropic API error for memory ${memoryId}:`, err);
      return;
    }

    if (!aiText) return;

    await db.doc(`memorials/${memorialId}/memories/${memoryId}`).update({
      aiResponse: {
        text: aiText,
        generatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
    });

    const memberIds: string[] = (memorial.memberIds as string[]) ?? [];
    const authorId = memoryData.authorId as string;
    const expo = new Expo();
    const tokens: string[] = [];

    for (const uid of memberIds) {
      if (uid === authorId) continue;
      const userSnap = await db.doc(`users/${uid}`).get();
      const pushToken = userSnap.data()?.pushToken as string | undefined;
      if (pushToken && Expo.isExpoPushToken(pushToken)) {
        tokens.push(pushToken);
      }
    }

    if (tokens.length > 0) {
      try {
        const messages = tokens.map((to) => ({
          to,
          sound: 'default' as const,
          title: `Nova lembrança de ${memoryData.authorName as string}`,
          body: (memoryData.text as string).slice(0, 80),
          data: { memorialId },
        }));
        const chunks = expo.chunkPushNotifications(messages);
        for (const chunk of chunks) {
          await expo.sendPushNotificationsAsync(chunk);
        }
      } catch (err) {
        console.error('[aiPersona] Push notification error:', err);
      }
    }
  }
);

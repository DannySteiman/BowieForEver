import * as admin from 'firebase-admin';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import Anthropic from '@anthropic-ai/sdk';
import { defineSecret } from 'firebase-functions/params';
import { buildBowieSystemPrompt } from './bowiePersona';

const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY');

export const respondToChat = onDocumentCreated(
  {
    document: 'memorials/{memorialId}/chat/{messageId}',
    secrets: [anthropicApiKey],
  },
  async (event) => {
    const memorialId = event.params.memorialId;
    const messageData = event.data?.data();

    console.log('[respondToChat] triggered, memorialId:', memorialId, 'role:', messageData?.role, 'text:', messageData?.text);

    // Only respond to user messages — avoid infinite loop on assistant messages
    if (!messageData || messageData.role !== 'user' || !messageData.text) {
      console.log('[respondToChat] early exit: role or text check failed');
      return;
    }

    const db = admin.firestore();

    const memorialSnap = await db.doc(`memorials/${memorialId}`).get();
    const memorial = memorialSnap.data();
    console.log('[respondToChat] memorial:', memorial?.name, 'aiEnabled:', memorial?.aiEnabled);
    if (!memorial || memorial.aiEnabled === false) {
      console.log('[respondToChat] early exit: no memorial or aiEnabled=false');
      return;
    }

    const petName = memorial.name as string;

    // Fetch recent memories for persona context (static background)
    const memoriesSnap = await db
      .collection(`memorials/${memorialId}/memories`)
      .orderBy('createdAt', 'desc')
      .limit(10)
      .get();

    const contextLines = memoriesSnap.docs
      .map((d) => `- ${d.data().text as string}`)
      .filter(Boolean)
      .join('\n');

    const systemPrompt = buildBowieSystemPrompt(petName, contextLines);

    // Fetch last 10 chat messages for conversation context
    const chatSnap = await db
      .collection(`memorials/${memorialId}/chat`)
      .orderBy('createdAt', 'asc')
      .limitToLast(10)
      .get();

    const conversationHistory = chatSnap.docs
      .filter((d) => d.data().role === 'user' || d.data().role === 'assistant')
      .map((d) => ({
        role: d.data().role as 'user' | 'assistant',
        content: d.data().text as string,
      }));

    // Ensure the last message is the current user message
    if (
      conversationHistory.length === 0 ||
      conversationHistory[conversationHistory.length - 1].content !== messageData.text
    ) {
      conversationHistory.push({ role: 'user', content: messageData.text as string });
    }

    let aiText = '';
    try {
      const anthropic = new Anthropic({ apiKey: anthropicApiKey.value() });
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 300,
        system: systemPrompt,
        messages: conversationHistory,
      });
      aiText = response.content[0].type === 'text' ? response.content[0].text : '';
    } catch (err) {
      console.error(`[chatPersona] Anthropic error for memorial ${memorialId}:`, err);
      return;
    }

    if (!aiText) return;

    await db.collection(`memorials/${memorialId}/chat`).add({
      memorialId,
      role: 'assistant',
      text: aiText,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
);

import { getFunctions, httpsCallable } from 'firebase/functions';
import app from './config';

const functions = getFunctions(app);

/**
 * Calls the getIdlePresenceMessage Cloud Function.
 * Returns a short warm sentence from the pet persona, suitable for the Presence screen.
 * Silently returns '' if the function is unavailable or AI is disabled.
 */
export async function getIdlePresenceMessage(memorialId: string): Promise<string> {
  try {
    const fn = httpsCallable<{ memorialId: string }, { text: string }>(
      functions,
      'getIdlePresenceMessage'
    );
    const result = await fn({ memorialId });
    return result.data.text ?? '';
  } catch {
    return '';
  }
}

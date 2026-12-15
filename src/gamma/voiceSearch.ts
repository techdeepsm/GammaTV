// GammaTV: voice search on TV. Asks the TV's own speech service for what was
// said, so the app itself never records audio.
import {Platform} from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';

const RECOGNIZE_SPEECH = 'android.speech.action.RECOGNIZE_SPEECH';
const RESULTS = 'android.speech.extra.RESULTS';

export type VoiceSearchResult =
  | {status: 'heard'; text: string}
  | {status: 'cancelled'}
  | {status: 'unavailable'};

/** Picks the best phrase from the speech service's result bundle. */
export function pickSpokenText(extra: unknown): string | null {
  if (!extra || typeof extra !== 'object') return null;
  const results = (extra as Record<string, unknown>)[RESULTS];
  if (!Array.isArray(results)) return null;
  const first = results.find(item => typeof item === 'string' && item.trim().length > 0);
  return typeof first === 'string' ? first.trim() : null;
}

export async function startVoiceSearch(): Promise<VoiceSearchResult> {
  if (Platform.OS !== 'android') return {status: 'unavailable'};
  try {
    const result = await IntentLauncher.startActivityAsync(RECOGNIZE_SPEECH, {
      extra: {
        'android.speech.extra.LANGUAGE_MODEL': 'free_form',
        'android.speech.extra.PROMPT': 'Say a title, an actor or a genre',
        'android.speech.extra.MAX_RESULTS': 3,
      },
    });
    const text = pickSpokenText(result?.extra);
    return text ? {status: 'heard', text} : {status: 'cancelled'};
  } catch {
    return {status: 'unavailable'};
  }
}

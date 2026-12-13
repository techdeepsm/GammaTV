// GammaTV player preferences: preferred audio and subtitle languages,
// automatic intro skipping and the on-screen clock.
//
// The matching helpers are pure functions so they can be unit tested without
// a player.
import {gammaStorage as mainStorage} from './storage';
import {languageLabel} from '../lib/player/languageLabel';
import {isTV} from '../lib/tv/constants';

const KEYS = {
  audioLanguages: 'gamma.audioLanguages',
  subtitleDefault: 'gamma.subtitleDefault',
  autoSkipIntro: 'gamma.autoSkipIntro',
  playerClock: 'gamma.playerClock',
} as const;

/** Languages offered in settings. Indian languages first for Indian TVs. */
export const PLAYER_LANGUAGES = [
  'Hindi',
  'English',
  'Tamil',
  'Telugu',
  'Malayalam',
  'Kannada',
  'Bengali',
  'Marathi',
  'Punjabi',
  'Gujarati',
  'Urdu',
  'Japanese',
  'Korean',
  'Chinese',
  'Spanish',
  'French',
  'German',
  'Italian',
  'Portuguese',
  'Russian',
  'Arabic',
  'Turkish',
  'Indonesian',
  'Thai',
] as const;

export const MAX_AUDIO_LANGUAGES = 3;

/** 'auto' keeps the app's behaviour (last used track), 'off' starts without subtitles. */
export type SubtitleDefault = 'auto' | 'off' | `language:${string}`;

export function getPreferredAudioLanguages(): string[] {
  const list = mainStorage.getObject<unknown>(KEYS.audioLanguages);
  return Array.isArray(list)
    ? list.filter((item): item is string => typeof item === 'string').slice(0, MAX_AUDIO_LANGUAGES)
    : [];
}

export function setPreferredAudioLanguages(languages: string[]): void {
  const unique = [...new Set(languages.filter(Boolean))].slice(0, MAX_AUDIO_LANGUAGES);
  mainStorage.setObject(KEYS.audioLanguages, unique);
}

export function getSubtitleDefault(): SubtitleDefault {
  const value = mainStorage.getString(KEYS.subtitleDefault) || 'auto';
  if (value === 'off' || value === 'auto') return value;
  return value.startsWith('language:') && value.length > 'language:'.length
    ? (value as SubtitleDefault)
    : 'auto';
}

export function setSubtitleDefault(value: SubtitleDefault): void {
  mainStorage.setString(KEYS.subtitleDefault, value);
}

export function isAutoSkipIntroEnabled(): boolean {
  return mainStorage.getBool(KEYS.autoSkipIntro, false);
}

export function setAutoSkipIntroEnabled(enabled: boolean): void {
  mainStorage.setBool(KEYS.autoSkipIntro, enabled);
}

/** On TV the clock is on by default; on phones the status bar already shows the time. */
export function isPlayerClockEnabled(): boolean {
  return mainStorage.getBool(KEYS.playerClock, isTV);
}

export function setPlayerClockEnabled(enabled: boolean): void {
  mainStorage.setBool(KEYS.playerClock, enabled);
}

type LanguageTrack = {language?: string; title?: string};

/** "Hindi (IN)" -> "hindi"; unknown codes keep their own text. */
const baseLanguage = (label: string) =>
  label.replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();

/**
 * Whether a player track is in `language` (a display name such as "Hindi").
 * Matches the track's language code first, then its title, because many
 * provider streams label tracks only by title ("Hindi 5.1", "ENG - AAC").
 */
export function trackMatchesLanguage(track: LanguageTrack, language: string): boolean {
  const wanted = language.trim().toLowerCase();
  if (!wanted) return false;
  const fromCode = baseLanguage(languageLabel(track.language));
  if (fromCode && fromCode === wanted) return true;
  const title = (track.title || '').toLowerCase();
  if (!title) return false;
  const escaped = wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`).test(title)) return true;
  // Short codes in titles, e.g. "[HIN]" or "eng - aac".
  return title
    .split(/[^a-z]+/)
    .filter(word => word.length === 2 || word.length === 3)
    .some(word => baseLanguage(languageLabel(word)) === wanted);
}

/**
 * Position in `tracks` of the first track matching the earliest language in
 * `languages`, or -1. The first preferred language wins even if a later
 * language appears earlier in the track list.
 */
export function findPreferredTrackPosition(
  tracks: ReadonlyArray<LanguageTrack>,
  languages: ReadonlyArray<string>,
): number {
  for (const language of languages) {
    const position = tracks.findIndex(track => trackMatchesLanguage(track, language));
    if (position !== -1) return position;
  }
  return -1;
}

/** Skip intervals that count as an intro or recap for auto-skip. Outros/credits are left alone. */
export function isAutoSkippableInterval(interval: {title?: string}): boolean {
  const title = (interval.title || '').toLowerCase();
  if (!title) return true; // Untitled intervals are shown as "Skip Intro".
  if (/\b(outro|ending|credits?|ed|preview)\b/.test(title)) return false;
  return /\b(intro|opening|op|recap|previously)\b/.test(title);
}

/** "9:41 PM"-style local time for the player clock. */
export function formatClock(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** Wall-clock time when playback ends, from the remaining seconds and speed. */
export function endsAt(now: Date, remainingSeconds: number, rate = 1): Date | null {
  if (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0) return null;
  const speed = Number.isFinite(rate) && rate > 0 ? rate : 1;
  return new Date(now.getTime() + (remainingSeconds / speed) * 1000);
}

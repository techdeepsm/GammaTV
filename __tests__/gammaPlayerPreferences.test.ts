const mockStore = new Map<string, unknown>();
jest.mock('../src/lib/storage', () => ({
  mainStorage: {
    getString: (key: string) => mockStore.get(key) as string | undefined,
    setString: (key: string, value: string) => mockStore.set(key, value),
    getBool: (key: string, fallback = false) =>
      mockStore.has(key) ? (mockStore.get(key) as boolean) : fallback,
    setBool: (key: string, value: boolean) => mockStore.set(key, value),
    getObject: (key: string) => mockStore.get(key),
    setObject: (key: string, value: unknown) => mockStore.set(key, value),
  },
}));

import {
  endsAt,
  findPreferredTrackPosition,
  formatClock,
  getPreferredAudioLanguages,
  getSubtitleDefault,
  isAutoSkippableInterval,
  setPreferredAudioLanguages,
  setSubtitleDefault,
  trackMatchesLanguage,
} from '../src/gamma/playerPreferences';

beforeEach(() => mockStore.clear());

describe('trackMatchesLanguage', () => {
  it('matches two- and three-letter codes and regional variants', () => {
    expect(trackMatchesLanguage({language: 'hin'}, 'Hindi')).toBe(true);
    expect(trackMatchesLanguage({language: 'hi'}, 'Hindi')).toBe(true);
    expect(trackMatchesLanguage({language: 'en-US'}, 'English')).toBe(true);
    expect(trackMatchesLanguage({language: 'eng'}, 'Hindi')).toBe(false);
  });

  it('falls back to the track title', () => {
    expect(trackMatchesLanguage({language: 'und', title: 'Hindi 5.1 AAC'}, 'Hindi')).toBe(true);
    expect(trackMatchesLanguage({title: '[HIN] Dolby'}, 'Hindi')).toBe(true);
    expect(trackMatchesLanguage({title: 'eng - aac'}, 'English')).toBe(true);
    expect(trackMatchesLanguage({title: 'Tamil'}, 'Hindi')).toBe(false);
    // "Hindi" inside another word is not a match.
    expect(trackMatchesLanguage({title: 'Hindiflix commentary'}, 'Hindi')).toBe(false);
  });
});

describe('findPreferredTrackPosition', () => {
  const tracks = [
    {language: 'eng', title: 'English'},
    {language: 'tam', title: 'Tamil'},
    {language: 'hin', title: 'Hindi'},
  ];

  it('uses the first preferred language that exists', () => {
    expect(findPreferredTrackPosition(tracks, ['Hindi', 'English'])).toBe(2);
    expect(findPreferredTrackPosition(tracks, ['Telugu', 'Tamil', 'English'])).toBe(1);
  });

  it('returns -1 without a match or preference', () => {
    expect(findPreferredTrackPosition(tracks, ['Korean'])).toBe(-1);
    expect(findPreferredTrackPosition(tracks, [])).toBe(-1);
  });
});

describe('stored preferences', () => {
  it('keeps at most three unique audio languages in order', () => {
    setPreferredAudioLanguages(['Hindi', 'English', 'Hindi', 'Tamil', 'Telugu']);
    expect(getPreferredAudioLanguages()).toEqual(['Hindi', 'English', 'Tamil']);
  });

  it('defaults subtitles to the last used track and rejects bad values', () => {
    expect(getSubtitleDefault()).toBe('auto');
    setSubtitleDefault('off');
    expect(getSubtitleDefault()).toBe('off');
    setSubtitleDefault('language:English');
    expect(getSubtitleDefault()).toBe('language:English');
    mockStore.set('gamma.subtitleDefault', 'language:');
    expect(getSubtitleDefault()).toBe('auto');
  });
});

describe('isAutoSkippableInterval', () => {
  it('skips intros and recaps but not credits', () => {
    expect(isAutoSkippableInterval({})).toBe(true);
    expect(isAutoSkippableInterval({title: 'Intro'})).toBe(true);
    expect(isAutoSkippableInterval({title: 'Skip Recap'})).toBe(true);
    expect(isAutoSkippableInterval({title: 'OP'})).toBe(true);
    expect(isAutoSkippableInterval({title: 'Outro'})).toBe(false);
    expect(isAutoSkippableInterval({title: 'Credits'})).toBe(false);
    expect(isAutoSkippableInterval({title: 'ED'})).toBe(false);
    expect(isAutoSkippableInterval({title: 'Mixed recap and preview'})).toBe(false);
  });
});

describe('clock helpers', () => {
  it('formats 12-hour time', () => {
    expect(formatClock(new Date(2026, 0, 1, 0, 5))).toBe('12:05 AM');
    expect(formatClock(new Date(2026, 0, 1, 13, 40))).toBe('1:40 PM');
  });

  it('accounts for playback speed and ignores invalid durations', () => {
    const now = new Date(2026, 0, 1, 20, 0);
    expect(endsAt(now, 3600, 1)?.getHours()).toBe(21);
    expect(endsAt(now, 3600, 2)?.getMinutes()).toBe(30);
    expect(endsAt(now, NaN)).toBeNull();
    expect(endsAt(now, -5)).toBeNull();
  });
});

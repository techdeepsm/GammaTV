import {pickSpokenText} from '../src/gamma/voiceSearch';
import {formatPhoneTypeCode, newPhoneTypeCode} from '../src/gamma/phoneTyping';

jest.mock('expo-intent-launcher', () => ({startActivityAsync: jest.fn()}));

describe('voice search', () => {
  it('takes the first phrase the speech service heard', () => {
    expect(pickSpokenText({'android.speech.extra.RESULTS': ['  harbour lights ', 'harbor lights']})).toBe('harbour lights');
  });
  it('returns nothing when the user cancelled', () => {
    expect(pickSpokenText(undefined)).toBeNull();
    expect(pickSpokenText({'android.speech.extra.RESULTS': []})).toBeNull();
    expect(pickSpokenText({other: 'x'})).toBeNull();
  });
});

describe('phone typing code', () => {
  it('is six digits and shown in two groups', () => {
    const code = newPhoneTypeCode();
    expect(code).toMatch(/^\d{6}$/);
    expect(formatPhoneTypeCode('482913')).toBe('482 913');
  });
});

import {wideBackdropFor} from '../src/gamma/wideBackdrop';

jest.mock('../src/components/tv', () => ({TVFocusable: () => null}));
jest.mock('../src/gamma/GammaHomeUI', () => ({
  GLASS: {},
  GAMMA_INK: '#000',
  GammaClock: () => null,
  GammaWordmark: () => null,
}));

const {gammaTVTabs, gammaTVTabLabel} = require('../src/gamma/GammaTVNav');

describe('GammaTV top menu', () => {
  it('lists the sections in order', () => {
    expect(gammaTVTabs(false)).toEqual([
      'HomeStack',
      'SearchStack',
      'WatchListStack',
      'DownloadsStack',
      'SettingsStack',
    ]);
  });

  it('leaves Downloads out when it is hidden', () => {
    expect(gammaTVTabs(true)).not.toContain('DownloadsStack');
    expect(gammaTVTabs(true)).toHaveLength(4);
  });

  it('calls the library My list', () => {
    expect(gammaTVTabLabel('WatchListStack')).toBe('My list');
  });
});

describe('wide banner picture', () => {
  it('uses the IMDb id from provider or Cinemeta details', () => {
    expect(wideBackdropFor({imdbId: 'tt0111161'})).toBe(
      'https://images.metahub.space/background/medium/tt0111161/img',
    );
    expect(wideBackdropFor({imdb_id: ' tt0944947 '})).toContain('tt0944947');
  });

  it('gives nothing without a real IMDb id', () => {
    expect(wideBackdropFor(undefined)).toBe('');
    expect(wideBackdropFor({imdbId: '12345'})).toBe('');
    expect(wideBackdropFor({imdbId: 'tt1/../x'})).toBe('');
  });
});

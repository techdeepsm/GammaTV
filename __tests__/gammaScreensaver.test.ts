jest.mock('../src/lib/zustand/continueWatchingStore', () => ({__esModule: true, default: {getState: () => ({items: []})}}));
jest.mock('../src/lib/zustand/watchListStore', () => ({__esModule: true, default: {getState: () => ({watchList: []})}}));
jest.mock('../src/lib/zustand/tvNavigationStore', () => ({__esModule: true, default: {getState: () => ({})}}));
jest.mock('../src/gamma/homePreferencesStore', () => ({__esModule: true, default: () => 10}));
jest.mock('../src/gamma/GammaHomeUI', () => ({GammaWordmark: () => null, GAMMA_SKY: '#9CC2FF', GAMMA_GOLD: '#FFC857'}));
jest.mock('../src/gamma/playerPreferences', () => ({formatClock: () => '10:42 PM'}));
jest.mock('../src/components/tv', () => ({TVFocusable: () => null}));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');

import {buildScreensaverSlides} from '../src/gamma/GammaScreensaver';

describe('screensaver slides', () => {
  it('shows recent watching first, then My list, each title once', () => {
    const slides = buildScreensaverSlides(
      [
        {title: 'Old Show', background: 'b1', updatedAt: 1},
        {title: 'Night Ferry', background: 'b2', updatedAt: 5},
        {title: 'No Picture', updatedAt: 9},
      ],
      [
        {title: 'night ferry', poster: 'p0', updatedAt: 9},
        {title: 'Harbour Lights', poster: 'p1', updatedAt: 3},
      ],
    );
    expect(slides.map(s => s.title)).toEqual(['Night Ferry', 'Old Show', 'Harbour Lights']);
    expect(slides[2].source).toBe('My list');
  });
  it('keeps at most the limit', () => {
    const many = Array.from({length: 20}, (_, i) => ({title: `T${i}`, poster: `p${i}`}));
    expect(buildScreensaverSlides([], many, 12)).toHaveLength(12);
  });
});

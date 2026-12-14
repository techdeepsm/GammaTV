// GammaTV home screen look on TV: hero style, poster size and focus effects.
// A zustand store so changes in Appearance settings show up on Home at once.
import {create} from 'zustand';
import {gammaStorage as mainStorage} from './storage';

export type HeroStyle = 'cinematic' | 'classic';
export type PosterSize = 'small' | 'medium' | 'large';

const KEYS = {
  heroStyle: 'gamma.heroStyle',
  posterSize: 'gamma.posterSize',
  focusGlow: 'gamma.focusGlow',
  universalHome: 'gamma.universalHome',
} as const;

export const POSTER_SCALE: Record<PosterSize, number> = {
  small: 1,
  medium: 1.2,
  large: 1.4,
};

const readHeroStyle = (): HeroStyle =>
  mainStorage.getString(KEYS.heroStyle) === 'classic' ? 'classic' : 'cinematic';

const readPosterSize = (): PosterSize => {
  const value = mainStorage.getString(KEYS.posterSize);
  return value === 'small' || value === 'large' ? value : 'medium';
};

interface HomePreferences {
  heroStyle: HeroStyle;
  posterSize: PosterSize;
  focusGlow: boolean;
  /** Home shows every provider's rows together, each title once. */
  universalHome: boolean;
  setHeroStyle: (style: HeroStyle) => void;
  setPosterSize: (size: PosterSize) => void;
  setFocusGlow: (enabled: boolean) => void;
  setUniversalHome: (enabled: boolean) => void;
}

const useGammaHomeStore = create<HomePreferences>(set => ({
  heroStyle: readHeroStyle(),
  posterSize: readPosterSize(),
  focusGlow: mainStorage.getBool(KEYS.focusGlow, true),
  universalHome: mainStorage.getBool(KEYS.universalHome, true),
  setHeroStyle: heroStyle => {
    mainStorage.setString(KEYS.heroStyle, heroStyle);
    set({heroStyle});
  },
  setPosterSize: posterSize => {
    mainStorage.setString(KEYS.posterSize, posterSize);
    set({posterSize});
  },
  setFocusGlow: focusGlow => {
    mainStorage.setBool(KEYS.focusGlow, focusGlow);
    set({focusGlow});
  },
  setUniversalHome: universalHome => {
    mainStorage.setBool(KEYS.universalHome, universalHome);
    set({universalHome});
  },
}));

export default useGammaHomeStore;

/**
 * Height of the TV cinematic hero. Most TVs report a 960x540 dp window, where
 * this leaves the top of the first row peeking out below the banner.
 */
export const cinematicHeroHeight = (viewportHeight: number) =>
  Math.round(Math.min(Math.max(viewportHeight * 0.86, 430), 820));

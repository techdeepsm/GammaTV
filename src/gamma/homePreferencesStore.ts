// GammaTV home screen look on TV: hero style, poster size and focus effects.
// A zustand store so changes in Appearance settings show up on Home at once.
import {create} from 'zustand';
import {gammaStorage as mainStorage} from './storage';

export type HeroStyle = 'cinematic' | 'classic';
export type PosterSize = 'small' | 'medium' | 'large';
export type HomeLayout = 'spotlight' | 'carousel' | 'minimal' | 'bento' | 'immersive';

export const HOME_LAYOUTS: readonly {value: HomeLayout; label: string; description: string}[] = [
  {value: 'spotlight', label: 'Spotlight', description: 'A tall featured banner with the title, rating and Watch now'},
  {value: 'carousel', label: 'Carousel', description: 'Big rounded cards over a soft blurred backdrop'},
  {value: 'minimal', label: 'Minimal', description: 'A calm greeting, quick filters and a small featured card'},
  {value: 'bento', label: 'Bento', description: 'Featured picks laid out as a grid of tiles'},
  {value: 'immersive', label: 'Immersive', description: 'Full-screen artwork that follows what you pick'},
];

export type ScreensaverMinutes = 0 | 5 | 10 | 15;

export const SCREENSAVER_CHOICES: readonly {value: string; label: string; description: string}[] = [
  {value: '0', label: 'Off', description: 'Never show the screensaver'},
  {value: '5', label: 'After 5 minutes', description: 'Starts when the TV sits idle on a menu'},
  {value: '10', label: 'After 10 minutes', description: 'Starts when the TV sits idle on a menu'},
  {value: '15', label: 'After 15 minutes', description: 'Starts when the TV sits idle on a menu'},
];

const KEYS = {
  heroStyle: 'gamma.heroStyle',
  posterSize: 'gamma.posterSize',
  focusGlow: 'gamma.focusGlow',
  universalHome: 'gamma.universalHome',
  homeLayout: 'gamma.homeLayout',
  screensaverMinutes: 'gamma.screensaverMinutes',
} as const;

const readScreensaverMinutes = (): ScreensaverMinutes => {
  const value = Number(mainStorage.getString(KEYS.screensaverMinutes) ?? '10');
  return value === 0 || value === 5 || value === 15 ? value : 10;
};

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

const readHomeLayout = (): HomeLayout => {
  const value = mainStorage.getString(KEYS.homeLayout);
  return HOME_LAYOUTS.some(item => item.value === value) ? (value as HomeLayout) : 'spotlight';
};

interface HomePreferences {
  /** Which home screen design to show, on phone and TV. */
  homeLayout: HomeLayout;
  setHomeLayout: (layout: HomeLayout) => void;
  /** TV screensaver: minutes idle on a menu before it starts, 0 for off. */
  screensaverMinutes: ScreensaverMinutes;
  setScreensaverMinutes: (minutes: ScreensaverMinutes) => void;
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
  homeLayout: readHomeLayout(),
  setHomeLayout: homeLayout => {
    mainStorage.setString(KEYS.homeLayout, homeLayout);
    set({homeLayout});
  },
  screensaverMinutes: readScreensaverMinutes(),
  setScreensaverMinutes: screensaverMinutes => {
    mainStorage.setString(KEYS.screensaverMinutes, String(screensaverMinutes));
    set({screensaverMinutes});
  },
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

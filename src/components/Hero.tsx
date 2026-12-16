import {normalizeContentTags} from '../lib/contentTags';
import {fitArtworkSize} from '../lib/artworkLayout';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {settingsStorage} from '../lib/storage';
import {useIsFocused, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  useWindowDimensions,
  AppState,
  DeviceEventEmitter,
  Image,
  Platform,
  Pressable,
  UIManager,
  View,
  findNodeHandle,
} from 'react-native';
import {extractImageAccent} from '../lib/imageAccent';
import LinearGradient from 'react-native-linear-gradient';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {HomeStackParamList} from '../App';
import {
  useArtworkShape,
  useHeroMetadata,
  useHeroRotation,
} from '../lib/hooks/useHomePageData';
import {useBrowsingProvider} from '../lib/hooks/useVisibleProviders';
import useHeroStore from '../lib/zustand/herostore';
import useWatchListStore, {type WatchList} from '../lib/zustand/watchListStore';
import useNavigationPreferencesStore from '../lib/zustand/navigationPreferencesStore';
import {
  GAMMA_TV_FOCUS_TOP,
  GammaTVNavPills,
  gammaTVTabs,
  type GammaTVTab,
} from '../gamma/GammaTVNav';
import {wideBackdropFor} from '../gamma/wideBackdrop';
import LibraryCollectionDialog from './library/LibraryCollectionDialog';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isLightHex, mixHex} from '../theme/seeds';
import {resolveThemeBackground} from '../theme/backgrounds';
import useThemeStore from '../lib/zustand/themeStore';

// Color of the theme backdrop (M3ThemeProvider draws it full-screen with stops at
// 0, 0.45 and 1) at a given fraction of the screen height.
const backdropColorAt = (stops: readonly string[], t: number): string => {
  const lerp = (a: string, b: string, k: number) => {
    const pa = a.replace('#', ''),
      pb = b.replace('#', '');
    const ch = (i: number) =>
      Math.round(
        parseInt(pa.slice(i, i + 2), 16) * (1 - k) +
          parseInt(pb.slice(i, i + 2), 16) * k,
      )
        .toString(16)
        .padStart(2, '0');
    return `#${ch(0)}${ch(2)}${ch(4)}`;
  };
  const x = Math.min(1, Math.max(0, t));
  return x <= 0.45
    ? lerp(stops[0], stops[1], x / 0.45)
    : lerp(stops[1], stops[2], (x - 0.45) / 0.55);
};

import Button from './ui/Button';
import AppText from './ui/Text';
import {isTV} from '../lib/tv';
import {TVFocusable, TVFocusGuide} from './tv';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';

import HomeProviderSearch from './HomeProviderSearch';
import useGammaHomeStore, {
  cinematicHeroHeight,
} from '../gamma/homePreferencesStore';
import {useVisibleInstalledProviders} from '../lib/hooks/useVisibleProviders';
import {getBrandAccent} from '../gamma/brand';
import {
  GAMMA_GOLD,
  GammaClock,
  GammaEyebrow,
  GammaWordmark,
  GlassPill,
} from '../gamma/GammaHomeUI';
import GammaHeroLayout, {
  gammaLayoutHeroHeight,
} from '../gamma/GammaHeroLayouts';

interface HeroProps {
  externalControls?: boolean;
  isDrawerOpen: boolean;
  isVisible?: boolean;
  onOpenDrawer: () => void;
  /** GammaTV Minimal home: quick filters that jump to a row. */
  rowChips?: {title: string; index: number}[];
  onPickRow?: (index: number) => void;
}

const IMAGE_COLOR_FALLBACK = '#FFFFFF';

const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16) || 0;
  const g = Number.parseInt(full.slice(2, 4), 16) || 0;
  const b = Number.parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// Kept outside the component: React Compiler cannot compile a component whose
// try block contains conditional expressions.
const extractHeroAccentColor = async (
  imageUri: string,
): Promise<string | undefined> => {
  const accent = await extractImageAccent(
    imageUri,
    'shared-image-accent-v3:' + imageUri,
  );
  return accent ? mixHex(accent, '#FFFFFF', 0.72) : undefined;
};

export const HERO_HEIGHT = 460;
const HERO_CONTENT_BOTTOM = 22;
const MIN_POSTER_HEIGHT = 110;

const useAppActive = () => {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  return active;
};

export const HeroTopButton = React.forwardRef<
  View,
  {
    disabled?: boolean;
    filled?: boolean;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
    iconColor: string;
    label: string;
    onPress: () => void;
    nextFocusDown?: number | null;
    nextFocusLeft?: number | null;
    nextFocusRight?: number | null;
    nextFocusUp?: number | null;
    hasTVPreferredFocus?: boolean;
    onLayout?: (event: any) => void;
  }
>(
  (
    {
      disabled = false,
      filled = false,
      icon,
      iconColor,
      label,
      onPress,
      nextFocusDown,
      nextFocusLeft,
      nextFocusRight,
      nextFocusUp,
      hasTVPreferredFocus,
      onLayout,
    },
    ref,
  ) => {
    const focusBorderColor = useTVFocusBorderColor();

    if (isTV) {
      return (
        <TVFocusable
          ref={ref}
          onLayout={onLayout}
          accessibilityLabel={label}
          accessibilityRole="button"
          disabled={disabled}
          hasTVPreferredFocus={hasTVPreferredFocus}
          nextFocusDown={nextFocusDown}
          nextFocusLeft={nextFocusLeft}
          nextFocusRight={nextFocusRight}
          nextFocusUp={nextFocusUp}
          onPress={onPress}
          borderRadius={24}
          focusScale={1.18}
          focusBorderColor={focusBorderColor}
          style={{
            alignItems: 'center',
            backgroundColor: filled ? '#282828' : 'rgba(0, 0, 0, 0.45)',
            borderColor: filled ? '#404040' : 'rgba(255, 255, 255, 0.15)',
            borderRadius: 24,
            borderWidth: 1,
            height: 48,
            justifyContent: 'center',
            opacity: disabled ? 0 : 1,
            width: 48,
          }}>
          {({focused}) => (
            <MaterialCommunityIcons
              name={icon}
              size={28}
              color={filled ? '#FFFFFF' : focused ? '#FFFFFF' : iconColor}
            />
          )}
        </TVFocusable>
      );
    }

    return (
      <Pressable
        ref={ref as any}
        onLayout={onLayout}
        accessibilityLabel={label}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        android_ripple={{
          color: filled ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.18)',
          borderless: false,
        }}
        style={{
          backgroundColor: filled ? '#282828' : undefined,
          borderRadius: filled ? 24 : undefined,
          borderColor: filled ? '#404040' : undefined,
          borderWidth: filled ? 1 : 0,
          alignItems: 'center',
          height: 48,
          justifyContent: 'center',
          opacity: disabled ? 0 : 1,
          overflow: 'hidden',
          width: 48,
        }}>
        <MaterialCommunityIcons
          name={icon}
          size={filled ? 26 : 30}
          color={filled ? '#FFFFFF' : iconColor}
        />
      </Pressable>
    );
  },
);

const Hero = memo(
  ({
    isDrawerOpen,
    isVisible = true,
    externalControls = false,
    onOpenDrawer,
    rowChips,
    onPickRow,
  }: HeroProps) => {
    const colors = useM3Colors();
    const insets = useSafeAreaInsets();
    const [logoFailed, setLogoFailed] = useState(false);
    const [searchActive, setSearchActive] = useState(false);
    const [libraryItem, setLibraryItem] = useState<WatchList | null>(null);
    const [, setSearchButtonColor] = useState('#FFFFFF');
    const [loadedImageUri, setLoadedImageUri] = useState('');
    const [failedImageUri, setFailedImageUri] = useState('');
    const hamburgerRef = useRef<View>(null);
    const searchRef = useRef<View>(null);
    const watchNowRef = useRef<View>(null);

    const [hamburgerNode, setHamburgerNode] = useState<number | null>(null);
    const [searchNode, setSearchNode] = useState<number | null>(null);
    const [watchNowNode, setWatchNowNode] = useState<number | null>(null);

    const updateHamburgerNode = useCallback(() => {
      if (!isTV) return;
      if (hamburgerRef.current) {
        const handle = findNodeHandle(hamburgerRef.current);
        if (handle) setHamburgerNode(handle);
      }
    }, []);

    const updateSearchNode = useCallback(() => {
      if (!isTV) return;
      if (searchRef.current) {
        const handle = findNodeHandle(searchRef.current);
        if (handle) setSearchNode(handle);
      }
    }, []);

    const updateWatchNowNode = useCallback(() => {
      if (!isTV) return;
      if (watchNowRef.current) {
        const handle = findNodeHandle(watchNowRef.current);
        if (handle) setWatchNowNode(handle);
      }
    }, []);

    useEffect(() => {
      if (!isTV) return;
      const t = setTimeout(() => {
        updateHamburgerNode();
        updateSearchNode();
        updateWatchNowNode();
      }, 150);
      return () => clearTimeout(t);
    }, [
      updateHamburgerNode,
      updateSearchNode,
      updateWatchNowNode,
      isDrawerOpen,
    ]);

    const provider = useBrowsingProvider();
    const visibleProviders = useVisibleInstalledProviders();
    const universalHome = useGammaHomeStore(state => state.universalHome);
    const allProviders = universalHome && visibleProviders.length >= 2;
    const heroes = useHeroStore(state => state.heroes);
    const isFocused = useIsFocused();
    const appActive = useAppActive();
    const {
      post: hero,
      activeIndex,
      readyLinks,
      step,
    } = useHeroRotation(
      heroes,
      provider.value,
      searchActive ||
        !!libraryItem ||
        isDrawerOpen ||
        !isVisible ||
        !isFocused ||
        !appActive,
    );
    const navigation =
      useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
    const hideDownloadsTab = useNavigationPreferencesStore(
      state => state.hideDownloadsTab,
    );
    const tvTabs = useMemo(
      () => gammaTVTabs(hideDownloadsTab),
      [hideDownloadsTab],
    );
    const [tvNavNode, setTvNavNode] = useState<number | null>(null);
    const openTVTab = useCallback(
      (tab: GammaTVTab) => {
        if (tab === 'HomeStack') return;
        const roots: Record<GammaTVTab, string> = {
          HomeStack: 'Home',
          SearchStack: 'Search',
          WatchListStack: 'WatchList',
          DownloadsStack: 'Downloads',
          SettingsStack: 'Settings',
        };
        (navigation as any).navigate(tab, {screen: roots[tab]});
      },
      [navigation],
    );
    // Back on a scrolled TV home returns to the top; focus comes back here.
    useEffect(() => {
      if (!isTV) return;
      const sub = DeviceEventEmitter.addListener(GAMMA_TV_FOCUS_TOP, () => {
        const target = watchNowNode ?? tvNavNode;
        if (target) {
          UIManager.dispatchViewManagerCommand(target, 'requestTVFocus', []);
        }
      });
      return () => sub.remove();
    }, [tvNavNode, watchNowNode]);

    // Horizontal swipe changes the hero. The artwork follows the finger a
    // little, then springs back while the next hero fades in.
    const dragX = useSharedValue(0);
    const canSwipe = !isTV && readyLinks.length > 1;
    const swipeGesture = useMemo(
      () =>
        Gesture.Pan()
          .enabled(canSwipe)
          .activeOffsetX([-15, 15])
          .failOffsetY([-12, 12])
          .onUpdate(event => {
            dragX.set(event.translationX * 0.35);
          })
          .onEnd(event => {
            const passed =
              Math.abs(event.translationX) > 60 ||
              Math.abs(event.velocityX) > 600;
            if (passed) {
              runOnJS(step)(event.translationX < 0 ? 1 : -1);
            }
            dragX.set(withSpring(0, {damping: 20, stiffness: 220}));
          })
          .onFinalize(() => {
            if (dragX.get() !== 0) {
              dragX.set(withSpring(0, {damping: 20, stiffness: 220}));
            }
          }),
      [canSwipe, dragX, step],
    );
    const dragStyle = useAnimatedStyle(() => ({
      opacity: 1 - Math.min(Math.abs(dragX.get()) / 300, 0.35),
      transform: [{translateX: dragX.get()}],
    }));
    // GammaTV: on the All providers home each hero keeps its own provider.
    const heroProvider = hero?.provider || provider.value;
    const {data: heroData} = useHeroMetadata(hero?.link || '', heroProvider);

    const showHeroLibraryButton = useNavigationPreferencesStore(
      state => state.showHeroLibraryButton,
    );
    const showHamburgerMenu = useNavigationPreferencesStore(
      state => state.showHamburgerMenu ?? true,
    );
    const disableDrawer = useNavigationPreferencesStore(state =>
      Boolean(state.disableDrawer),
    );
    const showMenuButton = showHamburgerMenu && (isTV || !disableDrawer);
    const effectiveHamburgerNode = showMenuButton ? hamburgerNode : null;
    const topFocusNode = effectiveHamburgerNode ?? searchNode ?? undefined;
    const inLibrary = useWatchListStore(
      state =>
        showHeroLibraryButton &&
        state.watchList.some(item => item.link === hero?.link),
    );

    const toggleLibrary = () => {
      if (!hero?.link || !heroProvider) {
        return;
      }
      if (settingsStorage.isHapticFeedbackEnabled()) {
        ReactNativeHapticFeedback.trigger('effectTick', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
      }
      const item = {
        title: heroData?.title || hero.title,
        poster: heroData?.poster || heroData?.image || hero.image || '',
        link: hero.link,
        provider: heroProvider,
      };
      const {collections, removeItem, setItemCollections} =
        useWatchListStore.getState();
      if (collections.length !== 1) {
        setLibraryItem(item);
      } else if (inLibrary) {
        removeItem(item.link);
      } else {
        setItemCollections(item, [collections[0].id]);
      }
    };

    // GammaTV on TV: when the provider gives only a poster, try the title's
    // wide picture from its IMDb id, so the banner fills the screen.
    const wideBackdrop = isTV ? wideBackdropFor(heroData) : '';
    const imageSource = useMemo(
      () => ({
        uri:
          heroData?.background ||
          (wideBackdrop && failedImageUri !== wideBackdrop
            ? wideBackdrop
            : '') ||
          heroData?.image ||
          heroData?.poster ||
          hero?.image ||
          '',
      }),
      [hero?.image, heroData, wideBackdrop, failedImageUri],
    );
    const imageUri = imageSource.uri;
    // Posters and small images are shown blurred instead of stretched sharp.
    // The image is drawn once its size is known, so it never jumps from sharp
    // to blurred.
    const {
      ready: artworkReady,
      posterLike,
      aspectRatio,
    } = useArtworkShape(imageUri);
    const {width: viewportWidth, height: viewportHeight} =
      useWindowDimensions();
    // GammaTV: on TV the hero can be a tall, left-aligned "cinematic" banner.
    const heroStyle = useGammaHomeStore(state => state.heroStyle);
    const homeLayout = useGammaHomeStore(state => state.homeLayout);
    const cinematic =
      isTV && heroStyle === 'cinematic' && homeLayout === 'spotlight';
    const heroHeight = cinematic
      ? cinematicHeroHeight(viewportHeight)
      : HERO_HEIGHT;
    const layoutHeight = gammaLayoutHeroHeight(
      homeLayout,
      viewportWidth,
      viewportHeight,
      insets.top,
    );
    const backgroundStyle = useThemeStore(state => state.backgroundStyle);
    // The title block waits for the same measurement, so it appears once at
    // its final size instead of shrinking when poster mode kicks in.
    const textReady = !imageUri || failedImageUri === imageUri || artworkReady;
    // The poster fills the space between the top buttons and the title block.
    // It is left out when that space is too small to show it well.
    const [contentHeight, setContentHeight] = useState(0);
    // Poster mode also uses a smaller logo and title to leave it more room.
    // Cinematic: the poster stands on the right, beside the text block.
    const posterTop = insets.top + (cinematic ? 40 : 8);
    const posterBottom = cinematic
      ? 56
      : HERO_CONTENT_BOTTOM + contentHeight + 10;
    const posterSize = fitArtworkSize(
      aspectRatio ?? 2 / 3,
      cinematic ? viewportWidth * 0.36 : viewportWidth - 48,
      Math.max(0, heroHeight - posterTop - posterBottom),
    );
    // GammaTV cinematic: a poster with no wide picture fills the right side
    // of the banner instead of standing in it as a small card.
    const cinematicPanel =
      cinematic && posterLike && artworkReady && failedImageUri !== imageUri;
    const showPoster =
      !cinematicPanel &&
      posterLike &&
      failedImageUri !== imageUri &&
      contentHeight > 0 &&
      heroHeight - posterTop - posterBottom >= MIN_POSTER_HEIGHT;

    useEffect(() => {
      setSearchButtonColor(IMAGE_COLOR_FALLBACK);
    }, [hero?.link]);

    useEffect(() => {
      setLogoFailed(false);
    }, [heroData?.logo]);

    const updateSearchButtonColor = useCallback(
      () => setLoadedImageUri(imageUri || ''),
      [imageUri],
    );
    useEffect(() => {
      if (
        !isVisible ||
        isDrawerOpen ||
        !isFocused ||
        !appActive ||
        !imageUri ||
        loadedImageUri !== imageUri
      )
        return;
      let cancelled = false;
      extractHeroAccentColor(imageUri).then(accent => {
        if (!cancelled && accent) setSearchButtonColor(accent);
      });
      return () => {
        cancelled = true;
      };
    }, [
      imageUri,
      loadedImageUri,
      isVisible,
      isDrawerOpen,
      isFocused,
      appActive,
    ]);
    const genres = useMemo(
      // Poster mode keeps genres to one short row to leave the poster room.
      () =>
        normalizeContentTags(heroData?.genre || heroData?.tags || []).slice(
          0,
          posterLike ? 2 : 3,
        ),
      [heroData, posterLike],
    );
    const openDetails = useCallback(() => {
      if (!hero?.link) {
        return;
      }
      navigation.navigate('Info', {
        link: hero.link,
        provider: heroProvider,
        poster: heroData?.poster || heroData?.image || heroData?.background,
      });
    }, [hero, heroData, navigation, heroProvider]);

    const isLight = isLightHex(colors.background);
    // The hero must fade into whatever the active background shows right below it,
    // including gradient presets, in both light and dark mode.
    const themeBackground = resolveThemeBackground(
      backgroundStyle,
      isLight ? 'light' : 'dark',
    );
    const fadeColor = themeBackground.gradientColors
      ? backdropColorAt(
          themeBackground.gradientColors,
          heroHeight / Math.max(1, viewportHeight),
        )
      : colors.background;
    const gradientColors = isLight
      ? [
          'rgba(0,0,0,0.22)',
          'rgba(0,0,0,0)',
          hexToRgba(fadeColor, 0),
          hexToRgba(fadeColor, 0.78),
          fadeColor,
        ]
      : [
          'rgba(10,16,34,0.55)',
          'rgba(10,16,34,0)',
          'rgba(10,16,34,0)',
          hexToRgba(fadeColor, 0.85),
          fadeColor,
        ];
    const gradientLocations = isLight
      ? [0, 0.24, 0.56, 0.82, 1]
      : [0, 0.22, 0.45, 0.8, 1];
    // GammaTV premium home: one quiet line under the title.
    const metaColor =
      isLight && !cinematic ? colors.onSurfaceVariant : 'rgba(255,255,255,0.8)';
    const kind = /series|show|tv/i.test(String(heroData?.type || ''))
      ? 'Series'
      : /movie|film/i.test(String(heroData?.type || ''))
        ? 'Movie'
        : '';
    const metaParts = [kind, ...genres].filter(Boolean);
    const heroSourceName = allProviders
      ? visibleProviders.find(item => item.value === heroProvider)?.display_name
      : undefined;
    const eyebrow = heroSourceName
      ? `Featured on ${heroSourceName}`
      : 'Featured';

    // GammaTV: the logo bar and the Watch now row are shared by every home layout.
    const topBarChildren = (
      <>
        <GammaWordmark size={isTV ? 20 : 18} />
        {isTV ? (
          // The section menu, as in the approved TV home: it sits in the
          // banner and scrolls away with it, so it never stays on screen.
          <GammaTVNavPills
            tabs={tvTabs}
            active="HomeStack"
            onSelect={openTVTab}
            nextFocusDown={watchNowNode}
            onActiveHandle={setTvNavNode}
            preferActive={!isDrawerOpen && !showMenuButton}
          />
        ) : null}
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: isTV ? 14 : 8,
          }}>
          {showMenuButton ? (
            <GlassPill
              ref={hamburgerRef}
              onLayout={updateHamburgerNode}
              icon="view-grid-outline"
              trailingIcon="chevron-down"
              label={
                allProviders
                  ? isTV
                    ? 'All providers'
                    : 'All'
                  : provider.display_name
              }
              accessibilityLabel="Choose provider"
              disabled={isDrawerOpen}
              hasTVPreferredFocus={isTV && !isDrawerOpen}
              nextFocusRight={searchNode ?? undefined}
              nextFocusDown={watchNowNode ?? undefined}
              nextFocusUp={effectiveHamburgerNode ?? undefined}
              onPress={onOpenDrawer}
            />
          ) : null}
          {isTV ? null : (
            // On TV the menu's Search takes this place.
            <GlassPill
              ref={searchRef}
              onLayout={updateSearchNode}
              icon="magnify"
              accessibilityLabel={`Search in ${provider.display_name}`}
              nextFocusLeft={effectiveHamburgerNode ?? undefined}
              nextFocusRight={searchNode ?? undefined}
              nextFocusDown={watchNowNode ?? undefined}
              nextFocusUp={searchNode ?? undefined}
              onPress={() => setSearchActive(true)}
            />
          )}
          {isTV ? (
            <GammaClock active={isVisible && isFocused && appActive} />
          ) : null}
        </View>
      </>
    );
    const actionRow = (
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: cinematic ? 12 : 10,
          justifyContent: homeLayout === 'carousel' ? 'center' : 'flex-start',
          marginTop:
            homeLayout !== 'spotlight'
              ? 0
              : cinematic
                ? 22
                : posterLike
                  ? 12
                  : 16,
          width: '100%',
        }}>
        {Platform.OS === 'ios' && !isTV ? (
          <Pressable
            ref={watchNowRef as any}
            onLayout={updateWatchNowNode}
            accessibilityRole="button"
            accessibilityLabel="Watch now"
            onPress={openDetails}>
            {({pressed}) => (
              <View
                style={{
                  height: 48,
                  borderRadius: 24,
                  paddingHorizontal: 22,
                  backgroundColor: pressed ? '#3A3A3A' : '#282828',
                  borderColor: '#404040',
                  borderWidth: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}>
                <MaterialCommunityIcons name="play" size={18} color="#FFFFFF" />
                <AppText
                  role="labelLarge"
                  style={{color: '#FFFFFF', fontWeight: '700'}}>
                  Watch now
                </AppText>
              </View>
            )}
          </Pressable>
        ) : (
          <Button
            ref={watchNowRef}
            onLayout={updateWatchNowNode}
            variant="white"
            containerColor="#FFFFFF"
            contentColor="#0A1022"
            nextFocusUp={topFocusNode}
            onPress={openDetails}>
            Watch now
          </Button>
        )}
        {showHeroLibraryButton && (
          <GlassPill
            icon={inLibrary ? 'check' : 'plus'}
            label={inLibrary ? 'Saved' : 'My list'}
            height={isTV ? 48 : 44}
            accessibilityLabel={
              inLibrary ? 'Saved to Library' : 'Add to Library'
            }
            onPress={toggleLibrary}
            nextFocusLeft={watchNowNode}
            nextFocusUp={topFocusNode}
          />
        )}
        {(cinematic || (isTV && homeLayout !== 'spotlight')) &&
        readyLinks.length > 1 ? (
          // TV has no swipe, so the next hero is one button away.
          <GlassPill
            icon="chevron-right"
            height={48}
            accessibilityLabel="Next featured title"
            onPress={() => step(1)}
            nextFocusUp={topFocusNode}
          />
        ) : null}
      </View>
    );

    if (homeLayout !== 'spotlight') {
      return (
        <>
          <GammaHeroLayout
            layout={homeLayout}
            externalControls={!!externalControls}
            topBar={
              <TVFocusGuide
                trapFocusUp={true}
                style={{
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  zIndex: 30,
                }}>
                {topBarChildren}
              </TVFocusGuide>
            }
            actions={actionRow}
            hero={hero}
            heroes={heroes}
            readyLinks={readyLinks}
            activeIndex={activeIndex}
            onStep={step}
            imageUri={failedImageUri === imageUri ? '' : imageUri}
            posterUri={heroData?.poster || heroData?.image || hero?.image || ''}
            logoUri={logoFailed ? undefined : heroData?.logo}
            onLogoError={() => setLogoFailed(true)}
            title={heroData?.title || hero?.title || ''}
            rating={
              heroData?.rating ? String(heroData.rating).slice(0, 4) : undefined
            }
            metaParts={metaParts}
            synopsis={heroData?.synopsis}
            eyebrow={eyebrow}
            providerValue={provider.value}
            onOpenDetails={openDetails}
            rowChips={rowChips}
            onPickRow={onPickRow}
            height={layoutHeight}
            fadeColor={fadeColor}
            swipeGesture={swipeGesture}
          />
          {libraryItem && (
            <LibraryCollectionDialog
              visible
              item={libraryItem}
              onClose={() => setLibraryItem(null)}
            />
          )}
          {!externalControls && (
            <HomeProviderSearch
              searchActive={searchActive}
              setSearchActive={setSearchActive}
            />
          )}
        </>
      );
    }

    return (
      <GestureDetector gesture={swipeGesture}>
        <View
          style={{
            backgroundColor: fadeColor,
            height: heroHeight,
            overflow: 'hidden',
          }}>
          <Animated.View style={[{position: 'absolute', inset: 0}, dragStyle]}>
            {!imageUri || failedImageUri === imageUri ? (
              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surfaceContainer,
                }}
              />
            ) : !artworkReady ? null : (
              <Animated.View
                key={`hero-image-${imageUri}-${posterLike ? 'blur' : 'sharp'}`}
                entering={FadeIn.duration(400)}
                style={{flex: 1}}>
                <Image
                  source={imageSource}
                  onLoad={updateSearchButtonColor}
                  onError={() => {
                    setFailedImageUri(imageUri);
                  }}
                  resizeMode="cover"
                  resizeMethod="resize"
                  blurRadius={posterLike ? 20 : 0}
                  style={{
                    flex: 1,
                    opacity: posterLike ? 0.55 : 1,
                    width: '100%',
                  }}
                />
              </Animated.View>
            )}
          </Animated.View>

          {cinematicPanel ? (
            <Animated.View
              key={`panel-${imageUri}`}
              entering={FadeIn.duration(450)}
              pointerEvents="none"
              style={[
                {
                  bottom: 0,
                  position: 'absolute',
                  right: 0,
                  top: 0,
                  width: viewportWidth * 0.58,
                },
                dragStyle,
              ]}>
              <Image
                source={imageSource}
                resizeMode="cover"
                resizeMethod="resize"
                style={{height: '100%', width: '100%'}}
              />
              <LinearGradient
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                colors={['rgba(0,0,0,0.9)', 'rgba(0,0,0,0)']}
                locations={[0, 0.35]}
                style={{position: 'absolute', inset: 0}}
              />
            </Animated.View>
          ) : null}
          <LinearGradient
            colors={gradientColors}
            locations={gradientLocations}
            style={{position: 'absolute', inset: 0}}
          />
          {cinematic ? (
            // Darkens the left side so the title and synopsis stay readable.
            <LinearGradient
              pointerEvents="none"
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              colors={['rgba(0,0,0,0.88)', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']}
              locations={[0, 0.42, 0.78]}
              style={{position: 'absolute', inset: 0}}
            />
          ) : null}
          {showPoster ? (
            // The sharp poster sits over its blurred copy, between the top
            // buttons and the title block, never behind the text.
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  alignItems: 'center',
                  justifyContent: 'center',
                  bottom: posterBottom,
                  left: cinematic ? viewportWidth * 0.58 : 0,
                  position: 'absolute',
                  right: cinematic ? 48 : 0,
                  top: posterTop,
                },
                dragStyle,
              ]}>
              <Animated.View
                key={`poster-${imageUri}`}
                entering={FadeIn.duration(450)}
                style={{
                  width: posterSize.width,
                  height: posterSize.height,
                  borderRadius: 12,
                  elevation: 12,
                  overflow: 'hidden',
                }}>
                <Image
                  source={imageSource}
                  resizeMode="contain"
                  resizeMethod="resize"
                  style={{height: '100%', width: '100%'}}
                />
              </Animated.View>
            </Animated.View>
          ) : null}

          {!externalControls && (
            <TVFocusGuide
              trapFocusUp={true}
              style={{
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'space-between',
                left: isTV ? 40 : 16,
                position: 'absolute',
                right: isTV ? 40 : 16,
                top: insets.top + (isTV ? 22 : 10),
                zIndex: 30,
              }}>
              {topBarChildren}
            </TVFocusGuide>
          )}

          <Animated.View
            entering={FadeInDown.delay(100)
              .springify()
              .damping(18)
              .stiffness(180)}
            onLayout={event =>
              setContentHeight(event.nativeEvent.layout.height)
            }
            style={
              cinematic
                ? {
                    alignItems: 'flex-start',
                    bottom: 44,
                    left: 56,
                    position: 'absolute',
                    right: viewportWidth * 0.44,
                  }
                : {
                    alignItems: 'flex-start',
                    bottom: HERO_CONTENT_BOTTOM + 14,
                    left: 20,
                    position: 'absolute',
                    right: 20,
                  }
            }>
            {textReady ? (
              <Animated.View
                key={hero?.link || 'empty'}
                entering={FadeIn.duration(350)}
                style={{alignItems: 'flex-start', width: '100%'}}>
                <View style={{marginBottom: cinematic ? 12 : 8}}>
                  <GammaEyebrow text={eyebrow} size={cinematic ? 13 : 12} />
                </View>
                {heroData?.logo && !logoFailed ? (
                  <Image
                    source={{uri: heroData.logo}}
                    onError={() => setLogoFailed(true)}
                    resizeMode="contain"
                    resizeMethod="resize"
                    style={
                      cinematic
                        ? {height: 96, width: 300}
                        : posterLike
                          ? {height: 56, width: 200}
                          : {height: 84, width: 250}
                    }
                  />
                ) : heroData?.title || hero?.title ? (
                  <AppText
                    numberOfLines={cinematic ? 2 : posterLike ? 1 : 2}
                    role={
                      cinematic
                        ? 'displaySmallEmphasized'
                        : posterLike
                          ? 'titleLargeEmphasized'
                          : 'headlineLargeEmphasized'
                    }
                    style={{
                      color:
                        isLight && !cinematic ? colors.onBackground : '#FFFFFF',
                      letterSpacing: -0.5,
                      maxWidth: cinematic ? 620 : 340,
                      textAlign: 'left',
                    }}>
                    {heroData?.title || hero?.title}
                  </AppText>
                ) : null}

                {metaParts.length > 0 || heroData?.rating ? (
                  <View
                    style={{
                      alignItems: 'center',
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      marginTop: cinematic ? 12 : posterLike ? 6 : 10,
                    }}>
                    {heroData?.rating ? (
                      <AppText
                        role={
                          cinematic
                            ? 'labelLargeEmphasized'
                            : 'labelMediumEmphasized'
                        }
                        style={{color: GAMMA_GOLD, fontWeight: '800'}}>
                        {`★ ${String(heroData.rating).slice(0, 4)}`}
                        {metaParts.length > 0 ? (
                          <AppText
                            role={cinematic ? 'labelLarge' : 'labelMedium'}
                            style={{color: metaColor}}>
                            {'  ·  '}
                          </AppText>
                        ) : null}
                      </AppText>
                    ) : null}
                    {metaParts.length > 0 ? (
                      <AppText
                        role={cinematic ? 'labelLarge' : 'labelMedium'}
                        numberOfLines={1}
                        style={{color: metaColor, flexShrink: 1}}>
                        {metaParts.join('  ·  ')}
                      </AppText>
                    ) : null}
                  </View>
                ) : null}
                {cinematic && heroData?.synopsis ? (
                  <AppText
                    role="bodyLarge"
                    numberOfLines={3}
                    style={{
                      color: 'rgba(255,255,255,0.86)',
                      marginTop: 14,
                      maxWidth: 640,
                    }}>
                    {heroData.synopsis.trim()}
                  </AppText>
                ) : null}
              </Animated.View>
            ) : null}

            {actionRow}
          </Animated.View>
          {/* The dots sit below the title block so they never take space from
            the poster. */}
          {readyLinks.length > 1 ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                ...(cinematic ? {left: 56} : {alignSelf: 'center' as const}),
                bottom: cinematic ? 18 : 12,
                flexDirection: 'row',
                gap: 5,
                position: 'absolute',
              }}>
              {heroes.map((post, index) =>
                readyLinks.includes(post.link) ? (
                  <View
                    key={post.link}
                    style={{
                      backgroundColor:
                        index === activeIndex
                          ? getBrandAccent()
                          : isLight && !cinematic
                            ? 'rgba(0,0,0,0.28)'
                            : 'rgba(255,255,255,0.35)',
                      borderRadius: 2,
                      height: 4,
                      width: index === activeIndex ? 22 : 6,
                    }}
                  />
                ) : null,
              )}
            </View>
          ) : null}

          {libraryItem && (
            <LibraryCollectionDialog
              visible
              item={libraryItem}
              onClose={() => setLibraryItem(null)}
            />
          )}

          {/* Full-screen Search Overlay with Auto-completion Suggestions */}
          {!externalControls && (
            <HomeProviderSearch
              searchActive={searchActive}
              setSearchActive={setSearchActive}
            />
          )}
        </View>
      </GestureDetector>
    );
  },
);

Hero.displayName = 'Hero';

export default Hero;

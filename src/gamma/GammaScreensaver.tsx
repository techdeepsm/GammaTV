// GammaTV ambient screensaver for TV. After the TV sits idle on a menu, it
// fades through backdrops from Continue watching and My list with a large
// clock. It never starts during playback. Any button goes back to where you
// were.
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Animated, AppState, BackHandler, Image, StyleSheet, Text, UIManager, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {TVFocusable} from '../components/tv';
import useContinueWatchingStore from '../lib/zustand/continueWatchingStore';
import useWatchListStore from '../lib/zustand/watchListStore';
import useTVNavigationStore from '../lib/zustand/tvNavigationStore';
import useGammaHomeStore from './homePreferencesStore';
import {GammaWordmark, GAMMA_SKY, GAMMA_GOLD} from './GammaHomeUI';
import {formatClock} from './playerPreferences';

export interface ScreensaverSlide {
  image: string;
  title: string;
  source: 'Continue watching' | 'My list';
}

const SLIDE_MS = 14_000;
const CHECK_MS = 15_000;
/** Remote events that are key presses, not focus changes. */
const KEY_EVENTS = new Set([
  'up', 'down', 'left', 'right', 'select', 'longSelect', 'playPause', 'play', 'pause',
  'rewind', 'fastForward', 'menu', 'back', 'swipeUp', 'swipeDown', 'swipeLeft', 'swipeRight',
]);

/** Backdrops to show, newest first, each title once. */
export function buildScreensaverSlides(
  continueItems: {title: string; background?: string; poster?: string; updatedAt?: number}[],
  listItems: {title: string; poster: string; updatedAt?: number}[],
  max = 12,
): ScreensaverSlide[] {
  const seen = new Set<string>();
  const slides: ScreensaverSlide[] = [];
  const recent = [...continueItems].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  for (const item of recent) {
    const image = item.background || item.poster;
    const key = item.title.trim().toLowerCase();
    if (!image || seen.has(key)) continue;
    seen.add(key);
    slides.push({image, title: item.title, source: 'Continue watching'});
  }
  const list = [...listItems].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  for (const item of list) {
    const key = item.title.trim().toLowerCase();
    if (!item.poster || seen.has(key)) continue;
    seen.add(key);
    slides.push({image: item.poster, title: item.title, source: 'My list'});
  }
  return slides.slice(0, max);
}

const formatDate = (date: Date) => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]}`;
};

function ScreensaverView({slides, onWake}: {slides: ScreensaverSlide[]; onWake: () => void}) {
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(clock);
  }, []);

  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, {toValue: 1, duration: 1400, useNativeDriver: true}).start();
    if (slides.length < 2) return;
    const timer = setTimeout(() => setIndex(i => (i + 1) % slides.length), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, slides.length, fade]);

  const slide = slides[index];
  return (
    <View style={[StyleSheet.absoluteFill, styles.root]}>
      {slide ? (
        <Animated.View style={[StyleSheet.absoluteFill, {opacity: fade}]}>
          <Image source={{uri: slide.image}} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={slide.source === 'My list' ? 2 : 0} />
        </Animated.View>
      ) : null}
      <LinearGradient
        colors={['rgba(5,8,18,0.15)', 'rgba(5,8,18,0.35)', 'rgba(5,8,18,0.92)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <TVFocusable
        onPress={onWake}
        hasTVPreferredFocus
        registerScreenFocus={false}
        showFocusBorder={false}
        focusScale={1}
        style={StyleSheet.absoluteFill}>
        <View style={StyleSheet.absoluteFill} />
      </TVFocusable>
      <Text style={styles.hint}>Press any button to go back</Text>
      <View style={styles.logo} pointerEvents="none">
        <GammaWordmark size={16} />
      </View>
      <View style={styles.clockBox} pointerEvents="none">
        <Text style={styles.clock}>{formatClock(now)}</Text>
        <Text style={styles.date}>{formatDate(now)}</Text>
      </View>
      {slide ? (
        <View style={styles.titleBox} pointerEvents="none">
          <Text style={styles.eyebrow}>{slide.source.toUpperCase()}</Text>
          <Text style={styles.title} numberOfLines={2}>
            {slide.title}
          </Text>
          {slides.length > 1 ? (
            <View style={styles.dots}>
              {slides.slice(0, 8).map((s, i) => (
                <View key={`${s.title}-${i}`} style={[styles.dot, i === index % 8 && styles.dotActive]} />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export default function GammaScreensaver({currentRoute}: {currentRoute: () => string | undefined}) {
  const minutes = useGammaHomeStore(state => state.screensaverMinutes);
  const [slides, setSlides] = useState<ScreensaverSlide[] | null>(null);
  const lastActivity = useRef(Date.now());
  const savedFocus = useRef<number | null>(null);
  const visible = slides !== null;
  const visibleRef = useRef(false);
  visibleRef.current = visible;

  const wake = useCallback(() => {
    if (!visibleRef.current) return;
    visibleRef.current = false;
    lastActivity.current = Date.now();
    setSlides(null);
    const handle = savedFocus.current;
    savedFocus.current = null;
    if (handle) {
      setTimeout(() => {
        try {
          UIManager.dispatchViewManagerCommand(handle, 'requestTVFocus', []);
        } catch {
          // The view is gone; Android picks a focus target itself.
        }
      }, 60);
    }
  }, []);

  // Any remote press counts as activity, and wakes the screensaver.
  useEffect(() => {
    const handler = (require('react-native') as {TVEventHandler?: {addListener?: (cb: (evt: {eventType?: string}) => void) => {remove: () => void}}}).TVEventHandler;
    if (!handler?.addListener) return;
    const subscription = handler.addListener(evt => {
      lastActivity.current = Date.now();
      if (visibleRef.current && evt?.eventType && KEY_EVENTS.has(evt.eventType)) wake();
    });
    return () => subscription.remove();
  }, [wake]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      wake();
      return true;
    });
    return () => sub.remove();
  }, [visible, wake]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') lastActivity.current = Date.now();
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!minutes) {
      if (visibleRef.current) wake();
      return;
    }
    lastActivity.current = Date.now();
    const timer = setInterval(() => {
      if (visibleRef.current || AppState.currentState !== 'active') return;
      if (Date.now() - lastActivity.current < minutes * 60_000) return;
      const route = currentRoute();
      if (!route || route === 'Player') {
        lastActivity.current = Date.now();
        return;
      }
      savedFocus.current = useTVNavigationStore.getState().activeScreenFocusHandle;
      setSlides(
        buildScreensaverSlides(
          useContinueWatchingStore.getState().items,
          useWatchListStore.getState().watchList,
        ),
      );
    }, CHECK_MS);
    return () => clearInterval(timer);
  }, [minutes, wake, currentRoute]);

  if (!slides) return null;
  return <ScreensaverView slides={slides} onWake={wake} />;
}

const styles = StyleSheet.create({
  root: {backgroundColor: '#05081A', zIndex: 1000, elevation: 1000},
  hint: {position: 'absolute', top: 28, left: 48, color: 'rgba(255,255,255,0.5)', fontSize: 13},
  logo: {position: 'absolute', top: 24, right: 48, opacity: 0.8},
  clockBox: {position: 'absolute', left: 48, bottom: 44},
  clock: {color: '#fff', fontSize: 96, fontWeight: '600', letterSpacing: -3, lineHeight: 104},
  date: {color: 'rgba(255,255,255,0.8)', fontSize: 20, marginTop: 4},
  titleBox: {position: 'absolute', right: 48, bottom: 48, width: 380, alignItems: 'flex-end'},
  eyebrow: {color: GAMMA_SKY, fontSize: 12, fontWeight: '700', letterSpacing: 1.6},
  title: {color: '#fff', fontSize: 28, fontWeight: '700', marginTop: 6, textAlign: 'right'},
  dots: {flexDirection: 'row', marginTop: 14},
  dot: {width: 7, height: 7, borderRadius: 4, marginLeft: 6, backgroundColor: 'rgba(255,255,255,0.35)'},
  dotActive: {width: 22, backgroundColor: GAMMA_GOLD},
});

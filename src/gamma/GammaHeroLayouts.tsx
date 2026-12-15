// GammaTV home layouts other than Spotlight: Carousel, Minimal, Bento and
// Immersive. Hero.tsx keeps the data (featured titles, details, rotation, the
// logo bar and the Watch now row) and hands it here to be laid out.
import React, {useEffect, useMemo} from 'react';
import {Image, ScrollView, Text, View, useWindowDimensions} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {FadeIn} from 'react-native-reanimated';
import {GestureDetector, type GestureType} from 'react-native-gesture-handler';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {HomeStackParamList} from '../App';
import type {Post} from '../lib/providers/types';
import {TVFocusable} from '../components/tv';
import AppText from '../components/ui/Text';
import {isTV} from '../lib/tv/constants';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';
import {getBrandAccent} from './brand';
import {GAMMA_GOLD, GammaEyebrow, GLASS, GlassPill} from './GammaHomeUI';
import type {HomeLayout} from './homePreferencesStore';
import useGammaFocusedPostStore from './focusedPostStore';

const clamp = (value: number, min: number, max: number) =>
  Math.round(Math.min(Math.max(value, min), max));

/**
 * Height of the featured area for a layout, or undefined where it sizes
 * itself (Minimal and Bento).
 */
export const gammaLayoutHeroHeight = (
  layout: HomeLayout,
  width: number,
  height: number,
  topInset: number,
): number | undefined => {
  switch (layout) {
    case 'carousel':
      return isTV
        ? clamp(height * 0.86, 430, 820)
        : Math.round(topInset + 60 + width * 0.72 * 1.25 + 170);
    case 'immersive':
      return isTV ? clamp(height * 0.8, 420, 780) : clamp(height * 0.74, 520, 760);
    default:
      return undefined;
  }
};

/** Greeting for the Minimal home, by time of day. */
export const minimalGreeting = (date = new Date()) => {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "What's on this morning";
  if (hour >= 12 && hour < 17) return "What's on this afternoon";
  return "What's on tonight";
};

type Props = {
  layout: HomeLayout;
  externalControls: boolean;
  topBar: React.ReactNode;
  actions: React.ReactNode;
  hero?: Post;
  heroes: Post[];
  readyLinks: string[];
  activeIndex: number;
  onStep: (direction: 1 | -1) => void;
  imageUri: string;
  posterUri: string;
  logoUri?: string;
  onLogoError: () => void;
  title: string;
  rating?: string;
  metaParts: string[];
  synopsis?: string;
  eyebrow: string;
  providerValue: string;
  onOpenDetails: () => void;
  rowChips?: {title: string; index: number}[];
  onPickRow?: (index: number) => void;
  height?: number;
  fadeColor: string;
  swipeGesture: GestureType;
};

const SIDE = isTV ? 56 : 16;

const Title = ({
  logoUri,
  onLogoError,
  title,
  size,
  center,
}: {
  logoUri?: string;
  onLogoError: () => void;
  title: string;
  size: 'large' | 'medium' | 'small';
  center?: boolean;
}) => {
  if (logoUri) {
    const box =
      size === 'large'
        ? isTV
          ? {height: 96, width: 320}
          : {height: 76, width: 240}
        : size === 'medium'
          ? isTV
            ? {height: 72, width: 260}
            : {height: 56, width: 200}
          : {height: 44, width: 170};
    return (
      <Image
        source={{uri: logoUri}}
        onError={onLogoError}
        resizeMode="contain"
        resizeMethod="resize"
        style={[box, center ? {alignSelf: 'center'} : null]}
      />
    );
  }
  if (!title) return null;
  return (
    <AppText
      numberOfLines={2}
      role={
        size === 'large'
          ? isTV
            ? 'displaySmallEmphasized'
            : 'headlineLargeEmphasized'
          : size === 'medium'
            ? 'headlineLargeEmphasized'
            : 'titleLargeEmphasized'
      }
      style={{
        color: '#FFFFFF',
        letterSpacing: -0.5,
        maxWidth: isTV ? 640 : 340,
        textAlign: center ? 'center' : 'left',
      }}>
      {title}
    </AppText>
  );
};

const Meta = ({
  rating,
  metaParts,
  center,
}: {
  rating?: string;
  metaParts: string[];
  center?: boolean;
}) =>
  rating || metaParts.length > 0 ? (
    <View
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: center ? 'center' : 'flex-start',
        marginTop: 8,
      }}>
      {rating ? (
        <Text style={{color: GAMMA_GOLD, fontSize: isTV ? 15 : 13, fontWeight: '800'}}>
          {`★ ${rating}`}
          {metaParts.length > 0 ? (
            <Text style={{color: 'rgba(255,255,255,0.8)', fontWeight: '600'}}>{'  ·  '}</Text>
          ) : null}
        </Text>
      ) : null}
      {metaParts.length > 0 ? (
        <Text
          numberOfLines={1}
          style={{
            color: 'rgba(255,255,255,0.8)',
            flexShrink: 1,
            fontSize: isTV ? 15 : 13,
            fontWeight: '600',
          }}>
          {metaParts.join('  ·  ')}
        </Text>
      ) : null}
    </View>
  ) : null;

const Dots = ({
  heroes,
  readyLinks,
  activeIndex,
  center,
}: {
  heroes: Post[];
  readyLinks: string[];
  activeIndex: number;
  center?: boolean;
}) =>
  readyLinks.length > 1 ? (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        alignSelf: center ? 'center' : 'flex-start',
        flexDirection: 'row',
        gap: 5,
        marginTop: 14,
      }}>
      {heroes.map((post, index) =>
        readyLinks.includes(post.link) ? (
          <View
            key={post.link}
            style={{
              backgroundColor:
                index === activeIndex ? getBrandAccent() : 'rgba(255,255,255,0.35)',
              borderRadius: 2,
              height: 4,
              width: index === activeIndex ? 22 : 6,
            }}
          />
        ) : null,
      )}
    </View>
  ) : null;

/** The logo bar: in the flow of the page, or room for iOS's own floating bar. */
const TopBarSlot = ({
  topBar,
  externalControls,
}: {
  topBar: React.ReactNode;
  externalControls: boolean;
}) => {
  const insets = useSafeAreaInsets();
  if (externalControls) {
    return <View style={{height: insets.top + 56}} />;
  }
  return (
    <View
      style={{
        paddingBottom: isTV ? 18 : 12,
        paddingHorizontal: SIDE,
        paddingTop: insets.top + (isTV ? 24 : 10),
        zIndex: 30,
      }}>
      {topBar}
    </View>
  );
};

/** A small picture tile that opens its title's details. */
const PostTile = ({
  post,
  providerValue,
  width,
  height,
  radius = 18,
}: {
  post: Post;
  providerValue: string;
  width?: number;
  height: number;
  radius?: number;
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const focusBorderColor = useTVFocusBorderColor();
  return (
    <TVFocusable
      accessibilityRole="button"
      accessibilityLabel={post.title}
      borderRadius={radius}
      focusScale={1.04}
      focusBorderColor={focusBorderColor}
      onFocus={() => {
        // Keeps the Immersive backdrop from showing a row poster here.
        useGammaFocusedPostStore.getState().setPost(null);
      }}
      onPress={() =>
        navigation.navigate('Info', {
          link: post.link,
          provider: post.provider || providerValue,
          poster: post.image,
        })
      }
      style={{
        ...GLASS,
        borderRadius: radius,
        flex: width ? undefined : 1,
        height,
        overflow: 'hidden',
        width,
      }}>
      {post.image ? (
        <Image
          source={{uri: post.image}}
          resizeMode="cover"
          resizeMethod="resize"
          style={{height: '100%', width: '100%'}}
        />
      ) : null}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(10,16,34,0)', 'rgba(10,16,34,0.9)']}
        locations={[0.45, 1]}
        style={{position: 'absolute', inset: 0}}
      />
      <Text
        numberOfLines={1}
        style={{
          bottom: 10,
          color: '#FFFFFF',
          fontSize: isTV ? 15 : 13,
          fontWeight: '800',
          left: 12,
          position: 'absolute',
          right: 12,
        }}>
        {post.title}
      </Text>
    </TVFocusable>
  );
};

const Carousel = (props: Props) => {
  const {width} = useWindowDimensions();
  const ready = props.heroes.filter(post => props.readyLinks.includes(post.link));
  const at = Math.max(0, ready.findIndex(post => post.link === props.hero?.link));
  const prev = ready.length > 1 ? ready[(at - 1 + ready.length) % ready.length] : undefined;
  const next = ready.length > 1 ? ready[(at + 1) % ready.length] : undefined;
  const cardWidth = Math.round(isTV ? width * 0.46 : width * 0.72);
  const cardHeight = Math.round(isTV ? cardWidth * (9 / 16) : cardWidth * 1.25);
  const cardUri = isTV ? props.imageUri || props.posterUri : props.posterUri || props.imageUri;
  const sideWidth = Math.round(cardWidth * 0.82);
  const sideHeight = Math.round(cardHeight * 0.82);
  const gap = isTV ? 28 : 14;
  const centerLeft = Math.round((width - cardWidth) / 2);
  const backdrop = props.imageUri || props.posterUri;

  const side = (post: Post | undefined, left: number, direction: 1 | -1) =>
    post ? (
      <TVFocusable
        key={post.link}
        disabled={isTV}
        accessibilityLabel={direction > 0 ? 'Next featured title' : 'Previous featured title'}
        onPress={() => props.onStep(direction)}
        borderRadius={20}
        style={{
          borderRadius: 20,
          height: sideHeight,
          left,
          opacity: 0.5,
          overflow: 'hidden',
          position: 'absolute',
          top: Math.round((cardHeight - sideHeight) / 2),
          width: sideWidth,
        }}>
        {post.image ? (
          <Image
            source={{uri: post.image}}
            resizeMode="cover"
            resizeMethod="resize"
            style={{height: '100%', width: '100%'}}
          />
        ) : null}
      </TVFocusable>
    ) : null;

  return (
    <GestureDetector gesture={props.swipeGesture}>
      <View style={{height: props.height, overflow: 'hidden'}}>
        {backdrop ? (
          <Animated.View
            key={'carousel-bg-' + backdrop}
            entering={FadeIn.duration(500)}
            style={{position: 'absolute', inset: 0}}>
            <Image
              source={{uri: backdrop}}
              resizeMode="cover"
              resizeMethod="resize"
              blurRadius={28}
              style={{height: '100%', opacity: 0.6, width: '100%'}}
            />
          </Animated.View>
        ) : null}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(10,16,34,0.55)', 'rgba(10,16,34,0.2)', props.fadeColor]}
          locations={[0, 0.5, 1]}
          style={{position: 'absolute', inset: 0}}
        />
        <TopBarSlot topBar={props.topBar} externalControls={props.externalControls} />
        <View style={{height: cardHeight, marginTop: isTV ? 6 : 4, width}}>
          {side(prev, centerLeft - gap - sideWidth, -1)}
          {side(next, centerLeft + cardWidth + gap, 1)}
          <TVFocusable
            disabled={isTV}
            accessibilityLabel={`Open ${props.title}`}
            onPress={props.onOpenDetails}
            borderRadius={22}
            style={{
              ...GLASS,
              borderRadius: 22,
              elevation: 14,
              height: cardHeight,
              left: centerLeft,
              overflow: 'hidden',
              position: 'absolute',
              width: cardWidth,
            }}>
            {cardUri ? (
              <Animated.View key={'carousel-card-' + cardUri} entering={FadeIn.duration(400)} style={{flex: 1}}>
                <Image
                  source={{uri: cardUri}}
                  resizeMode="cover"
                  resizeMethod="resize"
                  style={{height: '100%', width: '100%'}}
                />
              </Animated.View>
            ) : null}
          </TVFocusable>
        </View>
        <Animated.View
          key={props.hero?.link || 'empty'}
          entering={FadeIn.duration(350)}
          style={{alignItems: 'center', marginTop: isTV ? 20 : 16, paddingHorizontal: SIDE}}>
          <Title
            logoUri={props.logoUri}
            onLogoError={props.onLogoError}
            title={props.title}
            size="small"
            center
          />
          <Meta rating={props.rating} metaParts={props.metaParts} center />
        </Animated.View>
        <View style={{alignItems: 'center', marginTop: isTV ? 16 : 14}}>{props.actions}</View>
        <Dots
          heroes={props.heroes}
          readyLinks={props.readyLinks}
          activeIndex={props.activeIndex}
          center
        />
      </View>
    </GestureDetector>
  );
};

const Minimal = (props: Props) => {
  const greeting = useMemo(() => minimalGreeting(), []);
  const cardHeight = isTV ? 250 : 196;
  const chips = props.rowChips?.slice(0, 8) ?? [];
  const chipRow =
    chips.length > 0 ? (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{gap: isTV ? 12 : 8, paddingHorizontal: SIDE}}
        style={{marginBottom: isTV ? 0 : 14, marginTop: isTV ? 18 : 0}}>
        {chips.map(chip => (
          <GlassPill
            key={chip.index + ':' + chip.title}
            label={chip.title}
            height={isTV ? 40 : 34}
            accessibilityLabel={`Go to ${chip.title}`}
            onPress={() => props.onPickRow?.(chip.index)}
          />
        ))}
      </ScrollView>
    ) : null;

  return (
    <View style={{paddingBottom: isTV ? 12 : 6}}>
      <TopBarSlot topBar={props.topBar} externalControls={props.externalControls} />
      <View style={{marginBottom: isTV ? 18 : 14, paddingHorizontal: SIDE}}>
        <Text
          style={{
            color: '#FFFFFF',
            fontSize: isTV ? 34 : 28,
            fontWeight: '800',
            letterSpacing: -0.6,
          }}>
          {greeting}
        </Text>
        <Text
          style={{
            color: 'rgba(255,255,255,0.62)',
            fontSize: isTV ? 16 : 14,
            fontWeight: '600',
            marginTop: 4,
          }}>
          Fresh picks from your providers
        </Text>
      </View>
      {isTV ? null : chipRow}
      <View
        style={{
          ...GLASS,
          borderRadius: 22,
          height: cardHeight,
          marginHorizontal: SIDE,
          overflow: 'hidden',
        }}>
        {props.imageUri || props.posterUri ? (
          <Animated.View
            key={'minimal-' + (props.imageUri || props.posterUri)}
            entering={FadeIn.duration(400)}
            style={{position: 'absolute', inset: 0}}>
            <Image
              source={{uri: props.imageUri || props.posterUri}}
              resizeMode="cover"
              resizeMethod="resize"
              style={{height: '100%', width: '100%'}}
            />
          </Animated.View>
        ) : null}
        <LinearGradient
          pointerEvents="none"
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          colors={['rgba(10,16,34,0.94)', 'rgba(10,16,34,0.6)', 'rgba(10,16,34,0)']}
          locations={[0, 0.5, 0.9]}
          style={{position: 'absolute', inset: 0}}
        />
        <View
          style={{
            bottom: isTV ? 22 : 16,
            left: isTV ? 26 : 16,
            position: 'absolute',
            right: isTV ? '40%' : 16,
          }}>
          <GammaEyebrow text={props.eyebrow} size={isTV ? 12 : 11} />
          <View style={{marginTop: 8}}>
            <Title
              logoUri={props.logoUri}
              onLogoError={props.onLogoError}
              title={props.title}
              size="small"
            />
          </View>
          <Meta rating={props.rating} metaParts={props.metaParts} />
          <View style={{marginTop: isTV ? 16 : 12}}>{props.actions}</View>
        </View>
      </View>
      {isTV ? chipRow : null}
    </View>
  );
};

const Bento = (props: Props) => {
  const {width} = useWindowDimensions();
  const others = props.heroes.filter(post => post.link !== props.hero?.link).slice(0, isTV ? 2 : 2);
  const bigHeight = isTV ? 380 : 300;
  const smallHeight = isTV ? Math.round((bigHeight - 14) / 2) : 150;
  const big = (
    <View
      style={{
        ...GLASS,
        borderRadius: 22,
        flex: isTV ? 2 : undefined,
        height: bigHeight,
        overflow: 'hidden',
      }}>
      {props.imageUri || props.posterUri ? (
        <Animated.View
          key={'bento-' + (props.imageUri || props.posterUri)}
          entering={FadeIn.duration(400)}
          style={{position: 'absolute', inset: 0}}>
          <Image
            source={{uri: props.imageUri || props.posterUri}}
            resizeMode="cover"
            resizeMethod="resize"
            style={{height: '100%', width: '100%'}}
          />
        </Animated.View>
      ) : null}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(10,16,34,0)', 'rgba(10,16,34,0.55)', 'rgba(10,16,34,0.95)']}
        locations={[0.25, 0.6, 1]}
        style={{position: 'absolute', inset: 0}}
      />
      <View
        style={{
          bottom: isTV ? 22 : 16,
          left: isTV ? 24 : 16,
          position: 'absolute',
          right: isTV ? 24 : 16,
        }}>
        <GammaEyebrow text={props.eyebrow} size={isTV ? 12 : 11} />
        <View style={{marginTop: 8}}>
          <Title
            logoUri={props.logoUri}
            onLogoError={props.onLogoError}
            title={props.title}
            size="medium"
          />
        </View>
        <Meta rating={props.rating} metaParts={props.metaParts} />
        <View style={{marginTop: isTV ? 16 : 12}}>{props.actions}</View>
      </View>
    </View>
  );
  return (
    <View style={{paddingBottom: isTV ? 12 : 6}}>
      <TopBarSlot topBar={props.topBar} externalControls={props.externalControls} />
      <View style={{paddingHorizontal: SIDE}}>
        {isTV ? (
          <View style={{flexDirection: 'row', gap: 14}}>
            {big}
            {others.length > 0 ? (
              <View style={{flex: 1, gap: 14}}>
                {others.map(post => (
                  <PostTile
                    key={post.link}
                    post={post}
                    providerValue={props.providerValue}
                    height={smallHeight}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <>
            {big}
            {others.length > 0 ? (
              <View style={{flexDirection: 'row', gap: 12, marginTop: 12}}>
                {others.map(post => (
                  <PostTile
                    key={post.link}
                    post={post}
                    providerValue={props.providerValue}
                    width={others.length > 1 ? Math.floor((width - SIDE * 2 - 12) / 2) : undefined}
                    height={smallHeight}
                  />
                ))}
              </View>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
};

const Immersive = (props: Props) => {
  const setBackdrop = useGammaFocusedPostStore(state => state.setHeroImage);
  const backdrop = props.imageUri || props.posterUri;
  useEffect(() => {
    setBackdrop(backdrop);
  }, [backdrop, setBackdrop]);
  return (
    <GestureDetector gesture={props.swipeGesture}>
      <View style={{height: props.height}}>
        <TopBarSlot topBar={props.topBar} externalControls={props.externalControls} />
        <View
          style={{
            bottom: isTV ? 40 : 22,
            left: SIDE,
            position: 'absolute',
            right: isTV ? '42%' : SIDE,
          }}>
          <Animated.View key={props.hero?.link || 'empty'} entering={FadeIn.duration(400)}>
            <GammaEyebrow text={props.eyebrow} size={isTV ? 13 : 12} />
            <View style={{marginTop: 10}}>
              <Title
                logoUri={props.logoUri}
                onLogoError={props.onLogoError}
                title={props.title}
                size="large"
              />
            </View>
            <Meta rating={props.rating} metaParts={props.metaParts} />
            {props.synopsis ? (
              <AppText
                role={isTV ? 'bodyLarge' : 'bodyMedium'}
                numberOfLines={isTV ? 3 : 2}
                style={{color: 'rgba(255,255,255,0.86)', marginTop: 12, maxWidth: 640}}>
                {props.synopsis.trim()}
              </AppText>
            ) : null}
          </Animated.View>
          <View style={{marginTop: isTV ? 22 : 16}}>{props.actions}</View>
          <Dots heroes={props.heroes} readyLinks={props.readyLinks} activeIndex={props.activeIndex} />
        </View>
      </View>
    </GestureDetector>
  );
};

/**
 * Full-screen artwork behind the Immersive home. On TV it follows the
 * poster the remote is on; otherwise it shows the featured title.
 */
export const GammaImmersiveBackdrop = ({fadeColor}: {fadeColor: string}) => {
  const focused = useGammaFocusedPostStore(state => state.post);
  const heroImage = useGammaFocusedPostStore(state => state.heroImage);
  const uri = (isTV && focused?.image) || heroImage;
  return (
    <View pointerEvents="none" style={{position: 'absolute', inset: 0}}>
      {uri ? (
        <Animated.View key={'immersive-' + uri} entering={FadeIn.duration(600)} style={{position: 'absolute', inset: 0}}>
          <Image
            source={{uri}}
            resizeMode="cover"
            resizeMethod="resize"
            style={{height: '100%', width: '100%'}}
          />
        </Animated.View>
      ) : null}
      {isTV ? (
        <LinearGradient
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          colors={['rgba(5,8,18,0.9)', 'rgba(5,8,18,0.5)', 'rgba(5,8,18,0.1)']}
          locations={[0, 0.45, 0.85]}
          style={{position: 'absolute', inset: 0}}
        />
      ) : null}
      <LinearGradient
        colors={['rgba(5,8,18,0.45)', 'rgba(5,8,18,0.15)', 'rgba(5,8,18,0.75)', fadeColor]}
        locations={[0, 0.3, 0.62, 1]}
        style={{position: 'absolute', inset: 0}}
      />
    </View>
  );
};

export default function GammaHeroLayout(props: Props) {
  switch (props.layout) {
    case 'carousel':
      return <Carousel {...props} />;
    case 'minimal':
      return <Minimal {...props} />;
    case 'bento':
      return <Bento {...props} />;
    case 'immersive':
      return <Immersive {...props} />;
    default:
      return null;
  }
}

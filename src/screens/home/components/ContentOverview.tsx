import {normalizeContentTags} from '../../../lib/contentTags';
import {fitArtworkSize} from '../../../lib/artworkLayout';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {useEffect, useMemo, useState} from 'react';
import {Image, Linking, View, findNodeHandle, useWindowDimensions} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import SkeletonLoader from '../../../components/Skeleton';
import AppText from '../../../components/ui/Text';
import SynopsisText from './SynopsisText';
import {isTV} from '../../../lib/tv';
import {TVFocusGuide, TVFocusable} from '../../../components/tv';
import useTVNavigationStore from '../../../lib/zustand/tvNavigationStore';

export const shouldShowSearchInOverview = ({
  hasFollow,
  hasWeb,
  hasExploreOrTrailer,
}: {
  hasFollow: boolean;
  hasWeb: boolean;
  hasExploreOrTrailer: boolean;
}): boolean => {
  // Save is always shown; move Search to the menu only when 3+ other actions fit on the page.
  const nonSearchActionCount =
    1 +
    (hasFollow ? 1 : 0) +
    (hasWeb ? 1 : 0) +
    (hasExploreOrTrailer ? 1 : 0);
  return nonSearchActionCount < 3;
};

interface ContentOverviewProps {
  backgroundImage?: string;
  /** Sharp artwork fitted at its original ratio over the blurred backdrop. */
  headerPoster?: string;
  headerPosterAspectRatio?: number;
  genres?: string[];
  inLibrary: boolean;
  isFollowing?: boolean;
  isLoading: boolean;
  logo?: string;
  onBack: () => void;
  onFollowShow?: () => void;
  onOpenMenu?: () => void;
  backButtonRef?: React.RefObject<View | null>;
  onBackButtonLayout?: () => void;
  onOpenStory?: () => void;
  exploreRef?: React.RefObject<View | null>;
  onOpenWeb?: () => void;
  onSearchTitle?: () => void;
  onToggleLibrary: () => void;
  onToggleSynopsis: () => void;
  providerName: string;
  rating?: string;
  readMore: boolean;
  runtime?: string;
  synopsis: string;
  synopsisLoading: boolean;
  tags?: string[];
  title?: string;
  trailerUrl?: string;
  year?: string;
}

// GammaTV: soft tint of a theme color; falls back to the color itself.
const tint = (color: string, alpha: number): string => {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) {
    return color;
  }
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

const HeaderIconButton = ({
  icon,
  label,
  onPress,
  focusRef,
  onLayout,
  preferredFocus = true,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
  onLayout?: () => void;
  preferredFocus?: boolean;
}) => {
  const colors = useM3Colors();

  return (
    <TVFocusable
      ref={focusRef}
      onLayout={onLayout}
      onFocus={() => {
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle) useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
        }
      }}
      hasTVPreferredFocus={isTV && preferredFocus}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        borderColor: 'rgba(255, 255, 255, 0.16)',
        borderRadius: 22,
        borderWidth: 1,
        height: 44,
        justifyContent: 'center',
        width: 44,
      }}>
      <MaterialCommunityIcons name={icon} size={26} color="#FFFFFF" />
    </TVFocusable>
  );
};

const InfoAction = ({
  icon,
  label,
  onPress,
  focusRef,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
}) => {
  const colors = useM3Colors();

  return (
    <TVFocusable
      ref={focusRef}
      onFocus={() => {
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle) {
            useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
          }
        }
      }}
      accessibilityLabel={label}
      onPress={onPress}
      borderRadius={18}
      style={{
        alignItems: 'center',
        flex: 1,
        justifyContent: 'flex-start',
        minHeight: 80,
        paddingHorizontal: 4,
        paddingVertical: 6,
      }}>
      {/* GammaTV: round icon buttons with the label underneath. */}
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.surfaceContainerHigh,
          borderColor: colors.outlineVariant,
          borderRadius: 25,
          borderWidth: 1,
          height: 50,
          justifyContent: 'center',
          width: 50,
        }}>
        <MaterialCommunityIcons name={icon} size={24} color={colors.onSurface} />
      </View>
      <AppText
        role="labelMediumEmphasized"
        numberOfLines={2}
        style={{
          color: colors.onSurfaceVariant,
          marginTop: 7,
          textAlign: 'center',
        }}>
        {label}
      </AppText>
    </TVFocusable>
  );
};

const CompactChip = ({label}: {label: string}) => {
  const colors = useM3Colors();

  return (
    <View
      style={{
        backgroundColor: colors.surfaceContainerHigh,
        borderColor: colors.outlineVariant,
        borderWidth: 1,
        borderRadius: 14,
        paddingHorizontal: 11,
        paddingVertical: 5,
      }}>
      <AppText role="labelMediumEmphasized" style={{color: colors.onSurface}}>
        {label}
      </AppText>
    </View>
  );
};

const ContentOverview = ({
  headerPoster,
  headerPosterAspectRatio,
  genres,
  inLibrary,
  isFollowing = false,
  isLoading,
  logo,
  onBack,
  onFollowShow,
  onOpenMenu,
  backButtonRef,
  onBackButtonLayout,
  onOpenStory,
  exploreRef,
  onOpenWeb,
  onSearchTitle,
  onToggleLibrary,
  onToggleSynopsis,
  providerName,
  rating,
  readMore,
  runtime,
  synopsis,
  synopsisLoading,
  tags,
  title,
  trailerUrl,
  year,
}: ContentOverviewProps) => {
  const insets = useSafeAreaInsets();
  const {width: screenWidth} = useWindowDimensions();
  const artworkTop = (isTV ? 42 : insets.top + 12) + 8;
  const artworkSize = fitArtworkSize(headerPosterAspectRatio ?? 2 / 3, screenWidth - 48, 340 - artworkTop - 20);
  const colors = useM3Colors();
  const [logoFailed, setLogoFailed] = useState(false);
  const metadata = useMemo(
    () =>
      normalizeContentTags([year, runtime, ...(genres ?? []), ...(tags ?? [])])
        .slice(0, 6),
    [genres, runtime, tags, year],
  );
  const normalizedRating = rating?.replace(/\s*\/\s*10$/i, '').trim();
  const trimmedTrailerUrl = trailerUrl?.trim();
  const showSearchInline =
    Boolean(onSearchTitle) &&
    shouldShowSearchInOverview({
      hasFollow: Boolean(onFollowShow),
      hasWeb: Boolean(onOpenWeb),
      hasExploreOrTrailer: Boolean(onOpenStory || trimmedTrailerUrl),
    });

  useEffect(() => {
    setLogoFailed(false);
  }, [logo]);

  // GammaTV: a portrait poster sits beside the title, under a shorter
  // backdrop. Wide artwork keeps the centered header.
  const posterRatio = headerPosterAspectRatio ?? 2 / 3;
  const sidePoster = Boolean(headerPoster) && posterRatio < 0.9;
  const headerHeight = sidePoster ? 236 : 340;
  const sidePosterWidth = isTV ? 132 : 108;
  const sidePosterHeight = Math.min(
    Math.round(sidePosterWidth / posterRatio),
    isTV ? 200 : 164,
  );
  const providerPill = providerName ? (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: tint(colors.primary, 0.16),
        borderColor: tint(colors.primary, 0.6),
        borderRadius: 10,
        borderWidth: 1,
        marginBottom: 8,
        paddingHorizontal: 9,
        paddingVertical: 3,
      }}>
      <AppText
        role="labelMediumEmphasized"
        numberOfLines={1}
        style={{color: colors.onSurface}}>
        from {providerName}
      </AppText>
    </View>
  ) : null;

  return (
    <View>
      <View
        style={{
          height: headerHeight,
          overflow: 'hidden',
          width: '100%',
        }}>
        <LinearGradient
          colors={['rgba(0,0,0,0.12)', 'rgba(0,0,0,0.1)', colors.background]}
          locations={[0, 0.58, 1]}
          style={{
            height: headerHeight,
            left: 0,
            position: 'absolute',
            right: 0,
            top: 0,
          }}
        />

        {headerPoster && !sidePoster ? (
          <View
            pointerEvents="none"
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              bottom: 20,
              left: 0,
              position: 'absolute',
              right: 0,
              top: artworkTop,
            }}>
            <View
              style={{
                width: artworkSize.width,
                height: artworkSize.height,
                borderRadius: 12,
                elevation: 12,
                overflow: 'hidden',
              }}>
              <Image
                source={{uri: headerPoster}}
                resizeMode="contain"
                resizeMethod="resize"
                style={{height: '100%', width: '100%'}}
              />
            </View>
          </View>
        ) : null}

        {onOpenMenu && (
          <View style={{position: 'absolute', right: 18, top: isTV ? 42 : insets.top + 12, zIndex: 2}}>
            <HeaderIconButton icon="dots-vertical" label="More options" onPress={onOpenMenu} preferredFocus={false} />
          </View>
        )}
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            left: 12,
            position: 'absolute',
            top: isTV ? 42 : insets.top + 12,
          }}>
          <HeaderIconButton
            focusRef={backButtonRef}
            onLayout={onBackButtonLayout}
            icon="arrow-left"
            label="Go back"
            onPress={onBack}
          />
        </View>
      </View>

      <View style={{backgroundColor: colors.background, paddingHorizontal: 20}}>
        <View
          style={
            sidePoster
              ? {
                  alignItems: 'flex-end',
                  flexDirection: 'row',
                  gap: 14,
                  marginTop: -(sidePosterHeight - 44),
                }
              : undefined
          }>
        {sidePoster && headerPoster ? (
          <View
            style={{
              borderColor: 'rgba(255,255,255,0.12)',
              borderRadius: 12,
              borderWidth: 1,
              elevation: 12,
              height: sidePosterHeight,
              overflow: 'hidden',
              width: sidePosterWidth,
            }}>
            <Image
              source={{uri: headerPoster}}
              resizeMode="cover"
              resizeMethod="resize"
              style={{height: '100%', width: '100%'}}
            />
          </View>
        ) : null}
        <View style={sidePoster ? {flex: 1, minWidth: 0} : undefined}>
        {providerPill}
        <View
          style={{
            alignItems: 'flex-end',
            flexDirection: 'row',
            gap: 16,
            justifyContent: 'space-between',
          }}>
          <View style={{flex: 1, minWidth: 0}}>
            {isLoading ? (
              <SkeletonLoader show height={38} width={190} marginVertical={0} />
            ) : logo && !logoFailed ? (
              <Image
                source={{uri: logo}}
                onError={() => setLogoFailed(true)}
                resizeMode="contain"
                resizeMethod="resize"
                style={{height: 64, width: 220}}
              />
            ) : (
              <AppText
                role="headlineMediumEmphasized"
                numberOfLines={2}
                style={{color: colors.onBackground}}>
                {title || 'Unknown title'}
              </AppText>
            )}
          </View>
          {normalizedRating ? (
            <View
              style={{
                alignItems: 'baseline',
                flexDirection: 'row',
                paddingBottom: 4,
              }}>
              <AppText
                role="titleLargeEmphasized"
                style={{color: '#FFC24B', marginRight: 4}}>
                ★
              </AppText>
              <AppText
                role="headlineSmallEmphasized"
                style={{color: colors.onBackground}}>
                {normalizedRating}
              </AppText>
              <AppText
                role="titleSmallEmphasized"
                style={{color: colors.onSurfaceVariant}}>
                /10
              </AppText>
            </View>
          ) : null}
        </View>
        </View>
        </View>

        {metadata.length > 0 ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 7,
              marginTop: 16,
            }}>
            {metadata.map(item => (
              <CompactChip key={item} label={item} />
            ))}
          </View>
        ) : null}

        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginTop: 20,
          }}>
          {/* GammaTV: "Story" heading with a blue accent bar. */}
          <View style={{alignItems: 'center', flexDirection: 'row', flex: 1}}>
            <View
              style={{
                backgroundColor: colors.primary,
                borderRadius: 2,
                height: 20,
                marginRight: 10,
                width: 4,
              }}
            />
            <AppText
              role="titleLargeEmphasized"
              style={{color: colors.onBackground}}>
              Story
            </AppText>
          </View>
        </View>

        {synopsisLoading ? (
          <View style={{gap: 7, marginTop: 12}}>
            <SkeletonLoader show height={18} width="100%" marginVertical={0} />
            <SkeletonLoader show height={18} width="94%" marginVertical={0} />
            <SkeletonLoader show height={18} width="72%" marginVertical={0} />
          </View>
        ) : (
          <SynopsisText
            synopsis={synopsis}
            expanded={readMore}
            onToggle={onToggleSynopsis}
          />
        )}

        <TVFocusGuide
          trapFocusRight={true}
          style={{
            flexDirection: 'row',
            marginHorizontal: -4,
            marginTop: 18,
          }}>
          {onFollowShow ? (
            <InfoAction
              icon={isFollowing ? 'bell-ring' : 'bell-plus-outline'}
              label={isFollowing ? 'Following' : 'Follow'}
              onPress={onFollowShow}
            />
          ) : null}
          {showSearchInline && onSearchTitle ? (
            <InfoAction icon="magnify" label="Search" onPress={onSearchTitle} />
          ) : null}
          {onOpenWeb ? (
            <InfoAction icon="web" label="Web" onPress={onOpenWeb} />
          ) : null}
          {onOpenStory ? (
            <InfoAction
              icon="book-open-page-variant-outline"
              label="Explore"
              focusRef={exploreRef}
              onPress={onOpenStory}
            />
          ) : trimmedTrailerUrl ? (
            <InfoAction
              icon="movie-play-outline"
              label="Trailer"
              onPress={() => Linking.openURL(trimmedTrailerUrl)}
            />
          ) : null}
          <InfoAction
            icon={inLibrary ? 'bookmark-check' : 'bookmark-plus-outline'}
            label={inLibrary ? 'Saved' : 'Save'}
            onPress={onToggleLibrary}
          />
        </TVFocusGuide>
      </View>
    </View>
  );
};

export default ContentOverview;

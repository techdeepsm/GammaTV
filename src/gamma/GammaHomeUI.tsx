// GammaTV premium home: small shared pieces (brand mark, glass pill, TV clock,
// Top 10 rank number, time left) used by the hero, Continue watching and rows.
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {useEffect, useState} from 'react';
import {Text, View} from 'react-native';
import Svg, {Path, Text as SvgText} from 'react-native-svg';
import {TVFocusable} from '../components/tv';
import {isTV} from '../lib/tv/constants';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';
import {getAppName, getBrandAccent} from './brand';
import {formatClock} from './playerPreferences';

export const GAMMA_INK = '#0A1022';
export const GAMMA_SKY = '#9CC2FF';
export const GAMMA_GOLD = '#FFC857';
export const GLASS = {
  backgroundColor: 'rgba(16, 24, 48, 0.55)',
  borderColor: 'rgba(255, 255, 255, 0.14)',
  borderWidth: 1,
} as const;

const LOGO_PATH =
  'M12.0,0.0 H88.0 A12.0,12.0 0 0 1 100.0,12.0 V58.0 A12.0,12.0 0 0 1 88.0,70.0 H12.0 A12.0,12.0 0 0 1 0.0,58.0 V12.0 A12.0,12.0 0 0 1 12.0,0.0 Z M12.0,6.4 A5.6,5.6 0 0 0 6.4,12.0 V58.0 A5.6,5.6 0 0 0 12.0,63.6 H88.0 A5.6,5.6 0 0 0 93.6,58.0 V12.0 A5.6,5.6 0 0 0 88.0,6.4 Z M36.2,75.6 H63.8 A3.2,3.2 0 0 1 67.0,78.8 V78.8 A3.2,3.2 0 0 1 63.8,82.0 H36.2 A3.2,3.2 0 0 1 33.0,78.8 V78.8 A3.2,3.2 0 0 1 36.2,75.6 Z M25.0,19.0 H56.0 V27.0 H34.0 V52.0 H25.0 Z M42.0,33.0 L42.0,52.0 L74.0,42.5 Z';

/** The GammaTV mark and its name, "Gamma" in white and "TV" in the accent. */
export const GammaWordmark = ({size = 18}: {size?: number}) => {
  const accent = getBrandAccent();
  const name = getAppName();
  const split = /TV$/.test(name) ? name.length - 2 : name.length;
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={name}
      style={{alignItems: 'center', flexDirection: 'row', gap: size * 0.45}}>
      <Svg width={size * 1.55} height={size * 1.28} viewBox="0 0 100 82">
        <Path fill={accent} d={LOGO_PATH} />
      </Svg>
      <Text
        style={{
          color: '#FFFFFF',
          fontSize: size,
          fontWeight: '800',
          letterSpacing: -0.4,
        }}>
        {name.slice(0, split)}
        <Text style={{color: accent}}>{name.slice(split)}</Text>
      </Text>
    </View>
  );
};

type GlassPillProps = {
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  trailingIcon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label?: string;
  accessibilityLabel: string;
  onPress: () => void;
  height?: number;
  hasTVPreferredFocus?: boolean;
  nextFocusDown?: number | null;
  nextFocusLeft?: number | null;
  nextFocusRight?: number | null;
  nextFocusUp?: number | null;
  onLayout?: (event: any) => void;
  disabled?: boolean;
};

/** A see-through rounded button: an icon, a label, or both. */
export const GlassPill = React.forwardRef<View, GlassPillProps>(
  (
    {
      icon,
      trailingIcon,
      label,
      accessibilityLabel,
      onPress,
      height = isTV ? 44 : 38,
      hasTVPreferredFocus,
      nextFocusDown,
      nextFocusLeft,
      nextFocusRight,
      nextFocusUp,
      onLayout,
      disabled,
    },
    ref,
  ) => {
    const focusBorderColor = useTVFocusBorderColor();
    const iconSize = Math.round(height * 0.46);
    return (
      <TVFocusable
        ref={ref}
        onLayout={onLayout}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        hasTVPreferredFocus={hasTVPreferredFocus}
        nextFocusDown={nextFocusDown}
        nextFocusLeft={nextFocusLeft}
        nextFocusRight={nextFocusRight}
        nextFocusUp={nextFocusUp}
        onPress={onPress}
        borderRadius={height / 2}
        focusScale={1.08}
        focusBorderColor={focusBorderColor}
        style={{
          ...GLASS,
          alignItems: 'center',
          borderRadius: height / 2,
          flexDirection: 'row',
          gap: 6,
          height,
          justifyContent: 'center',
          minWidth: height,
          opacity: disabled ? 0 : 1,
          paddingHorizontal: label ? height * 0.34 : 0,
        }}>
        {icon ? (
          <MaterialCommunityIcons
            name={icon}
            size={label ? iconSize - 2 : iconSize}
            color={label ? GAMMA_SKY : '#FFFFFF'}
          />
        ) : null}
        {label ? (
          <Text
            numberOfLines={1}
            style={{
              color: '#FFFFFF',
              fontSize: Math.round(height * 0.34),
              fontWeight: '700',
              maxWidth: isTV ? 220 : 120,
            }}>
            {label}
          </Text>
        ) : null}
        {trailingIcon ? (
          <MaterialCommunityIcons
            name={trailingIcon}
            size={iconSize - 2}
            color={GAMMA_SKY}
          />
        ) : null}
      </TVFocusable>
    );
  },
);
GlassPill.displayName = 'GlassPill';

/** The time of day, for TVs, which have no status bar clock. */
export const GammaClock = ({active = true}: {active?: boolean}) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(timer);
  }, [active]);
  return (
    <Text
      accessibilityLabel={`Time ${formatClock(now)}`}
      style={{color: 'rgba(255,255,255,0.85)', fontSize: 18, fontWeight: '700'}}>
      {formatClock(now)}
    </Text>
  );
};

/** The small blue line and capital label above the hero title. */
export const GammaEyebrow = ({text, size = 12}: {text: string; size?: number}) => (
  <View style={{alignItems: 'center', flexDirection: 'row', gap: 7}}>
    <View
      style={{
        backgroundColor: getBrandAccent(),
        borderRadius: 1,
        height: 2,
        width: size * 1.6,
      }}
    />
    <Text
      numberOfLines={1}
      style={{
        color: GAMMA_SKY,
        fontSize: size,
        fontWeight: '800',
        letterSpacing: size * 0.1,
      }}>
      {text.toUpperCase()}
    </Text>
  </View>
);

/** A big outlined Top 10 number that sits behind the left edge of a poster. */
export const RankNumber = ({rank, height}: {rank: number; height: number}) => {
  const fontSize = Math.round(height * 0.82);
  const width = Math.round(fontSize * (rank >= 10 ? 1.05 : 0.6));
  return (
    <Svg
      width={width}
      height={height}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <SvgText
        x={width}
        y={height - 2}
        textAnchor="end"
        fontSize={fontSize}
        fontWeight="900"
        fill={GAMMA_INK}
        stroke="rgba(156, 194, 255, 0.8)"
        strokeWidth={2.5}
        letterSpacing={-fontSize * 0.06}>
        {String(rank)}
      </SvgText>
    </Svg>
  );
};

/** "21m left", "1h 02m left", or '' when there is nothing useful to say. */
export const formatTimeLeft = (position: number, duration: number): string => {
  if (!(duration > 0) || !(position >= 0)) return '';
  const left = Math.max(0, Math.round(duration - position));
  const minutes = Math.floor(left / 60);
  if (minutes < 1) return 'Almost done';
  if (minutes < 60) return `${minutes}m left`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, '0')}m left`;
};

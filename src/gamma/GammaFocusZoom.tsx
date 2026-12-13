// Smooth zoom and a soft accent halo for the focused poster on TV.
import React, {useEffect} from 'react';
import {View} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  enabled: boolean;
  focused: boolean;
  color: string;
  posterWidth: number;
  posterHeight: number;
  radius: number;
  children: React.ReactNode;
};

const ZOOM = 0.1;
const HALO = 6;

// The animated part lives in its own component, so screens with the effect
// off (and phones) never touch Reanimated hooks.
export default function GammaFocusZoom(props: Props) {
  if (!props.enabled) {
    return <>{props.children}</>;
  }
  return <AnimatedFocusZoom {...props} />;
}

function AnimatedFocusZoom({
  enabled,
  focused,
  color,
  posterWidth,
  posterHeight,
  radius,
  children,
}: Props) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(enabled && focused ? 1 : 0, {
      duration: 180,
      easing: Easing.out(Easing.cubic),
    });
  }, [enabled, focused, progress]);

  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{scale: 1 + ZOOM * progress.value}],
  }));
  const haloStyle = useAnimatedStyle(() => ({opacity: 0.45 * progress.value}));

  return (
    <Animated.View style={zoomStyle}>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            backgroundColor: color,
            borderRadius: radius + HALO,
            height: posterHeight + HALO * 2,
            left: -HALO,
            position: 'absolute',
            top: -HALO,
            width: posterWidth + HALO * 2,
          },
          haloStyle,
        ]}
      />
      <View>{children}</View>
    </Animated.View>
  );
}

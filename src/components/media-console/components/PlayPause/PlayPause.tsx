// @ts-nocheck
import React, {createRef} from 'react';
import {Platform, TouchableHighlight, View} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import {Control} from '../Control';
import {NullControl} from '../NullControl';
import type {VideoAnimations} from '../../types';
import {styles} from './styles';
import {Loader} from '../Loader';
import {getBrandAccent} from '../../../../gamma/brand';

export const playPauseRef = createRef<TouchableHighlight>();

interface PlayPauseProps {
  animations: VideoAnimations;
  disablePlayPause: boolean;
  paused: boolean;
  buffering: boolean;
  togglePlayPause: () => void;
  resetControlTimeout: () => void;
  showControls: boolean;
  primaryColor: string;
  controlScale?: number;
}

// The rewind/forward buttons live in their own layer (see SeekControls) so the
// double-tap seek animation stays visible while the controls are hidden.
export const PlayPause = ({
  animations: {AnimatedView, ...animations},
  disablePlayPause,
  paused,
  buffering,
  togglePlayPause,
  resetControlTimeout,
  showControls,
  primaryColor,
  controlScale = 1,
}: PlayPauseProps) => {
  const animatedStyles = {
    zIndex: 99999,
  };

  if (disablePlayPause) {
    return <NullControl />;
  }

  return (
    <AnimatedView
      pointerEvents={showControls ? 'box-none' : 'none'}
      style={[styles.container, animatedStyles, animations.controlsOpacity]}>
      <Control
        disabled={!showControls}
        callback={togglePlayPause}
        resetControlTimeout={resetControlTimeout}
        style={styles.playContainer}
        controlRef={playPauseRef}
        {...(Platform.isTV ? {hasTVPreferredFocus: showControls} : {})}>
        {buffering ? (
          <Loader color={primaryColor} />
        ) : (
          // GammaTV: a filled Gamma blue circle with a soft glow. Always the brand
          // blue, since the player theme can be near-white and hide the icon.
          <View
            style={{
              alignItems: 'center',
              backgroundColor: getBrandAccent(),
              borderRadius: 42 * controlScale,
              elevation: 10,
              height: 84 * controlScale,
              justifyContent: 'center',
              shadowColor: getBrandAccent(),
              shadowOffset: {width: 0, height: 0},
              shadowOpacity: 0.7,
              shadowRadius: 18,
              width: 84 * controlScale,
            }}>
            <MaterialIcons
              name={paused ? 'play-arrow' : 'pause'}
              size={54 * controlScale}
              color="#FFFFFF"
              style={paused ? {marginLeft: 4 * controlScale} : undefined}
            />
          </View>
        )}
      </Control>
    </AnimatedView>
  );
};

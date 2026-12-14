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
          // GammaTV: a see-through dark disc with a thin Gamma blue ring, so
          // the button never covers the picture with a solid spot.
          <View
            style={{
              alignItems: 'center',
              backgroundColor: 'rgba(0,0,0,0.28)',
              borderColor: getBrandAccent(),
              borderRadius: 34 * controlScale,
              borderWidth: 2,
              height: 68 * controlScale,
              justifyContent: 'center',
              width: 68 * controlScale,
            }}>
            <MaterialIcons
              name={paused ? 'play-arrow' : 'pause'}
              size={44 * controlScale}
              color="#FFFFFF"
              style={paused ? {marginLeft: 3 * controlScale} : undefined}
            />
          </View>
        )}
      </Control>
    </AnimatedView>
  );
};

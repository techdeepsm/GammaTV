// Skips intros and recaps automatically when "Auto-skip intros" is on.
// Each interval is skipped once per episode, so seeking back into an intro
// on purpose lets it play.
import {useEffect, useRef} from 'react';
import {Toast} from '../platform/feedback';
import {isAutoSkipIntroEnabled, isAutoSkippableInterval} from './playerPreferences';

type Interval = {title?: string; from: number; to: number};

type Props = {
  activeSkip: Interval | null;
  onSkip: () => void;
  /** True while casting, loading or locked: nothing is skipped then. */
  disabled: boolean;
  /** Changes for every episode, so intervals are skippable again. */
  resetKey: string | undefined;
};

export default function GammaAutoSkip({activeSkip, onSkip, disabled, resetKey}: Props) {
  const skippedRef = useRef(new Set<string>());

  useEffect(() => {
    skippedRef.current = new Set();
  }, [resetKey]);

  useEffect(() => {
    if (!activeSkip || disabled || !isAutoSkipIntroEnabled()) return;
    if (!isAutoSkippableInterval(activeSkip)) return;
    const key = `${activeSkip.from}-${activeSkip.to}`;
    if (skippedRef.current.has(key)) return;
    skippedRef.current.add(key);
    onSkip();
    const label = activeSkip.title?.trim();
    Toast.show(
      label ? `Skipped ${label.replace(/^skip\s+/i, '').toLowerCase()}` : 'Skipped intro',
      Toast.SHORT,
    );
  }, [activeSkip, disabled, onSkip]);

  return null;
}

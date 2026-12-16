// GammaTV on TV: the section menu sits in the top bar, as glass pills, in place
// of the side rail. Home draws it inside its banner, so it scrolls away with
// the banner; Search, My list, Downloads and Settings show it as a slim bar at
// the top of the page. It never shows on a title page or in the player.
import React, {useEffect, useRef, useState} from 'react';
import {DeviceEventEmitter, findNodeHandle, Text, View} from 'react-native';
import {TVFocusable} from '../components/tv';
import {GLASS, GAMMA_INK, GammaClock, GammaWordmark} from './GammaHomeUI';

export type GammaTVTab =
  | 'HomeStack'
  | 'SearchStack'
  | 'WatchListStack'
  | 'DownloadsStack'
  | 'SettingsStack';

const TAB_LABELS: Record<GammaTVTab, string> = {
  HomeStack: 'Home',
  SearchStack: 'Search',
  WatchListStack: 'My list',
  DownloadsStack: 'Downloads',
  SettingsStack: 'Settings',
};

/** The sections in menu order, without Downloads when it is hidden. */
export const gammaTVTabs = (hideDownloads: boolean): GammaTVTab[] =>
  (Object.keys(TAB_LABELS) as GammaTVTab[]).filter(
    tab => !(hideDownloads && tab === 'DownloadsStack'),
  );

export const gammaTVTabLabel = (tab: string): string =>
  TAB_LABELS[tab as GammaTVTab] ?? tab;

/** Home asks its banner to take focus back, after Back scrolls it to the top. */
export const GAMMA_TV_FOCUS_TOP = 'gammaTVFocusTop';
export const requestGammaTVTopFocus = () =>
  DeviceEventEmitter.emit(GAMMA_TV_FOCUS_TOP);

/** Height of the slim bar on Search, My list, Downloads and Settings. */
export const GAMMA_TV_TOP_BAR_HEIGHT = 76;

type PillsProps = {
  tabs: GammaTVTab[];
  active: string;
  onSelect: (tab: GammaTVTab) => void;
  /** Where Down goes from the menu, when the page has a better target. */
  nextFocusDown?: number | null;
  /** Called with the handle of the active pill, for focus wiring. */
  onActiveHandle?: (handle: number | null) => void;
  /** Gives the active pill first focus on this page. */
  preferActive?: boolean;
};

const NavPill = React.forwardRef<
  View,
  {
    label: string;
    selected: boolean;
    first: boolean;
    last: boolean;
    preferred: boolean;
    nextFocusDown?: number | null;
    onPress: () => void;
  }
>(({label, selected, first, last, preferred, nextFocusDown, onPress}, ref) => {
  const ownRef = useRef<View>(null);
  const [handle, setHandle] = useState<number | null>(null);
  return (
    <TVFocusable
      ref={node => {
        (ownRef as React.MutableRefObject<View | null>).current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.MutableRefObject<View | null>).current = node;
      }}
      onLayout={() => setHandle(findNodeHandle(ownRef.current))}
      registerScreenFocus={false}
      hasTVPreferredFocus={preferred}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected ? {selected: true} : {}}
      nextFocusUp={handle}
      nextFocusLeft={first ? handle : undefined}
      nextFocusRight={last ? handle : undefined}
      nextFocusDown={nextFocusDown ?? undefined}
      showFocusBorder={false}
      focusScale={1.06}
      borderRadius={17}
      onPress={onPress}>
      {({focused}) => (
        <View
          pointerEvents="none"
          style={{
            alignItems: 'center',
            backgroundColor: selected
              ? '#FFFFFF'
              : focused
                ? 'rgba(255,255,255,0.22)'
                : 'transparent',
            borderColor: focused ? '#FFFFFF' : 'transparent',
            borderRadius: 17,
            borderWidth: 2,
            height: 34,
            justifyContent: 'center',
            paddingHorizontal: 12,
          }}>
          <Text
            numberOfLines={1}
            style={{
              color: selected
                ? GAMMA_INK
                : focused
                  ? '#FFFFFF'
                  : 'rgba(255,255,255,0.78)',
              fontSize: 14,
              fontWeight: selected || focused ? '800' : '600',
            }}>
            {label}
          </Text>
        </View>
      )}
    </TVFocusable>
  );
});
NavPill.displayName = 'NavPill';

/** The glass pill row: Home, Search, My list, Downloads, Settings. */
export const GammaTVNavPills = ({
  tabs,
  active,
  onSelect,
  nextFocusDown,
  onActiveHandle,
  preferActive = false,
}: PillsProps) => {
  const activeRef = useRef<View>(null);
  useEffect(() => {
    if (!onActiveHandle) return;
    const timer = setTimeout(
      () => onActiveHandle(findNodeHandle(activeRef.current)),
      0,
    );
    return () => clearTimeout(timer);
  }, [active, onActiveHandle, tabs.length]);
  return (
    <View
      style={{
        ...GLASS,
        alignItems: 'center',
        borderRadius: 21,
        flexDirection: 'row',
        gap: 2,
        padding: 3,
      }}>
      {tabs.map((tab, index) => (
        <NavPill
          key={tab}
          ref={tab === active ? activeRef : undefined}
          label={TAB_LABELS[tab]}
          selected={tab === active}
          first={index === 0}
          last={index === tabs.length - 1}
          preferred={preferActive && tab === active}
          nextFocusDown={nextFocusDown}
          onPress={() => onSelect(tab)}
        />
      ))}
    </View>
  );
};

/**
 * The slim top bar for Search, My list, Downloads and Settings: the GammaTV
 * name, the section menu and the clock.
 */
export const GammaTVTopBar = ({
  tabs,
  active,
  onSelect,
  nextFocusDown,
  left,
  right,
  top,
}: {
  tabs: GammaTVTab[];
  active: string;
  onSelect: (tab: GammaTVTab) => void;
  nextFocusDown?: number | null;
  left: number;
  right: number;
  top: number;
}) => (
  <View
    style={{
      alignItems: 'center',
      flexDirection: 'row',
      height: GAMMA_TV_TOP_BAR_HEIGHT + top,
      justifyContent: 'space-between',
      paddingLeft: left + 48,
      paddingRight: right + 48,
      paddingTop: top + 12,
    }}>
    <GammaWordmark size={20} />
    <GammaTVNavPills
      tabs={tabs}
      active={active}
      onSelect={onSelect}
      nextFocusDown={nextFocusDown}
    />
    <GammaClock />
  </View>
);

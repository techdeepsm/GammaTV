import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {View, Text, BackHandler, findNodeHandle} from 'react-native';
// The gesture handler ScrollView lets a held row take over from scrolling.
import {ScrollView} from 'react-native-gesture-handler';
import React, {useEffect} from 'react';
import useContentStore from '../lib/zustand/contentStore';
import {MaterialIcons} from '@expo/vector-icons';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isTV} from '../lib/tv';
import {TVFocusable, TVFocusGuide} from './tv';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';
import ProviderIcon from './ProviderIcon';
import ProviderAdultBadge from './ProviderAdultBadge';
import {useBrowsingProvider, useVisibleInstalledProviders} from '../lib/hooks/useVisibleProviders';
import ReorderableProviderList from './ReorderableProviderList';
import {useFloatingTabBarInset} from './navigation/FloatingTabBarInsetContext';
import {BlurView} from 'expo-blur';
import {StyleSheet as DrawerStyleSheet} from 'react-native';
import useThemeStore from '../lib/zustand/themeStore';
import useNavigationPreferencesStore from '../lib/zustand/navigationPreferencesStore';
import {isLightHex} from '../theme/seeds';
import useGammaHomeStore from '../gamma/homePreferencesStore';
import {Pressable} from 'react-native';

interface ProviderDrawerProps {
  onClose: () => void;
  /** The mobile drawer renders its content while closed. */
  isOpen?: boolean;
  onSelectProvider?: (
    provider: import('../lib/storage/extensionStorage').ProviderExtension,
  ) => void;
}

const ProviderDrawer = ({
  onClose,
  isOpen = true,
  onSelectProvider,
}: ProviderDrawerProps) => {
  const provider = useBrowsingProvider();
  const setProvider = useContentStore(state => state.setProvider);
  const installedProviders = useVisibleInstalledProviders();
  // GammaTV: "All providers" mixes every provider's home rows.
  const universalHome = useGammaHomeStore(state => state.universalHome);
  const setUniversalHome = useGammaHomeStore(state => state.setUniversalHome);
  const canMix = installedProviders.length >= 2;
  const allSelected = canMix && universalHome;
  const hasSelectedProvider =
    !allSelected &&
    installedProviders.some(item => item.value === provider.value);
  const colors = useM3Colors();
  const blurSetting = useThemeStore(state => state.blurEnabled);
  const blurStrength = useThemeStore(state => state.blurStrength);
  const glassTabBar = useNavigationPreferencesStore(state => state.glassTabBar);
  const primary = colors.primary;
  const insets = useSafeAreaInsets();
  const floatingTabBarInset = useFloatingTabBarInset();
  const focusBorderColor = useTVFocusBorderColor(primary);
  const mountTimeRef = React.useRef<number>(Date.now());
  const closeRef = React.useRef<View>(null);
  const firstProviderRef = React.useRef<View>(null);
  const [closeNode, setCloseNode] = React.useState<number | null>(null);
  const [firstProviderNode, setFirstProviderNode] = React.useState<number | null>(null);

  const handleClose = React.useCallback(() => {
    if (Date.now() - mountTimeRef.current < 350) return;
    onClose();
  }, [onClose]);

  const handleSelectProvider = React.useCallback(
    (item: any) => {
      if (Date.now() - mountTimeRef.current < 350) return;
      if (onSelectProvider) onSelectProvider(item);
      else {
        setUniversalHome(false);
        setProvider(item);
        onClose();
      }
    },
    [setProvider, onClose, onSelectProvider, setUniversalHome],
  );

  const handleSelectAll = React.useCallback(() => {
    if (Date.now() - mountTimeRef.current < 350) return;
    setUniversalHome(true);
    onClose();
  }, [setUniversalHome, onClose]);

  const renderAllRow = (focused: boolean) => (
    <View style={{alignItems: 'center', flexDirection: 'row', flex: 1}}>
      <View
        style={{
          alignItems: 'center',
          backgroundColor: primary,
          borderRadius: 8,
          height: 28,
          justifyContent: 'center',
          width: 28,
        }}>
        <MaterialIcons name="apps" size={18} color={colors.onPrimary} />
      </View>
      <View style={{flex: 1, marginLeft: 10}}>
        <Text
          style={{
            color:
              focused || allSelected
                ? colors.onSecondaryContainer
                : colors.onSurface,
            fontSize: 16.5,
            fontWeight: focused || allSelected ? '700' : '600',
          }}>
          All providers
        </Text>
        <Text
          style={{
            color: colors.onSurfaceVariant,
            fontSize: 12.5,
            marginTop: 1,
          }}>
          {installedProviders.length} sources, each title once
        </Text>
      </View>
      {allSelected && <MaterialIcons name="check" size={22} color={primary} />}
    </View>
  );

  useEffect(() => {
    // A closed drawer must not swallow back presses for the whole app.
    if (!isOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleClose();
      return true;
    });
    return () => sub.remove();
  }, [handleClose, isOpen]);

  const drawerBlur =
    glassTabBar && blurSetting && blurStrength > 0 && !isTV && !isLightHex(colors.background);
  return (
    <TVFocusGuide
      trapFocusLeft={true}
      trapFocusRight={true}
      trapFocusUp={true}
      trapFocusDown={true}
      style={{
        flex: 1,
        backgroundColor: drawerBlur
          ? `${colors.surfaceContainerLow}${Math.round(255 * (0.9 - blurStrength / 250)).toString(16).padStart(2, '0')}`
          : colors.surfaceContainerLow,
      }}>
      {drawerBlur ? (
        <BlurView
          pointerEvents="none"
          style={DrawerStyleSheet.absoluteFill}
          tint="systemChromeMaterialDark"
          intensity={blurStrength}
          blurMethod="dimezisBlurViewSdk31Plus"
        />
      ) : null}
      <View
        style={{
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: 1,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: 16,
          paddingHorizontal: 16,
          paddingTop: isTV ? 28 : insets.top + 12,
        }}>
        <View>
          <Text
            className="text-2xl font-bold"
            style={{color: colors.onSurface}}>
            Select Provider
          </Text>
          <Text
            className="mt-1 text-sm"
            style={{color: colors.onSurfaceVariant}}>
            Content source
          </Text>
        </View>
        {isTV ? (
          <TVFocusable
            ref={closeRef}
            onLayout={() => setCloseNode(findNodeHandle(closeRef.current))}
            nextFocusDown={firstProviderNode}
            accessibilityRole="button"
            accessibilityLabel="Close drawer"
            hasTVPreferredFocus={false}
            onPress={handleClose}
            borderRadius={20}
            focusScale={1.1}
            focusBorderColor={focusBorderColor}
            style={{
              alignItems: 'center',
              backgroundColor: colors.surfaceContainerHigh,
              borderRadius: 20,
              height: 40,
              justifyContent: 'center',
              width: 40,
            }}>
            <MaterialIcons name="close" size={24} color={colors.onSurface} />
          </TVFocusable>
        ) : null}
      </View>

      <TVFocusGuide
        autoFocus={true}
        trapFocusLeft={true}
        trapFocusRight={true}
        trapFocusUp={false}
        trapFocusDown={true}
        style={{flex: 1}}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="flex-1 px-2"
          contentContainerStyle={{paddingBottom: Math.max(64, floatingTabBarInset)}}>
          {isTV && canMix ? (
            <TVFocusable
              ref={firstProviderRef}
              onLayout={() => setFirstProviderNode(findNodeHandle(firstProviderRef.current))}
              nextFocusUp={closeNode}
              hasTVPreferredFocus={allSelected}
              onPress={handleSelectAll}
              borderRadius={12}
              focusScale={1.03}
              focusBorderColor={focusBorderColor}
              style={{
                alignItems: 'center',
                backgroundColor: allSelected
                  ? colors.secondaryContainer
                  : colors.surfaceContainer,
                borderRadius: 12,
                flexDirection: 'row',
                marginBottom: 8,
                marginVertical: 3,
                paddingHorizontal: 16,
                paddingVertical: 12,
              }}>
              {({focused}) => renderAllRow(focused)}
            </TVFocusable>
          ) : null}
          {!isTV && canMix ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="All providers"
              onPress={handleSelectAll}
              style={({pressed}) => ({
                alignItems: 'center',
                backgroundColor: allSelected
                  ? colors.secondaryContainer
                  : colors.surfaceContainer,
                borderColor: allSelected ? primary : 'transparent',
                borderRadius: 14,
                borderWidth: 1.5,
                flexDirection: 'row',
                marginBottom: 10,
                marginTop: 8,
                opacity: pressed ? 0.85 : 1,
                paddingHorizontal: 12,
                paddingVertical: 11,
              })}>
              {renderAllRow(false)}
            </Pressable>
          ) : null}
          {/* TV keeps a plain list: rows are picked with the remote. */}
          {isTV &&
            installedProviders.map((item, index) => {
              const isSelected =
                !allSelected && provider.value === item.value;
              // One preferred item only: the selected provider, else the first.
              const isPreferred = allSelected
                ? false
                : hasSelectedProvider
                  ? isSelected
                  : index === 0;
              const isFirst = index === 0 && !canMix;

              return (
                <TVFocusable
                  key={item.value}
                  ref={isFirst ? firstProviderRef : undefined}
                  onLayout={isFirst ? () => setFirstProviderNode(findNodeHandle(firstProviderRef.current)) : undefined}
                  nextFocusUp={isFirst ? closeNode : undefined}
                  hasTVPreferredFocus={isPreferred}
                  onPress={() => handleSelectProvider(item)}
                  borderRadius={12}
                  focusScale={1.03}
                  focusBorderColor={focusBorderColor}
                  style={{
                    alignItems: 'center',
                    backgroundColor: isSelected
                      ? colors.secondaryContainer
                      : colors.surfaceContainer,
                    borderRadius: 12,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    marginVertical: 3,
                    paddingHorizontal: 16,
                    paddingVertical: 13,
                  }}>
                  {({focused}) => (
                    <>
                      <View
                        style={{alignItems: 'center', flexDirection: 'row'}}>
                        <ProviderIcon
                          uri={item.icon}
                          name={item.display_name}
                          size={24}
                          background={colors.surfaceContainerHigh}
                          color={
                            focused || isSelected
                              ? colors.onSecondaryContainer
                              : colors.onSurfaceVariant
                          }
                        />
                        <Text
                          style={{
                            color:
                              focused || isSelected
                                ? colors.onSecondaryContainer
                                : colors.onSurface,
                            fontSize: 16.5,
                            fontWeight: focused || isSelected ? '700' : '500',
                            marginLeft: 10,
                          }}>
                          {item.display_name}
                        </Text>
                        {item.adult === true && <ProviderAdultBadge />}
                      </View>
                      {isSelected && (
                        <MaterialIcons name="check" size={22} color={primary} />
                      )}
                    </>
                  )}
                </TVFocusable>
              );
            })}
          {!isTV && (
            <ReorderableProviderList
              providers={installedProviders}
              selectedValue={allSelected ? '' : provider.value}
              primary={primary}
              onSelect={handleSelectProvider}
            />
          )}
        </ScrollView>
      </TVFocusGuide>
    </TVFocusGuide>
  );
};

export default ProviderDrawer;

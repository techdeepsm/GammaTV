// "Home layout" in Appearance settings, on phone and TV: pick one of the five
// GammaTV home designs. Home switches at once. TVs also get the screensaver
// setting here.
import React, {useState} from 'react';
import SettingsChoiceDialog from '../components/ui/SettingsChoiceDialog';
import SettingsRow from '../components/ui/SettingsRow';
import SettingsSection from '../components/ui/SettingsSection';
import useGammaHomeStore, {
  HOME_LAYOUTS,
  SCREENSAVER_CHOICES,
  type HomeLayout,
  type ScreensaverMinutes,
} from './homePreferencesStore';
import {isTV} from '../lib/tv';

export default function GammaHomeLayoutSection() {
  const homeLayout = useGammaHomeStore(state => state.homeLayout);
  const setHomeLayout = useGammaHomeStore(state => state.setHomeLayout);
  const screensaverMinutes = useGammaHomeStore(state => state.screensaverMinutes);
  const setScreensaverMinutes = useGammaHomeStore(state => state.setScreensaverMinutes);
  const [open, setOpen] = useState(false);
  const [screensaverOpen, setScreensaverOpen] = useState(false);
  const current = HOME_LAYOUTS.find(item => item.value === homeLayout);
  const screensaverLabel =
    SCREENSAVER_CHOICES.find(item => item.value === String(screensaverMinutes))?.label ?? 'After 10 minutes';

  return (
    <>
      <SettingsSection title="Home">
        <SettingsRow
          title="Home layout"
          description={current?.label ?? 'Spotlight'}
          icon="view-dashboard-outline"
          divider={isTV}
          onPress={() => setOpen(true)}
        />
        {isTV && (
          <SettingsRow
            title="Screensaver"
            description={screensaverLabel}
            icon="image-filter-hdr"
            divider={false}
            onPress={() => setScreensaverOpen(true)}
          />
        )}
      </SettingsSection>
      {screensaverOpen && (
        <SettingsChoiceDialog
          title="Screensaver"
          choices={SCREENSAVER_CHOICES}
          selected={String(screensaverMinutes)}
          onSelect={value => {
            setScreensaverMinutes(Number(value) as ScreensaverMinutes);
            setScreensaverOpen(false);
          }}
          onDismiss={() => setScreensaverOpen(false)}
        />
      )}
      {open && (
        <SettingsChoiceDialog
          title="Home layout"
          choices={HOME_LAYOUTS}
          selected={homeLayout}
          onSelect={value => {
            setHomeLayout(value as HomeLayout);
            setOpen(false);
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </>
  );
}

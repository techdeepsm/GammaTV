// "Home layout" in Appearance settings, on phone and TV: pick one of the five
// GammaTV home designs. Home switches at once.
import React, {useState} from 'react';
import SettingsChoiceDialog from '../components/ui/SettingsChoiceDialog';
import SettingsRow from '../components/ui/SettingsRow';
import SettingsSection from '../components/ui/SettingsSection';
import useGammaHomeStore, {HOME_LAYOUTS, type HomeLayout} from './homePreferencesStore';

export default function GammaHomeLayoutSection() {
  const homeLayout = useGammaHomeStore(state => state.homeLayout);
  const setHomeLayout = useGammaHomeStore(state => state.setHomeLayout);
  const [open, setOpen] = useState(false);
  const current = HOME_LAYOUTS.find(item => item.value === homeLayout);

  return (
    <>
      <SettingsSection title="Home">
        <SettingsRow
          title="Home layout"
          description={current?.label ?? 'Spotlight'}
          icon="view-dashboard-outline"
          divider={false}
          onPress={() => setOpen(true)}
        />
      </SettingsSection>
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

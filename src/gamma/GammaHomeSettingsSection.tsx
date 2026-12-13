// "TV home" section of Appearance settings.
import React, {useState} from 'react';
import SettingsChoiceDialog from '../components/ui/SettingsChoiceDialog';
import SettingsRow from '../components/ui/SettingsRow';
import SettingsSection from '../components/ui/SettingsSection';
import SettingsSwitchRow from '../components/ui/SettingsSwitchRow';
import useGammaHomeStore, {type HeroStyle, type PosterSize} from './homePreferencesStore';

const HERO_STYLES = [
  {
    value: 'cinematic',
    label: 'Cinematic',
    description: 'Tall banner with the title, rating and story on the left',
  },
  {value: 'classic', label: 'Classic', description: 'The original centered banner'},
] as const;

const POSTER_SIZES = [
  {value: 'small', label: 'Small', description: 'More titles per row'},
  {value: 'medium', label: 'Medium', description: 'Balanced for most TVs'},
  {value: 'large', label: 'Large', description: 'Easier to see from the sofa'},
] as const;

const labelOf = (choices: readonly {value: string; label: string}[], value: string) =>
  choices.find(choice => choice.value === value)?.label ?? value;

export default function GammaHomeSettingsSection() {
  const heroStyle = useGammaHomeStore(state => state.heroStyle);
  const posterSize = useGammaHomeStore(state => state.posterSize);
  const focusGlow = useGammaHomeStore(state => state.focusGlow);
  const setHeroStyle = useGammaHomeStore(state => state.setHeroStyle);
  const setPosterSize = useGammaHomeStore(state => state.setPosterSize);
  const setFocusGlow = useGammaHomeStore(state => state.setFocusGlow);
  const [dialog, setDialog] = useState<'hero' | 'poster' | null>(null);

  return (
    <>
      <SettingsSection title="TV home">
        <SettingsRow
          title="Featured banner"
          description={labelOf(HERO_STYLES, heroStyle)}
          icon="television-play"
          onPress={() => setDialog('hero')}
        />
        <SettingsRow
          title="Poster size"
          description={labelOf(POSTER_SIZES, posterSize)}
          icon="image-size-select-large"
          onPress={() => setDialog('poster')}
        />
        <SettingsSwitchRow
          title="Focus zoom and glow"
          description="Smoothly enlarge the selected poster with an accent glow"
          value={focusGlow}
          divider={false}
          onValueChange={setFocusGlow}
        />
      </SettingsSection>
      {dialog === 'hero' && (
        <SettingsChoiceDialog
          title="Featured banner"
          choices={HERO_STYLES}
          selected={heroStyle}
          onSelect={value => {
            setHeroStyle(value as HeroStyle);
            setDialog(null);
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog === 'poster' && (
        <SettingsChoiceDialog
          title="Poster size"
          choices={POSTER_SIZES}
          selected={posterSize}
          onSelect={value => {
            setPosterSize(value as PosterSize);
            setDialog(null);
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
    </>
  );
}

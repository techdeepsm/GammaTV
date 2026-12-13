// "Languages & TV extras" section of Player settings.
import React, {useState} from 'react';
import SettingsChoiceDialog from '../components/ui/SettingsChoiceDialog';
import SettingsRow from '../components/ui/SettingsRow';
import SettingsSection from '../components/ui/SettingsSection';
import SettingsSwitchRow from '../components/ui/SettingsSwitchRow';
import {
  MAX_AUDIO_LANGUAGES,
  PLAYER_LANGUAGES,
  type SubtitleDefault,
  getPreferredAudioLanguages,
  getSubtitleDefault,
  isAutoSkipIntroEnabled,
  isPlayerClockEnabled,
  setAutoSkipIntroEnabled,
  setPlayerClockEnabled,
  setPreferredAudioLanguages,
  setSubtitleDefault,
} from './playerPreferences';

const ORDINALS = ['First', 'Second', 'Third'];
const NONE = 'none';

const subtitleLabel = (value: SubtitleDefault) =>
  value === 'auto'
    ? 'Last used'
    : value === 'off'
      ? 'Off'
      : value.slice('language:'.length);

export default function GammaPlayerSettingsSection() {
  const [audio, setAudio] = useState(() => getPreferredAudioLanguages());
  const [subtitle, setSubtitle] = useState<SubtitleDefault>(() => getSubtitleDefault());
  const [autoSkip, setAutoSkip] = useState(() => isAutoSkipIntroEnabled());
  const [clock, setClock] = useState(() => isPlayerClockEnabled());
  const [editingAudio, setEditingAudio] = useState<number | null>(null);
  const [editingSubtitle, setEditingSubtitle] = useState(false);

  // A slot is shown once every slot before it has a language.
  const audioSlots = Math.min(MAX_AUDIO_LANGUAGES, audio.length + 1);

  const audioChoices = (slot: number) => [
    {
      value: NONE,
      label: slot === 0 ? 'No preference' : 'None',
      description:
        slot === 0 ? 'Use the last audio track you picked' : 'Stop at the languages above',
    },
    ...PLAYER_LANGUAGES.filter(
      language => language === audio[slot] || !audio.includes(language),
    ).map(language => ({
      value: language,
      label: language,
      description: slot === 0 ? 'Play this audio when the stream has it' : 'Used when the languages above are missing',
    })),
  ];

  const subtitleChoices = [
    {value: 'auto', label: 'Last used', description: 'Pick the subtitle language you used last'},
    {value: 'off', label: 'Off', description: 'Start every video without subtitles'},
    ...PLAYER_LANGUAGES.map(language => ({
      value: `language:${language}`,
      label: language,
      description: 'Turn on these subtitles when the stream has them',
    })),
  ];

  return (
    <>
      <SettingsSection title="Languages">
        {Array.from({length: audioSlots}, (_, slot) => (
          <SettingsRow
            key={'audio:' + slot}
            title={`${ORDINALS[slot]} audio language`}
            description={
              audio[slot] ??
              (slot === 0 ? 'No preference: the last audio track you picked' : 'Not set')
            }
            icon="volume-high"
            onPress={() => setEditingAudio(slot)}
          />
        ))}
        <SettingsRow
          title="Default subtitles"
          description={`${subtitleLabel(subtitle)}. A choice saved for a title still wins.`}
          icon="subtitles-outline"
          divider={false}
          onPress={() => setEditingSubtitle(true)}
        />
      </SettingsSection>
      <SettingsSection title="TV extras">
        <SettingsSwitchRow
          title="Auto-skip intros and recaps"
          description="Jump past intros and recaps when the source marks them"
          value={autoSkip}
          onValueChange={next => {
            setAutoSkipIntroEnabled(next);
            setAutoSkip(next);
          }}
        />
        <SettingsSwitchRow
          title="Clock in player"
          description="Show the time and when the video ends while controls are visible"
          value={clock}
          divider={false}
          onValueChange={next => {
            setPlayerClockEnabled(next);
            setClock(next);
          }}
        />
      </SettingsSection>

      {editingAudio !== null && (
        <SettingsChoiceDialog
          title={`${ORDINALS[editingAudio]} audio language`}
          choices={audioChoices(editingAudio)}
          selected={audio[editingAudio] ?? NONE}
          scrollable
          onSelect={value => {
            const next = audio.slice(0, editingAudio);
            if (value !== NONE) {
              next.push(value, ...audio.slice(editingAudio + 1).filter(item => item !== value));
            }
            setPreferredAudioLanguages(next);
            setAudio(getPreferredAudioLanguages());
            setEditingAudio(null);
          }}
          onDismiss={() => setEditingAudio(null)}
        />
      )}
      {editingSubtitle && (
        <SettingsChoiceDialog
          title="Default subtitles"
          choices={subtitleChoices}
          selected={subtitle}
          scrollable
          onSelect={value => {
            setSubtitleDefault(value as SubtitleDefault);
            setSubtitle(value as SubtitleDefault);
            setEditingSubtitle(false);
          }}
          onDismiss={() => setEditingSubtitle(false)}
        />
      )}
    </>
  );
}

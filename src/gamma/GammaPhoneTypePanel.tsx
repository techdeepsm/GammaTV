// GammaTV TV search: "Type from your phone" panel. Shows a QR code for the
// phone to open, and passes every letter typed there into the search box.
import React, {useEffect, useRef, useState} from 'react';
import {BackHandler, View} from 'react-native';
import AppText from '../components/ui/Text';
import {TVFocusable} from '../components/tv';
import GammaQRCode from './GammaQRCode';
import {GAMMA_SKY} from './GammaHomeUI';
import {
  formatPhoneTypeCode,
  newPhoneTypeCode,
  onPhoneTypeEvent,
  startPhoneTyping,
  stopPhoneTyping,
  type PhoneTypeSession,
} from './phoneTyping';

interface Props {
  onText: (text: string) => void;
  onSubmit: (text: string) => void;
  onClose: () => void;
}

export default function GammaPhoneTypePanel({onText, onSubmit, onClose}: Props) {
  const [code] = useState(newPhoneTypeCode);
  const [session, setSession] = useState<PhoneTypeSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const handlers = useRef({onText, onSubmit});
  handlers.current = {onText, onSubmit};

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  useEffect(() => {
    let alive = true;
    const unsubscribe = onPhoneTypeEvent(event => {
      if (event.type === 'connect') setConnected(true);
      else if (event.type === 'text') {
        setConnected(true);
        handlers.current.onText(event.text);
      } else if (event.type === 'submit') {
        setConnected(true);
        handlers.current.onSubmit(event.text);
      }
    });
    startPhoneTyping(code)
      .then(result => {
        if (alive) setSession(result);
      })
      .catch(() => {
        if (alive) setError('Phone typing needs the TV to be on Wi-Fi or a wired network.');
      });
    return () => {
      alive = false;
      unsubscribe();
      stopPhoneTyping();
    };
  }, [code]);

  return (
    <View
      style={{
        position: 'absolute',
        top: 24,
        right: 32,
        width: 340,
        borderRadius: 22,
        padding: 22,
        backgroundColor: 'rgba(16,24,48,0.97)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        zIndex: 20,
        elevation: 20,
      }}>
      <AppText role="titleLarge" style={{color: '#fff', fontWeight: '700'}}>
        Type from your phone
      </AppText>
      <AppText role="bodyMedium" style={{color: 'rgba(255,255,255,0.7)', marginTop: 6, lineHeight: 20}}>
        Scan this with your phone's camera. Your phone and TV need to be on the same Wi-Fi.
      </AppText>
      {session ? (
        <>
          <View style={{alignItems: 'center', marginTop: 16}}>
            <View style={{padding: 10, backgroundColor: '#fff', borderRadius: 14}}>
              <GammaQRCode value={session.url} size={176} />
            </View>
          </View>
          <AppText role="bodySmall" style={{color: 'rgba(255,255,255,0.6)', marginTop: 14, textAlign: 'center'}}>
            Or type this in your phone's browser
          </AppText>
          <AppText role="titleMedium" style={{color: '#fff', marginTop: 4, textAlign: 'center', fontWeight: '700'}}>
            {session.shortUrl}
          </AppText>
          <AppText role="bodySmall" style={{color: 'rgba(255,255,255,0.5)', marginTop: 2, textAlign: 'center'}}>
            Code {formatPhoneTypeCode(code)}
          </AppText>
          <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12}}>
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                marginRight: 8,
                backgroundColor: connected ? '#3CCB7F' : GAMMA_SKY,
              }}
            />
            <AppText role="bodySmall" style={{color: connected ? '#8FE3B0' : GAMMA_SKY}}>
              {connected ? 'Phone connected' : 'Waiting for your phone'}
            </AppText>
          </View>
        </>
      ) : (
        <AppText role="bodyMedium" style={{color: error ? '#FFB4A9' : 'rgba(255,255,255,0.7)', marginTop: 18}}>
          {error ?? 'Getting the code ready…'}
        </AppText>
      )}
      <TVFocusable
        onPress={onClose}
        hasTVPreferredFocus
        borderRadius={14}
        style={{
          marginTop: 18,
          height: 46,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255,255,255,0.1)',
        }}>
        <AppText role="labelLarge" style={{color: '#fff'}}>
          Close
        </AppText>
      </TVFocusable>
    </View>
  );
}

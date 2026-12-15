// GammaTV: phone typing for the TV search box. The native side serves a small
// page on the home Wi-Fi; the phone opens it from a QR code and every letter
// typed there arrives here as an event.
import {DeviceEventEmitter, NativeModules, Platform} from 'react-native';

export interface PhoneTypeEvent {
  type: 'text' | 'submit' | 'connect';
  text: string;
}

export interface PhoneTypeSession {
  url: string;
  host: string;
  /** Address to type by hand, without http. */
  shortUrl: string;
}

interface PhoneTypeNative {
  start: (code: string) => Promise<PhoneTypeSession>;
  stop: () => void;
}

const native = (): PhoneTypeNative | undefined =>
  Platform.OS === 'android' ? (NativeModules.GammaPhoneType as PhoneTypeNative | undefined) : undefined;

export const isPhoneTypingAvailable = (): boolean => Boolean(native());

/** A fresh 6-digit code for each session, so an old QR code stops working. */
export const newPhoneTypeCode = (): string =>
  String(Math.floor(100000 + Math.random() * 900000));

export const formatPhoneTypeCode = (code: string): string =>
  code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;

export async function startPhoneTyping(code: string): Promise<PhoneTypeSession> {
  const module = native();
  if (!module) throw new Error('Phone typing is not available on this device');
  return module.start(code);
}

export function stopPhoneTyping(): void {
  native()?.stop();
}

export function onPhoneTypeEvent(listener: (event: PhoneTypeEvent) => void) {
  const subscription = DeviceEventEmitter.addListener('GammaPhoneType', (event: PhoneTypeEvent) => {
    if (event && (event.type === 'text' || event.type === 'submit' || event.type === 'connect')) {
      listener({type: event.type, text: typeof event.text === 'string' ? event.text : ''});
    }
  });
  return () => subscription.remove();
}

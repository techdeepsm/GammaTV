// Storage used by GammaTV settings: the app's main MMKV store, reached through
// the storage index so tests that mock '../lib/storage' also cover GammaTV.
// Every call tolerates a missing backend and falls back to the default.
import * as storage from '../lib/storage';

type Backend = {
  getString?: (key: string) => string | undefined;
  setString?: (key: string, value: string) => void;
  getBool?: (key: string, defaultValue?: boolean) => boolean;
  setBool?: (key: string, value: boolean) => void;
  getObject?: <T>(key: string) => T | undefined;
  setObject?: <T>(key: string, value: T) => void;
};

const backend = (): Backend | undefined =>
  (storage as unknown as {mainStorage?: Backend}).mainStorage;

export const gammaStorage = {
  getString: (key: string): string | undefined => backend()?.getString?.(key),
  setString: (key: string, value: string): void => backend()?.setString?.(key, value),
  getBool: (key: string, defaultValue: boolean): boolean => {
    const store = backend();
    return store?.getBool ? store.getBool(key, defaultValue) : defaultValue;
  },
  setBool: (key: string, value: boolean): void => backend()?.setBool?.(key, value),
  getObject: <T,>(key: string): T | undefined => backend()?.getObject?.<T>(key),
  setObject: <T,>(key: string, value: T): void => backend()?.setObject?.(key, value),
};

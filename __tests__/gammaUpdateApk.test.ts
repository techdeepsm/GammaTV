import {pickUpdateApk} from '../src/lib/services/appUpdateReleases';
import {updateDialogMessage} from '../src/gamma/updateNotes';

const assets = [
  {name: 'GammaMobile-v5.7.0-gamma.12-mobile-universal.apk', browser_download_url: 'https://example.invalid/m.apk'},
  {name: 'GammaTV-v5.7.0-gamma.12-tv-universal.apk', browser_download_url: 'https://example.invalid/t.apk'},
];

describe('pickUpdateApk', () => {
  it('gives the TV app the TV file', () => {
    expect(pickUpdateApk(assets, 'tv')?.name).toBe('GammaTV-v5.7.0-gamma.12-tv-universal.apk');
  });

  it('gives the phone app the phone file, even though the app name has TV in it', () => {
    expect(pickUpdateApk(assets, 'mobile')?.name).toBe('GammaMobile-v5.7.0-gamma.12-mobile-universal.apk');
  });

  it('never falls back to the other device file', () => {
    expect(pickUpdateApk([assets[0]], 'tv')).toBeUndefined();
    expect(pickUpdateApk([assets[1]], 'mobile')).toBeUndefined();
    expect(pickUpdateApk(undefined, 'tv')).toBeUndefined();
  });

  it('says when the update switches a TV from the phone version', () => {
    expect(updateDialogMessage('', 'v1', 'tv', 'mobile')).toContain('switches you to the TV version');
    expect(updateDialogMessage('', 'v1', 'mobile', 'tv')).toContain('switches you to the phone version');
    expect(updateDialogMessage('', 'v1', 'tv', 'tv')).not.toContain('switches');
  });

  it('says which version the dialog downloads', () => {
    expect(updateDialogMessage('', 'v1', 'tv')).toContain('downloads the TV version');
    expect(updateDialogMessage('', 'v1', 'mobile')).toContain('downloads the phone version');
  });
});

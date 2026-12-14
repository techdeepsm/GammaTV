<p align="center">
  <img src="assets/tv-banner.png" alt="GammaTV" width="480">
</p>

# GammaTV

GammaTV is a personal build of the Vega streaming app, made for Android TV and phones. It has its own name, icon and Electric blue look, and a few extras for watching from the sofa.

### Features
- Stream and download from the providers you add.
- A TV app for Android TV (built for a Xiaomi TV) and a phone and tablet app, from the same code.
- Cinematic featured banner on TV, with poster size and focus glow settings.
- Preferred audio languages (up to three), default subtitles and auto-skip of intros and recaps.
- Clock and "Ends at" time in the player.
- Cast support (Google Cast and DLNA), watchlist, and external player and downloader support.
- Updates itself from this repository's releases.

___

## Download

Get the newest APKs from the [latest release](https://github.com/techdeepsm/GammaTV/releases/latest). Each release has two files:

| File | For |
| --- | --- |
| `GammaTV-v…-tv-universal.apk` | Android TV and TV boxes |
| `GammaMobile-v…-mobile-universal.apk` | Phones and tablets |

Both are universal APKs (armeabi-v7a and arm64-v8a) and use the package name `com.gammatv.app`, so GammaTV installs next to Vega without replacing it. Once installed, the app finds new releases here by itself.

___

## How it's built

Every push to `main` runs the **GammaTV build** workflow in GitHub Actions. It builds the TV and phone APKs, signs them and publishes both in one release. You can also run it by hand from the Actions tab.

What GammaTV changes, how to rename or recolor it, and how to set up the signing secrets are in [GAMMATV.md](GAMMATV.md).

### Build on your computer
1. Set up a React Native environment. [Guide](https://reactnative.dev/docs/set-up-your-environment)
2. Clone this repository and install:
   ```bash
   git clone https://github.com/techdeepsm/GammaTV.git
   cd GammaTV
   npm install
   ```
3. Generate the Android project. Use `EXPO_TV=1` for the TV app and `EXPO_TV=0` for the phone app:
   ```bash
   EXPO_TV=1 npx expo prebuild -p android --clean
   ```
4. Run it on a connected device:
   ```bash
   npm run android
   ```

## Stack
React Native, TypeScript, Expo modules, React Navigation, NativeWind, React Native Video and MMKV storage.

___

## Credits and license

GammaTV is based on [Vega](https://github.com/vega-org/vega-app) by vega-org, which is licensed under the PolyForm Noncommercial License 1.0.0. GammaTV keeps that license (see [LICENSE](LICENSE) and [NOTICE](NOTICE)). It is for personal, non-commercial use only: don't sell it, charge for it or add ads.

> [!IMPORTANT]
> GammaTV does not host, store or provide any media content, and it is not affiliated with any provider or extension. Everything you watch comes from third-party sources that you add yourself.

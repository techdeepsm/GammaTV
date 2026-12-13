# GammaTV

GammaTV is a personal Android TV build of [Vega](https://github.com/vega-org/vega-app), made for a Xiaomi TV. It keeps everything Vega does and adds the changes below.

Vega is licensed under the PolyForm Noncommercial License 1.0.0 (see `LICENSE`). GammaTV is for personal, non-commercial use: don't sell it, charge for it or add ads.

## What's different from Vega

**Branding**
- The app is called GammaTV, with its own launcher icon, Android TV banner, splash screen and an Electric blue (`#3D8BFF`) default accent.
- The Android package is `com.gammatv.app`, so GammaTV installs next to Vega instead of replacing it.
- GammaTV does not contact upstream Vega's update services. Vega's over-the-air JavaScript updates are switched off, because they would replace GammaTV's code with plain Vega. The in-app updater, remote defaults and startup notice all read from your own GitHub fork.

**Player** (Settings › Player › *Languages* and *TV extras*)
- **Preferred audio languages.** Choose up to three, for example Hindi, then English. The player picks the first one the stream has. It matches language codes (`hin`, `hi`) and track titles such as "Hindi 5.1".
- **Default subtitles.** Choose *Last used*, *Off* or a language. A subtitle choice you saved for one title still wins.
- **Auto-skip intros and recaps** when the source marks them. Each one is skipped only once per episode, so you can seek back into it. Outros and credits are never skipped automatically.
- **Clock in player.** Shows the current time and "Ends at" while the controls are visible. It's on by default on TV.

**TV home** (Settings › Appearance › *TV home*)
- **Cinematic featured banner.** A tall banner with the logo or title, a rating chip, genres and a three-line story on the left, the poster on the right, and a *Next* button to cycle featured titles with the remote. *Classic* brings back Vega's centered banner.
- **Poster size.** Small, Medium (default) or Large, for viewing from the sofa.
- **Focus zoom and glow.** The selected poster grows smoothly and gets a soft accent halo.

Nearly all of GammaTV's code is in `src/gamma/` and `gamma.config.js`. Changes to Vega's own files are small and marked with `GammaTV:` comments, so upstream updates merge cleanly.

## Rename or recolor

Edit `gamma.config.js` (name, package, accent). Then regenerate the icon, banners and splash. Run this from the repo root with Python 3, after `pip install cairosvg fonttools pillow`:

```bash
python3 scripts/gammatv/make_brand.py . /tmp/gammatv-preview
```

Don't change `androidPackage` after you've installed the app. Android would treat it as a different app, and your library and settings would stay behind in the old one.

## Build the APK with GitHub Actions

1. Create a new GitHub repository, for example `gammatv`. Make it **private** if you like; Actions works either way.
2. Unzip this project, open a terminal in its folder and push it. Vega's full history comes along, so upstream updates merge cleanly later:
   ```bash
   git remote add origin https://github.com/<you>/gammatv.git
   git push -u origin main
   ```
3. *(Recommended, do this before the first install.)* Add your own signing key. Without one, builds are signed with the public Android debug key. Updates still install fine, but switching to your own key later means uninstalling first.
   ```bash
   keytool -genkeypair -v -keystore gammatv.keystore -alias gammatv -keyalg RSA -keysize 2048 -validity 10000
   base64 -w0 gammatv.keystore > gammatv.keystore.b64   # macOS: base64 -i gammatv.keystore
   ```
   In the repo, open **Settings › Secrets and variables › Actions** and add `KEYSTORE_BASE64` (the contents of the `.b64` file), `KEYSTORE_PASSWORD`, `KEY_ALIAS` (`gammatv`) and `KEY_PASSWORD`. Keep `gammatv.keystore` somewhere safe and never commit it.
4. Open **Actions › Build GammaTV › Run workflow**. The first run takes about 60–90 minutes because it compiles the 32-bit FFmpeg libraries; later runs reuse that cache.
5. Download the APK from the run's **Artifacts**, or from **Releases**. Each build is published as `GammaTV-v<version>-tv-universal.apk`.

The APK is universal ARM (32- and 64-bit), so it runs on any Xiaomi TV or Mi Box with Android TV 9 or newer.

## Install on the Xiaomi TV

1. On the TV: **Settings › Device Preferences › Security & restrictions › Unknown sources**, and allow the app you'll install from (File Manager or *Send files to TV*).
2. Get the APK onto the TV:
   - **USB stick:** copy the APK, plug it into the TV and open it with the TV's file manager; or
   - **Send files to TV:** install it from the Play Store on both your phone and the TV, then send the APK.
3. Open the APK and choose **Install**. GammaTV appears on the home screen with its banner.

**Updates:** on the TV, open **Settings › About & updates › Check for updates**. GammaTV checks *your* repository's Releases and can download and install the new APK.

## Get new Vega features later

The `upstream` remote already points at Vega:

```bash
git fetch upstream
git merge upstream/main
git push
```

Upstream's own build workflows were removed from this fork, because they need Vega's secrets. If a merge brings one back, delete it again.

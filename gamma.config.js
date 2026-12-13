// GammaTV brand settings. Everything that makes this fork "GammaTV" instead of
// "Vega" is read from here, so a rename or recolor is a one-file change.
//
// Values can be overridden at build time with environment variables, which is
// what the GitHub Actions workflow does for the update repository.

module.exports = {
  appName: 'GammaTV',
  slug: 'gammatv',

  // A different Android package from Vega (com.vega / vega.app), so GammaTV
  // installs next to Vega instead of replacing it. Never change this after you
  // have installed the app, or Android treats it as a new app and your
  // watch history, library and settings stay behind in the old one.
  androidPackage: process.env.GAMMA_PACKAGE || 'com.gammatv.app',
  scheme: 'gammatv',

  // Theme accent (Electric blue) and the launcher icon background.
  accent: '#3D8BFF',
  iconBackground: '#0A1022',

  // GitHub repository ("owner/repo") whose Releases the in-app updater checks.
  // GitHub Actions fills this in automatically with your fork's name.
  updateRepo:
    process.env.GAMMA_UPDATE_REPO || process.env.GITHUB_REPOSITORY || '',
};

// GammaTV brand values at runtime. They come from gamma.config.js through
// app.config.js "extra", so the JavaScript and the native build always agree.
import {getEmbeddedAppExtra} from '../lib/appBuildConfig';

type GammaExtra = {
  gammaAppName?: string;
  gammaAccent?: string;
  gammaUpdateRepo?: string;
};

const extra = (): GammaExtra => getEmbeddedAppExtra() as GammaExtra;

export const GAMMA_FALLBACK_NAME = 'GammaTV';
export const GAMMA_FALLBACK_ACCENT = '#3D8BFF';

export const getAppName = (): string =>
  extra().gammaAppName?.trim() || GAMMA_FALLBACK_NAME;

export const getBrandAccent = (): string => {
  const accent = extra().gammaAccent?.trim() || '';
  return /^#[0-9a-f]{6}$/i.test(accent) ? accent : GAMMA_FALLBACK_ACCENT;
};

/**
 * "owner/repo" of the GitHub fork that publishes GammaTV releases, or '' when
 * the build did not record one (a local build). The updater, remote defaults
 * and startup notice only talk to this repository, never to upstream Vega.
 */
export const getUpdateRepo = (): string => {
  const repo = extra().gammaUpdateRepo?.trim() || '';
  return /^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : '';
};

export const getRepoUrl = (): string => {
  const repo = getUpdateRepo();
  return repo ? `https://github.com/${repo}` : '';
};

/** A file from the main branch of the fork, served by jsDelivr's GitHub CDN. */
export const getRepoCdnFileUrl = (file: string): string => {
  const repo = getUpdateRepo();
  return repo ? `https://cdn.jsdelivr.net/gh/${repo}@main/${file}` : '';
};

// GammaTV: the player's own theme can hand back near-white, which would hide
// a white icon on the play button. Use the brand blue for near-white colors.
export const playerAccent = (color?: string): string => {
  const m = /^#([0-9a-f]{6})$/i.exec(color ?? '');
  if (!m) {
    return getBrandAccent();
  }
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const light = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return light > 0.88 ? getBrandAccent() : color!;
};

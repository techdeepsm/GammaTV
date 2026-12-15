// GammaTV: the text of the "Update available" dialog, taken from the
// release notes that the build writes into each GitHub release.

const MAX_LINES = 14;
const FALLBACK = '- Fixes and improvements.';

/** The "What's new" part of a release body, without the commit list or install steps. */
export const whatsNew = (body?: string | null): string => {
  const text = String(body ?? '').replace(/\r\n/g, '\n');
  const cut = text.search(/^\s*(#+\s*)?(All changes since|Install)\b/im);
  const head = (cut >= 0 ? text.slice(0, cut) : text)
    .replace(/^\s*(#+\s*)?What's new\s*\n/i, '')
    .trim();
  if (!head || /^GammaTV build \d+ from commit/i.test(head)) {
    return FALLBACK;
  }
  const lines = head.split('\n').map(line => line.trimEnd());
  const kept = lines.slice(0, MAX_LINES);
  if (lines.length > MAX_LINES) kept.push('- And more.');
  return kept.join('\n');
};

export const updateDialogMessage = (
  body: string | null | undefined,
  newVersion: string,
  target?: 'tv' | 'mobile',
): string =>
  [
    `GammaTV ${newVersion.replace(/^v/i, 'v')} is ready to install.`,
    ...(target
      ? [
          target === 'tv'
            ? 'This is the TV app, so it downloads the TV version.'
            : 'This is the phone app, so it downloads the phone version.',
        ]
      : []),
    '',
    "**What's new**",
    whatsNew(body),
    '',
    'Update now for a smoother, better experience.',
  ].join('\n');

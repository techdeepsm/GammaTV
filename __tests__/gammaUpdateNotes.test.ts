import {updateDialogMessage, whatsNew} from '../src/gamma/updateNotes';

const body = [
  "### What's new",
  '',
  '**New premium home**',
  '- Wide Continue watching cards.',
  '',
  '### All changes since v5.7.0-gamma.9',
  '- Some commit',
  '',
  '### Install',
  '- TV: file.apk',
].join('\n');

describe('GammaTV update notes', () => {
  it('keeps only the what is new part', () => {
    expect(whatsNew(body)).toBe('**New premium home**\n- Wide Continue watching cards.');
  });

  it('falls back for old release bodies', () => {
    expect(whatsNew('GammaTV build 9 from commit abc.\n- TV: x.apk')).toBe('- Fixes and improvements.');
    expect(whatsNew(undefined)).toBe('- Fixes and improvements.');
  });

  it('builds the dialog text', () => {
    const message = updateDialogMessage(body, 'v5.7.0-gamma.10');
    expect(message).toContain('GammaTV v5.7.0-gamma.10 is ready to install.');
    expect(message).toContain("**What's new**");
    expect(message).toContain('Wide Continue watching cards.');
    expect(message).toContain('Update now for a smoother, better experience.');
    expect(message).not.toContain('Some commit');
  });
});

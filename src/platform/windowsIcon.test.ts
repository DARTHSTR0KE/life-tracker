import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// Windows remembers icons by file name: a new picture under the old name can keep showing the old one.
it('the installed icon file is named after its picture, in the installer and in the shortcuts', () => {
  const name = `ro-face-${createHash('sha256').update(readFileSync('src-tauri/icons/icon.ico')).digest('hex').slice(0, 8)}.ico`;
  const conf = JSON.parse(readFileSync('src-tauri/tauri.conf.json', 'utf8'));
  expect(conf.bundle.resources).toEqual({ 'icons/icon.ico': name });
  expect(readFileSync('src-tauri/windows/hooks.nsh', 'utf8')).toContain(`!define LT_ICON "${name}"`);
});

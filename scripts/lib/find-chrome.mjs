import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

/**
 * Locate a Chromium/Chrome executable for the optional browser evidence
 * scripts (scripts/hosted-browser-check.mjs, scripts/live-testnet-check.mjs).
 * Set CHROME_PATH to override. Falls back to common Chrome/Edge locations and
 * Playwright's local browser cache; returns null when none is found.
 */
export function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const candidates = [];
  if (process.platform === 'win32') {
    const pf = process.env.ProgramFiles || 'C:/Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:/Program Files (x86)';
    const local = process.env.LOCALAPPDATA || '';
    candidates.push(
      path.join(pf, 'Google/Chrome/Application/chrome.exe'),
      path.join(pf86, 'Google/Chrome/Application/chrome.exe'),
      path.join(pf, 'Microsoft/Edge/Application/msedge.exe'),
      path.join(pf86, 'Microsoft/Edge/Application/msedge.exe'),
    );
    const ms = local ? path.join(local, 'ms-playwright') : '';
    if (ms && existsSync(ms)) {
      for (const dir of readdirSync(ms)) {
        candidates.push(path.join(ms, dir, 'chrome-win64', 'chrome.exe'));
        candidates.push(path.join(ms, dir, 'chrome-win', 'chrome.exe'));
      }
    }
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    );
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser');
  }
  return candidates.find((candidate) => existsSync(candidate)) || null;
}

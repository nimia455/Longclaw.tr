import {
  probeStaticDownloadAsset,
  resolveStaticFrontendOrigin,
  sanitizeAndroidAppUrl,
} from './androidPackager.ts';
import { getStaticWindowsExeUrl } from './windowsExeBuilder.ts';

export { fetchPrebuiltWindowsExe, getStaticWindowsExeUrl } from './windowsExeBuilder.ts';

export async function getDesktopProjectSummary() {
  const staticOrigin = resolveStaticFrontendOrigin();
  const exeUrl = getStaticWindowsExeUrl(staticOrigin);
  const probe = await probeStaticDownloadAsset(exeUrl);

  return {
    appId: 'app.longclaw.desktop',
    versionName: '1.3.0',
    runtime: 'NSIS Setup Wizard · Native Win32 Longclaw.exe',
    platforms: ['Windows 10/11 (Setup .exe)', 'macOS (Universal .dmg)', 'Linux (.AppImage / .deb)'],
    globalShortcut: 'Ctrl+Shift+L / Cmd+Shift+L',
    projectFileCount: 0,
    projectSourceUrl: 'https://github.com/nimia455/Longclaw.tr/tree/main/desktop',
    hasOneClickWinExe: probe.available,
    oneClickWinExeUrl: '/api/desktop/download-exe',
    hasPrebuiltWinExe: probe.available,
    prebuiltWinExeUrl: probe.available ? exeUrl : null,
    prebuiltWinBytes: probe.bytes,
  };
}

/**
 * Generates a zero-dependency Windows 10/11 PC Setup & Standalone App Launcher (.cmd).
 * Creates real Desktop & Start Menu shortcuts pointing to Longclaw in borderless Edge/Chrome App Mode
 * and launches Longclaw Desktop immediately.
 */
export function createWindowsQuickSetupScript(appUrlRaw?: string): string {
  const safeAppUrl = sanitizeAndroidAppUrl(appUrlRaw);
  const launchUrl = `${safeAppUrl}/app?source=pc_windows_setup`;

  return [
    '@echo off',
    'setlocal EnableDelayedExpansion',
    'title Longclaw 1.3 - Windows PC Setup',
    'echo.',
    'echo  =================================================',
    'echo   Longclaw 1.3 - Windows PC Quick Setup',
    'echo  =================================================',
    'echo.',
    `set "LC_URL=${launchUrl}"`,
    'set "LC_BROWSER="',
    '',
    'for %%B in (',
    '  "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"',
    '  "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"',
    '  "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"',
    '  "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"',
    '  "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"',
    '  "%ProgramFiles%\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"',
    ') do (',
    '  if not defined LC_BROWSER if exist %%~B set "LC_BROWSER=%%~B"',
    ')',
    '',
    'if not defined LC_BROWSER (',
    '  echo  Opening Longclaw in your default browser...',
    '  start "" "%LC_URL%"',
    '  exit /b 0',
    ')',
    '',
    'echo  [1/2] Creating Desktop and Start Menu shortcuts for Longclaw...',
    'set "LC_ARGS=--app=%LC_URL%"',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command ^',
    '  "$ws = New-Object -ComObject WScript.Shell; ^',
    '   $desk = [Environment]::GetFolderPath(\'Desktop\'); ^',
    '   $start = Join-Path $env:APPDATA \'Microsoft\\Windows\\Start Menu\\Programs\'; ^',
    '   foreach ($dir in @($desk, $start)) { ^',
    '     if (Test-Path $dir) { ^',
    '       $lnk = $ws.CreateShortcut((Join-Path $dir \'Longclaw.lnk\')); ^',
    '       $lnk.TargetPath = $env:LC_BROWSER; ^',
    '       $lnk.Arguments = $env:LC_ARGS; ^',
    '       $lnk.Description = \'Longclaw 1.3 AI Workspace\'; ^',
    '       $lnk.Save(); ^',
    '     } ^',
    '   }"',
    '',
    'echo  [2/2] Launching Longclaw 1.3 PC App...',
    'start "" "%LC_BROWSER%" --app="%LC_URL%"',
    'echo.',
    'echo  Longclaw is installed on your Desktop and Start Menu.',
    'timeout /t 2 /nobreak >nul',
    'exit /b 0',
    '',
  ].join('\r\n');
}

import { resolveStaticFrontendOrigin } from './androidPackager.ts';

const WINDOWS_EXE_PATH = '/downloads/Longclaw-Setup-1.3.0.exe';
const FETCH_TIMEOUT_MS = 15_000;
const MAX_CACHE_ENTRIES = 4;

const installerCache = new Map<string, Buffer>();

function cacheInstaller(key: string, buf: Buffer): void {
  if (installerCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = installerCache.keys().next().value;
    if (oldest) installerCache.delete(oldest);
  }
  installerCache.set(key, buf);
}

function isValidWindowsPeExe(buf: Buffer): boolean {
  return buf.length > 50_000 && buf[0] === 0x4d && buf[1] === 0x5a;
}

export function getStaticWindowsExeUrl(staticOrigin?: string): string {
  const origin = staticOrigin || resolveStaticFrontendOrigin();
  return `${origin}${WINDOWS_EXE_PATH}`;
}

/**
 * Fetches the prebuilt Windows NSIS installer (`Longclaw-Setup-1.3.0.exe`) from
 * the static Cloudflare Pages frontend instead of compiling via `makensis` or
 * reading the local filesystem, making it fully compatible with Cloudflare Workers.
 */
export async function fetchPrebuiltWindowsExe(): Promise<{
  buffer: Buffer | null;
  sourceUrl: string;
}> {
  const sourceUrl = getStaticWindowsExeUrl();
  const cached = installerCache.get(sourceUrl);
  if (cached) {
    return { buffer: cached, sourceUrl };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(sourceUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!response.ok) {
      return { buffer: null, sourceUrl };
    }
    const arrayBuffer = await response.arrayBuffer();
    const buf = Buffer.from(arrayBuffer);
    if (!isValidWindowsPeExe(buf)) {
      return { buffer: null, sourceUrl };
    }
    cacheInstaller(sourceUrl, buf);
    return { buffer: buf, sourceUrl };
  } catch {
    return { buffer: null, sourceUrl };
  } finally {
    clearTimeout(timer);
  }
}

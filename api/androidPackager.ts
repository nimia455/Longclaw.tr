const DEFAULT_STATIC_FRONTEND_ORIGIN = 'https://longclawtr.pages.dev';
const HEAD_PROBE_TIMEOUT_MS = 3_000;

export function sanitizeAndroidPackageId(raw?: string): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '');
  if (/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(cleaned)) {
    return cleaned;
  }
  return 'app.longclaw.android';
}

export function sanitizeAndroidAppUrl(raw?: string): string {
  const candidate = String(raw || '').trim();
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return `${parsed.protocol}//${parsed.host}`;
    }
  } catch {
    // Fallback to default hosted Longclaw URL
  }
  return DEFAULT_STATIC_FRONTEND_ORIGIN;
}

/**
 * Resolves the trusted static frontend origin at request time from Worker env vars
 * (STATIC_FRONTEND_URL or APP_URL), falling back safely to Cloudflare Pages.
 */
export function resolveStaticFrontendOrigin(): string {
  const raw = (process.env.STATIC_FRONTEND_URL || process.env.APP_URL || '').trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // Ignore malformed env value and use default
    }
  }
  return DEFAULT_STATIC_FRONTEND_ORIGIN;
}

export async function probeStaticDownloadAsset(assetUrl: string): Promise<{
  available: boolean;
  bytes: number;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEAD_PROBE_TIMEOUT_MS);
  try {
    const res = await fetch(assetUrl, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!res.ok) {
      return { available: false, bytes: 0 };
    }
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    // Ignore SPA fallback HTML responses returned for missing files on Pages
    if (contentType.includes('text/html')) {
      return { available: false, bytes: 0 };
    }
    const bytes = Number(res.headers.get('content-length') || 0);
    return {
      available: true,
      bytes: Number.isFinite(bytes) && bytes > 0 ? bytes : 0,
    };
  } catch {
    return { available: false, bytes: 0 };
  } finally {
    clearTimeout(timer);
  }
}

export async function getAndroidProjectSummary() {
  const staticOrigin = resolveStaticFrontendOrigin();
  const apkUrl = `${staticOrigin}/downloads/longclaw-android.apk`;
  const probe = await probeStaticDownloadAsset(apkUrl);

  return {
    packageId: (process.env.ANDROID_PACKAGE_NAME || '').trim() || 'app.longclaw.android',
    versionName: '1.3.0',
    versionCode: 130,
    minSdk: 24,
    targetSdk: 35,
    language: 'Kotlin',
    gradleVersion: '8.9',
    projectFileCount: 0,
    projectSourceUrl: 'https://github.com/nimia455/Longclaw.tr/tree/main/android-app',
    hasPrebuiltApk: probe.available,
    prebuiltApkUrl: probe.available ? apkUrl : null,
    prebuiltApkBytes: probe.bytes,
  };
}

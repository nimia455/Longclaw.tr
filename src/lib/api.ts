function stripWrappingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizeApiBase(rawValue: string): string {
  const cleaned = stripWrappingQuotes(rawValue).replace(/\/+$/, '');
  if (!cleaned || cleaned === '/' || cleaned === '/api') {
    return '';
  }

  let candidate = cleaned;
  if (candidate.startsWith('//')) {
    candidate = `https:${candidate}`;
  } else if (!/^https?:\/\//i.test(candidate)) {
    // Reject relative paths like "/subpath" that are not a host; prepend protocol for bare domains
    if (candidate.startsWith('/')) {
      return '';
    }
    const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(candidate);
    candidate = `${isLocalHost ? 'http' : 'https'}://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    const trimmedPath = parsed.pathname.replace(/\/+$/, '').replace(/\/api$/i, '');
    return `${parsed.origin}${trimmedPath}`;
  } catch {
    return '';
  }
}

const BUILD_TIME_API_BASE = normalizeApiBase(String(import.meta.env.VITE_API_BASE_URL || ''));
const IS_STATIC_HOST_BUILD = String(import.meta.env.VITE_STATIC_HOST || '').toLowerCase() === 'true';

function readRuntimeApiBase(): string {
  if (typeof window === 'undefined') return '';
  const runtimeOverride = (window as unknown as { __LONGCLAW_API_BASE_URL__?: unknown })
    .__LONGCLAW_API_BASE_URL__;
  return typeof runtimeOverride === 'string' ? normalizeApiBase(runtimeOverride) : '';
}

function isKnownStaticOnlyHost(hostname: string): boolean {
  return (
    /\.pages\.dev$/i.test(hostname) ||
    /\.github\.io$/i.test(hostname) ||
    /\.netlify\.app$/i.test(hostname) ||
    /\.surge\.sh$/i.test(hostname)
  );
}

function isFullStackRuntimeHost(): boolean {
  if (IS_STATIC_HOST_BUILD) return false;
  if (import.meta.env.DEV) return true;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    host.endsWith('.vercel.app')
  );
}

export function getApiBaseUrl(): string {
  const configuredBase = readRuntimeApiBase() || BUILD_TIME_API_BASE;
  if (!configuredBase) return '';

  // Allow explicit runtime override even in dev/full-stack hosts, but keep same-origin relative on full-stack hosts when only build-time env is set
  if (!readRuntimeApiBase() && isFullStackRuntimeHost()) {
    return '';
  }

  if (typeof window !== 'undefined') {
    try {
      const parsed = new URL(configuredBase);
      if (parsed.origin === window.location.origin && (!parsed.pathname || parsed.pathname === '/')) {
        return '';
      }
    } catch {
      return '';
    }
  }
  return configuredBase;
}

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function isStaticHostWithoutBackend(): boolean {
  if (isFullStackRuntimeHost()) return false;
  if (getApiBaseUrl()) return false;
  if (IS_STATIC_HOST_BUILD) return true;
  if (typeof window === 'undefined') return false;
  return isKnownStaticOnlyHost(window.location.hostname);
}

/**
 * Static hosts (Cloudflare Pages, GitHub Pages, Netlify, etc.) return 404, 405 Method Not Allowed,
 * or an HTML SPA fallback when calling /api/* without a connected backend.
 */
export function isStaticHostErrorResponse(res: Response): boolean {
  if (isFullStackRuntimeHost()) return false;
  if (getApiBaseUrl()) return false;
  if (res.status === 404 || res.status === 405) return true;
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  return contentType.includes('text/html');
}

export function getStaticHostNotice(lang: 'en' | 'tr'): string {
  return lang === 'tr'
    ? 'Bu site şu anda arka uç sunucusu olmadan statik olarak barındırılıyor. Canlı Longclaw yanıtları için derleme zamanında VITE_API_BASE_URL tanımlayın veya tam sürüm sunucusunu kullanın.'
    : 'This site is running as a static frontend without a connected backend. Set VITE_API_BASE_URL at build time to connect an API server, or open the full-stack deployment.';
}

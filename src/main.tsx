import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Tier 1 Google Maps Platform demo-key quota defense (registered at module root before React mounts)
if (typeof window !== 'undefined') {
  const gmpWin = window as unknown as {
    gm_authFailure?: () => void;
    __lcGmpConsoleTapInstalled?: boolean;
  };
  gmpWin.gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };
  if (!gmpWin.__lcGmpConsoleTapInstalled) {
    gmpWin.__lcGmpConsoleTapInstalled = true;
    const origConsoleError = console.error;
    console.error = (...args: unknown[]) => {
      try {
        const msg = args
          .map((arg) => (typeof arg === 'string' ? arg : arg instanceof Error ? arg.message : String(arg)))
          .join(' ');
        if (/OverQuotaMapError|QuotaExceededError/i.test(msg)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      } catch {
        // Ignore logging inspection errors
      }
      origConsoleError.apply(console, args);
    };
  }
}

const isInsideCodePreviewSandbox =
  typeof window !== 'undefined' &&
  ((window as unknown as { __LC_BLOCKED_NESTED_PREVIEW__?: boolean })
    .__LC_BLOCKED_NESTED_PREVIEW__ === true ||
    (window.self !== window.top &&
      (window.origin === 'null' ||
        window.location.origin === 'null' ||
        window.name === 'longclaw-code-preview')));

function renderBootFallback(rootElement: HTMLElement, error: unknown) {
  const isDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const isTr =
    typeof document !== 'undefined' &&
    document.documentElement.lang?.toLowerCase().startsWith('tr');
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unexpected module initialization error.';

  createRoot(rootElement).render(
    <div
      className={`min-h-screen w-full flex items-center justify-center p-6 font-sans ${
        isDark ? 'bg-black text-white' : 'bg-white text-black'
      }`}
    >
      <div
        className={`max-w-md w-full rounded-2xl border p-6 text-center space-y-3 ${
          isDark ? 'border-neutral-800 bg-neutral-950' : 'border-neutral-200 bg-neutral-50'
        }`}
      >
        <h1 className="text-base font-semibold">
          {isTr ? 'Longclaw başlatılamadı' : 'Unable to start Longclaw'}
        </h1>
        <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
          {isTr
            ? 'Uygulama modülü yüklenirken beklenmeyen bir hata oluştu. Sayfayı yenileyerek tekrar deneyebilirsin.'
            : 'An unexpected error occurred while loading the application bundle. Try reloading the page.'}
        </p>
        {message && (
          <p
            className={`text-[11px] font-mono break-words rounded-lg px-3 py-2 ${
              isDark ? 'bg-neutral-900 text-neutral-300' : 'bg-neutral-100 text-neutral-700'
            }`}
          >
            {message}
          </p>
        )}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={`inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-medium cursor-pointer transition-opacity hover:opacity-85 ${
            isDark ? 'bg-white text-black' : 'bg-black text-white'
          }`}
        >
          {isTr ? 'Sayfayı Yenile' : 'Reload Page'}
        </button>
      </div>
    </div>
  );
}

const rootEl = document.getElementById('root');

if (rootEl) {
  if (isInsideCodePreviewSandbox) {
    try {
      window.parent.postMessage({ source: 'longclaw-preview-blocked' }, '*');
    } catch {}

    const isDark =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const isTr =
      typeof document !== 'undefined' &&
      document.documentElement.lang?.toLowerCase().startsWith('tr');

    createRoot(rootEl).render(
      <div
        className={`min-h-screen w-full flex items-center justify-center p-6 font-sans ${
          isDark ? 'bg-black text-white' : 'bg-white text-black'
        }`}
      >
        <div
          className={`max-w-sm w-full rounded-2xl border p-6 text-center space-y-2 ${
            isDark ? 'border-neutral-800 bg-neutral-950' : 'border-neutral-200 bg-neutral-50'
          }`}
        >
          <h2 className="text-sm font-semibold">
            {isTr ? 'Önizleme dışına yönlendirme engellendi' : 'Preview navigation blocked'}
          </h2>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
            {isTr
              ? 'Bu kod geçersiz bir rotaya veya üst uygulamaya yönlenmeye çalıştı. Önizlemeyi sıfırlamak için yeniden çalıştır.'
              : 'This snippet tried to navigate to an invalid route or the parent app. Click Re-run to reset the preview.'}
          </p>
        </div>
      </div>
    );
  } else {
    // Handle Vite chunk preload errors (e.g. after a fresh static deploy) without leaving a blank page
    if (typeof window !== 'undefined') {
      window.addEventListener('vite:preloadError', (event) => {
        event.preventDefault();
        try {
          const reloadKey = 'lc_chunk_preload_reloaded';
          if (!sessionStorage.getItem(reloadKey)) {
            sessionStorage.setItem(reloadKey, '1');
            window.location.reload();
          }
        } catch {
          // Ignore storage restrictions
        }
      });
    }

    // Load and mount App with ErrorBoundary and explicit boot-failure recovery so #root never stays blank
    import('./App.tsx')
      .then(({ default: App }) => {
        createRoot(rootEl).render(
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
        );

        // Register PWA service worker after the app mounts so SW issues can never block initial render
        import('virtual:pwa-register')
          .then(({ registerSW }) => {
            registerSW({ immediate: true });
          })
          .catch(() => {
            // Safe fallback when SW is unavailable in restricted contexts
          });
      })
      .catch((error) => {
        console.error('Longclaw failed to initialize:', error);
        renderBootFallback(rootEl, error);
      });
  }
}

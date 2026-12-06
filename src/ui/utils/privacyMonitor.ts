export interface PrivacySnapshot {
  monitoringActive: boolean;
  requestCount: number;
  observedUrls: string[];
}

type PrivacyListener = (snapshot: PrivacySnapshot) => void;

function isLocalBlobOrDataUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return lower.startsWith('blob:') || lower.startsWith('data:');
}

export class PrivacyMonitor {
  private active = false;
  private activeSincePerf = 0;
  private count = 0;
  private urls: string[] = [];
  private listeners = new Set<PrivacyListener>();
  private observer: PerformanceObserver | null = null;
  private teardownHooks: (() => void) | null = null;
  private attached = false;

  getSnapshot(): PrivacySnapshot {
    return {
      monitoringActive: this.active,
      requestCount: this.count,
      observedUrls: [...this.urls],
    };
  }

  subscribe(listener: PrivacyListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const l of this.listeners) {
      l(snap);
    }
  }

  private recordRequest(rawUrl: string): void {
    if (!this.active) return;
    if (!rawUrl || isLocalBlobOrDataUrl(rawUrl)) return;
    this.count += 1;
    if (this.urls.length < 10) {
      this.urls.push(rawUrl);
    }
    this.emit();
  }

  private attachPerformanceObserver(): void {
    if (!this.attached || this.observer || typeof PerformanceObserver === 'undefined' || typeof window === 'undefined') {
      return;
    }
    try {
      const observer = new PerformanceObserver((list) => {
        if (!this.active) return;
        for (const entry of list.getEntries()) {
          const res = entry as PerformanceResourceTiming;
          if (res.startTime < this.activeSincePerf) continue;
          if (res.initiatorType === 'fetch' || res.initiatorType === 'xmlhttprequest') continue;
          if (isLocalBlobOrDataUrl(res.name)) continue;
          try {
            const parsed = new URL(res.name, window.location.origin);
            const isOwnStaticChunk =
              parsed.origin === window.location.origin &&
              !parsed.search &&
              ((parsed.pathname.startsWith('/assets/') && res.initiatorType === 'script') ||
                parsed.pathname === '/manifest.webmanifest' ||
                parsed.pathname === '/sw.js' ||
                parsed.pathname.startsWith('/workbox-'));
            if (isOwnStaticChunk) {
              continue;
            }
          } catch {
            // Keep non-URL entries visible
          }
          this.recordRequest(res.name);
        }
      });
      observer.observe({ type: 'resource', buffered: false });
      this.observer = observer;
    } catch {
      // Ignore browsers that reject resource observer options
    }
  }

  markActivityStarted(): void {
    if (!this.active) {
      this.active = true;
      this.activeSincePerf =
        typeof performance !== 'undefined' && typeof performance.now === 'function'
          ? performance.now()
          : 0;
      this.attachPerformanceObserver();
      this.emit();
    }
  }

  resetCount(): void {
    this.count = 0;
    this.urls = [];
    this.emit();
  }

  attach(): () => void {
    if (typeof window === 'undefined') return () => {};
    if (this.teardownHooks) return this.teardownHooks;
    this.attached = true;

    const cleanups: Array<() => void> = [];

    const origFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
    if (origFetch) {
      const wrappedFetch: typeof window.fetch = (input, init) => {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.href
              : typeof Request !== 'undefined' && input instanceof Request
                ? input.url
                : String(input);
        this.recordRequest(url);
        return origFetch(input, init);
      };
      try {
        window.fetch = wrappedFetch;
        cleanups.push(() => {
          window.fetch = origFetch;
        });
      } catch {
        // Ignore locked window.fetch
      }
    }

    if (typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype) {
      const origOpen = XMLHttpRequest.prototype.open;
      const recordXhr = (rawUrl: string) => this.recordRequest(rawUrl);
      try {
        XMLHttpRequest.prototype.open = function (
          method: string,
          url: string | URL,
          async?: boolean,
          username?: string | null,
          password?: string | null,
        ) {
          recordXhr(typeof url === 'string' ? url : url.href);
          return origOpen.call(this, method, url, async ?? true, username ?? null, password ?? null);
        };
        cleanups.push(() => {
          XMLHttpRequest.prototype.open = origOpen;
        });
      } catch {
        // Ignore locked prototypes
      }
    }

    if (this.active) {
      this.attachPerformanceObserver();
    }

    this.teardownHooks = () => {
      this.attached = false;
      this.observer?.disconnect();
      this.observer = null;
      for (const fn of cleanups) fn();
      this.teardownHooks = null;
    };
    return this.teardownHooks;
  }
}

export const sharedPrivacyMonitor = new PrivacyMonitor();

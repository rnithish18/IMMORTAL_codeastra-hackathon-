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

  markActivityStarted(): void {
    if (!this.active) {
      this.active = true;
      this.activeSincePerf =
        typeof performance !== 'undefined' && typeof performance.now === 'function'
          ? performance.now()
          : 0;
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

    const cleanups: Array<() => void> = [];

    // 1. Instrument fetch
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
        // Ignore read-only window.fetch in locked-down test sandboxes
      }
    }

    // 2. Instrument XMLHttpRequest.open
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

    // 3. PerformanceObserver for resource timing (images, beacons, stylesheets, scripts triggered after paste)
    if (typeof PerformanceObserver !== 'undefined') {
      try {
        const observer = new PerformanceObserver((list) => {
          if (!this.active) return;
          for (const entry of list.getEntries()) {
            const res = entry as PerformanceResourceTiming;
            if (res.startTime < this.activeSincePerf) continue;
            // Exclude fetch/xhr (already counted above to avoid double-counting) and local blobs
            if (res.initiatorType === 'fetch' || res.initiatorType === 'xmlhttprequest') continue;
            // Exclude own-origin lazy JS chunks if preloaded/cached before analysis
            if (isLocalBlobOrDataUrl(res.name)) continue;
            try {
              const parsed = new URL(res.name, window.location.origin);
              if (
                parsed.origin === window.location.origin &&
                parsed.pathname.startsWith('/assets/') &&
                !parsed.search &&
                res.initiatorType === 'script'
              ) {
                continue;
              }
            } catch {
              // Keep non-URL names visible
            }
            this.recordRequest(res.name);
          }
        });
        observer.observe({ type: 'resource', buffered: false });
        this.observer = observer;
        cleanups.push(() => {
          this.observer?.disconnect();
          this.observer = null;
        });
      } catch {
        // Ignore browsers that reject resource observer options
      }
    }

    this.teardownHooks = () => {
      for (const fn of cleanups) fn();
      this.teardownHooks = null;
    };
    return this.teardownHooks;
  }
}

export const sharedPrivacyMonitor = new PrivacyMonitor();

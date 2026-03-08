/**
 * tvBoxDetector.ts
 * Detecta automaticamente se o app roda em TV Box / Android TV / hardware fraco
 * e aplica otimizações de performance via CSS class no <html>.
 */

interface DeviceProfile {
    isTVBox: boolean;
    isLowPower: boolean;
    isWebView: boolean;
    isAndroidTV: boolean;
}

const TV_UA_PATTERNS = [
    /Android TV/i,
    /AFT/i,           // Amazon Fire TV
    /BRAVIA/i,        // Sony TV
    /SMART-TV/i,
    /SmartTV/i,
    /Tizen/i,         // Samsung TV
    /Web0S/i,         // LG TV
    /CrKey/i,         // Chromecast
    /TV Box/i,
];

const WEBVIEW_UA_PATTERNS = [
    /wv\)/i,          // Android WebView
    /; wv/i,
];

function detectDevice(): DeviceProfile {
    const ua = navigator.userAgent || '';

    const isAndroidTV = TV_UA_PATTERNS.some(p => p.test(ua));
    const isWebView = WEBVIEW_UA_PATTERNS.some(p => p.test(ua))
        || typeof (window as any).Capacitor !== 'undefined'
        || /capacitor:\/\//.test(window.location.origin);

    // Memória: navigator.deviceMemory (Chrome/Edge) — undefined em outros browsers
    const deviceMemory = (navigator as any).deviceMemory || 8;
    const lowMemory = deviceMemory <= 2;

    // Hardware concurrency (CPU cores)
    const cores = navigator.hardwareConcurrency || 4;
    const lowCores = cores <= 2;

    // DPR baixo pode indicar TV box barato
    const lowDPR = window.devicePixelRatio <= 1;

    const isLowPower = lowMemory || (lowCores && lowDPR) || (isAndroidTV && lowMemory);
    const isTVBox = isAndroidTV || isWebView;

    return { isTVBox, isLowPower, isWebView, isAndroidTV };
}

/**
 * Aplica classes CSS no <html> para que o CSS possa ajustar estilos.
 * Classes adicionadas:
 *   .tv-box     — qualquer TV Box / WebView / Android TV
 *   .low-power  — hardware fraco (pouca RAM, poucos cores)
 */
export function initTVBoxMode(): DeviceProfile {
    const profile = detectDevice();
    const root = document.documentElement;

    if (profile.isTVBox) root.classList.add('tv-box');
    if (profile.isLowPower) root.classList.add('low-power');
    if (profile.isAndroidTV) root.classList.add('android-tv');

    if (profile.isLowPower || profile.isTVBox) {
        // Reduzir motion preference para TV Box com pouca potência
        const style = document.createElement('style');
        style.id = 'tv-box-perf';
        style.textContent = `
      /* TV Box Performance Mode */
      .low-power *,
      .tv-box.low-power * {
        transition-duration: 0.15s !important;
        animation-duration: 0.2s !important;
      }
      .low-power .hero-banner-bg {
        transition-duration: 0.3s !important;
      }
      /* Reduzir sombras pesadas em low-power */
      .low-power [class*="shadow-2xl"],
      .low-power [class*="shadow-xl"] {
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3) !important;
      }
    `;
        document.head.appendChild(style);
    }

    return profile;
}

export function isTVBox(): boolean {
    return document.documentElement.classList.contains('tv-box');
}

export function isLowPower(): boolean {
    return document.documentElement.classList.contains('low-power');
}

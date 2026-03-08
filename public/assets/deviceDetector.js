/**
 * deviceDetector.js - Detecta device, versão Android, tipo de TV, etc
 * Implementa lazy loading para cálculos e detecção automática
 * @version 2.0 - Com lazy loading e performance otimizada
 */

(function() {
  'use strict';

  class DeviceDetector {
    constructor() {
      this.config = null;
      this._cached = {};
      this.initialized = false;
    }

    /**
     * Inicializa detecção uma única vez
     */
    async init() {
      if (this.initialized) return this.config;

      try {
        // Verificar se foi injetado pelo Android
        if (window.__DEVICE_CONFIG) {
          this.config = window.__DEVICE_CONFIG;
          console.log('[DeviceDetector] Config injetada pelo Android:', this.config);
        } else {
          // Detectar a partir do userAgent
          this.config = this._buildFromUserAgent();
        }

        this.initialized = true;
        
        // Expor globalmente
        window.__DEVICE_CONFIG = this.config;
        
        // TV Box: desabilitar backdrop-filter para performance (evita lag)
        const knownTV = ['firestick', 'nexus_player', 'tv_box', 'android_tv', 'samsung_tv', 'lg_tv', 'lge_tv', 'hisense_tv', 'philips_tv', 'sony_tv', 'tcl_tv'].includes(this.config.deviceType);
        const fallbackTV = (this.config.deviceType === 'unknown' || this.config.deviceType === 'android_phone') &&
          (this.config.isLeanback || (this.config.screenWidth >= 1280 && this.config.screenHeight >= 720));
        const isCapacitor = typeof window.Capacitor !== 'undefined' || /capacitor:\/\//.test(window.location.origin);
        if (knownTV || fallbackTV || isCapacitor) {
          document.documentElement.classList.add('tv-box-mode');
        }
        
        return this.config;
      } catch (err) {
        console.error('[DeviceDetector] Erro na inicialização:', err.message);
        this.config = this._buildFallback();
        this.initialized = true;
        window.__DEVICE_CONFIG = this.config;
        /* Fallback: em erro, assumir TV se leanback ou tela grande */
        if (this.config.isLeanback || (this.config.screenWidth >= 1280 && this.config.screenHeight >= 720)) {
          document.documentElement.classList.add('tv-box-mode');
        }
        return this.config;
      }
    }

    /**
     * Detecta a partir de userAgent (lazy)
     */
    _buildFromUserAgent() {
      // Capturar referência da instância DeviceDetector — dentro dos getters
      // do objeto literal, `this` refere-se ao próprio objeto (não à classe),
      // por isso os métodos _detectDeviceType etc. não são encontrados via `this`.
      const self = this;
      return {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        vendor: navigator.vendor,
        
        // Lazy properties - calculados sob demanda
        get deviceType() {
          if (this._deviceType !== undefined) return this._deviceType;
          this._deviceType = self._detectDeviceType();
          return this._deviceType;
        },

        get androidVersion() {
          if (this._androidVersion !== undefined) return this._androidVersion;
          this._androidVersion = self._detectAndroidVersion();
          return this._androidVersion;
        },

        get tvType() {
          if (this._tvType !== undefined) return this._tvType;
          this._tvType = self._detectTVType();
          return this._tvType;
        },

        get isLeanback() {
          if (this._isLeanback !== undefined) return this._isLeanback;
          this._isLeanback = /leanback|AfterMarket/i.test(navigator.userAgent);
          return this._isLeanback;
        },

        get screenWidth() {
          return window.screen.width;
        },

        get screenHeight() {
          return window.screen.height;
        },

        get dpiDensity() {
          if (this._dpiDensity !== undefined) return this._dpiDensity;
          this._dpiDensity = window.devicePixelRatio || 1;
          return this._dpiDensity;
        }
      };
    }

    /**
     * Fallback config quando não consegue detectar
     */
    _buildFallback() {
      return {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        deviceType: 'unknown',
        androidVersion: 0,
        tvType: 'unknown',
        isLeanback: true,
        screenWidth: window.screen.width,
        screenHeight: window.screen.height,
        dpiDensity: window.devicePixelRatio || 1
      };
    }

    /**
     * Detecta tipo de dispositivo (TV Box, Firestick, Smart TV, etc)
     */
    _detectDeviceType() {
      const ua = navigator.userAgent.toLowerCase();

      if (/firestick|aftm|kindle/i.test(ua)) return 'firestick';
      if (/nexus player|hpx/i.test(ua)) return 'nexus_player';
      if (/mxq|v88|mag\d{3}/i.test(ua)) return 'tv_box';
      if (/samsung.*smarttv|samsung.*tizen/i.test(ua)) return 'samsung_tv';
      if (/lg.*netcast|lg.*webos/i.test(ua)) return 'lg_tv';
      if (/lge.*tv/i.test(ua)) return 'lge_tv';
      if (/hisense.*tv/i.test(ua)) return 'hisense_tv';
      if (/philips.*tv|philips.*smarttv/i.test(ua)) return 'philips_tv';
      if (/sony.*tv|sony.*bravia/i.test(ua)) return 'sony_tv';
      if (/tcl.*tv|tcl.*android/i.test(ua)) return 'tcl_tv';
      if (/android tv/i.test(ua)) return 'android_tv';
      if (/android/i.test(ua)) return 'android_phone';
      
      return 'unknown';
    }

    /**
     * Detecta versão do Android
     */
    _detectAndroidVersion() {
      const ua = navigator.userAgent;
      const match = ua.match(/Android (\d+(?:\.\d+)?)/);
      return match ? parseInt(match[1], 10) : 0;
    }

    /**
     * Detecta tipo de TV (Android TV, Fire TV, etc)
     */
    _detectTVType() {
      const ua = navigator.userAgent.toLowerCase();

      if (/firestick|aftm/i.test(ua)) return 'firetv';
      if (/android tv/i.test(ua)) return 'android_tv';
      if (/leanback/i.test(ua)) return 'leanback';
      if (/tizen/i.test(ua)) return 'tizen';
      if (/webos/i.test(ua)) return 'webos';
      if (/netcast/i.test(ua)) return 'netcast';
      
      return 'unknown';
    }

    /**
     * Retorna config completo
     */
    getConfig() {
      if (!this.initialized) {
        throw new Error('DeviceDetector não inicializado. Chame init() primeiro.');
      }
      return this.config;
    }

    /**
     * Retorna campo específico
     */
    get(field) {
      if (!this.initialized) return null;
      return this.config[field] || null;
    }

    /**
     * Verifica se é TV
     */
    isTV() {
      if (!this.initialized) return false;
      return ['firestick', 'nexus_player', 'tv_box', 'android_tv', 'samsung_tv', 'lg_tv'].includes(this.config.deviceType);
    }

    /**
     * Verifica se é Firestick
     */
    isFirestick() {
      if (!this.initialized) return false;
      return this.config.deviceType === 'firestick';
    }

    /**
     * Verifica se é Smart TV
     */
    isSmartTV() {
      if (!this.initialized) return false;
      return ['samsung_tv', 'lg_tv', 'sony_tv', 'philips_tv', 'tcl_tv'].includes(this.config.deviceType);
    }

    /**
     * Verifica se é genérica TV Box
     */
    isTVBox() {
      if (!this.initialized) return false;
      return this.config.deviceType === 'tv_box';
    }

    /**
     * Obtém recomendações baseadas no device
     */
    getRecommendations() {
      if (!this.initialized) return {};

      const device = this.config.deviceType;
      const androidVer = this.config.androidVersion;

      const recommendations = {
        player: 'html5',
        bufferSize: 20,
        videoCodec: 'h264',
        enableHW: true,
      };

      // TV Box antiga - precisa de mais buffer
      if (device === 'tv_box' && androidVer < 8) {
        recommendations.bufferSize = 30;
        recommendations.videoCodec = 'h264';
        recommendations.enableHW = false;
      }

      // Firestick 4K
      if (device === 'firestick' && androidVer >= 9) {
        recommendations.videoCodec = 'vp9';
        recommendations.enableHW = true;
      }

      // Smart TV Samsung
      if (device === 'samsung_tv') {
        recommendations.player = 'html5';
        recommendations.videoCodec = 'h264';
      }

      return recommendations;
    }

    /**
     * Retorna informações completas formatadas
     */
    toString() {
      if (!this.initialized) return 'DeviceDetector not initialized';

      return `
Device Information:
  Device Type: ${this.config.deviceType}
  TV Type: ${this.config.tvType}
  Android Version: ${this.config.androidVersion}
  Is Leanback: ${this.config.isLeanback}
  Screen: ${this.config.screenWidth}x${this.config.screenHeight}
  DPI: ${this.config.dpiDensity}x
  User Agent: ${this.config.userAgent}
      `.trim();
    }
  }

  // Instância global
  if (!window.__DEVICE_DETECTOR) {
    const detector = new DeviceDetector();
    
    // Auto-inicializar quando DOM estiver pronto
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => detector.init());
    } else {
      detector.init();
    }

    window.__DEVICE_DETECTOR = detector;
    window.DeviceDetector = DeviceDetector;
  }

  console.log('[DeviceDetector] Carregado com sucesso');
})();

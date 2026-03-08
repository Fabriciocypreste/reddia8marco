/**
 * adaptivePlayer.js - Gerenciador de player HLS/DASH com retry e timeout adaptativo
 * Implementa backoff exponencial, adaptive bitrate, e network detection
 * @version 2.0 - Com timeout adaptativo e retry automático
 */

(function() {
  'use strict';

  const PLAYER_CONFIG = {
    // Timeout configurações
    TIMEOUT_NORMAL: 20000, // 20s para streaming rápido
    TIMEOUT_SLOW: 40000,   // 40s para TV Box antiga
    TIMEOUT_VERY_SLOW: 60000, // 60s para conexão muito lenta (TV Box API < 21 ou 2G)
    
    // Retry config
    MAX_RETRIES: 5,
    RETRY_DELAY_BASE: 1000, // 1s inicial
    RETRY_DELAY_MAX: 30000,  // 30s máximo
    
    // Bitrate adaptation
    BITRATE_THRESHOLDS: {
      FAST: 5000,    // > 5Mbps - use max quality
      NORMAL: 2000,  // 2-5Mbps - medium quality
      SLOW: 800,     // 800Kbps - 2Mbps - low quality
      VERY_SLOW: 300 // < 300Kbps - lowest quality
    },
    
    // Buffer config
    BUFFER_LENGTH_NORMAL: 20,
    BUFFER_LENGTH_SLOW: 30,
    
    // Network detection
    NETWORK_CHECK_INTERVAL: 10000 // 10s
  };

  class AdaptivePlayer {
    constructor(containerElement, options = {}) {
      this.container = containerElement;
      this.options = { ...PLAYER_CONFIG, ...options };
      this.hls = null;
      this.player = null;
      this.currentUrl = null;
      this.currentRetries = 0;
      this.bandwidth = 0;
      this.networkType = 'unknown';
      this.isPlaying = false;
      this.quality = 'normal';
      this.init();
    }

    /**
     * Inicializa o player
     */
    init() {
      try {
        // Detectar tipo de rede
        this.detectNetwork();
        setInterval(() => this.detectNetwork(), PLAYER_CONFIG.NETWORK_CHECK_INTERVAL);

        // Criar elemento de vídeo
        this.player = document.createElement('video');
        this.player.width = 1280;
        this.player.height = 720;
        this.player.controls = true;
        this.player.autoplay = true;
        this.player.style.width = '100%';
        this.player.style.height = '100%';

        if (this.container) {
          this.container.appendChild(this.player);
        }

        // HLS setup (if available in window)
        if (window.Hls) {
          this.setupHLS();
        }

        console.log('[AdaptivePlayer] Inicializado com sucesso');
      } catch (err) {
        console.error('[AdaptivePlayer] Erro ao inicializar:', err.message);
      }
    }

    /**
     * Configura HLS.js com adaptive bitrate
     */
    setupHLS() {
      const hlsConfig = {
        debug: false,
        enableWorker: true,
        lowLatencyMode: false,
        
        // Timeouts adaptativos baseado no tipo de rede
        hlsFragLoadingTimeoutMs: this.getAdaptiveTimeout(),
        hlsFragLoadingMaxRetry: this.options.MAX_RETRIES,
        hlsFragLoadingRetryDelayMs: this.options.RETRY_DELAY_BASE,
        hlsFragLoadingMaxRetryTimeout: this.options.RETRY_DELAY_MAX,
        
        // Buffer config
        maxBufferLength: this.options.BUFFER_LENGTH_NORMAL,
        maxMaxBufferLength: 60,
        maxBufferSize: 60 * 1024 * 1024,
        maxBufferHole: 0.5,
        
        // CMCD (Common Media Client Data) para melhor compatibility
        enableCMCD: true,
      };

      this.hls = new window.Hls(hlsConfig);

      // Event listeners
      this.hls.on(window.Hls.Events.MANIFEST_PARSED, () => this.onManifestParsed());
      this.hls.on(window.Hls.Events.LEVEL_SWITCHING, (data) => this.onLevelSwitch(data));
      this.hls.on(window.Hls.Events.ERROR, (data) => this.onHLSError(data));
      this.hls.on(window.Hls.Events.BUFFER_APPENDING, () => this.onBuffering());
    }

    /**
     * Carrega URL de stream com retry automático
     */
    async load(url) {
      if (!url) {
        console.error('[AdaptivePlayer] URL inválida');
        return false;
      }

      this.currentUrl = url;
      this.currentRetries = 0;
      return this.attemptLoad();
    }

    /**
     * Tenta carregar com retry e backoff exponencial
     */
    async attemptLoad() {
      try {
        console.log(`[AdaptivePlayer] Tentando carregar: ${this.currentUrl}`);

        if (!this.hls) {
          console.warn('[AdaptivePlayer] HLS não disponível, usando video nativo');
          this.player.src = this.currentUrl;
          return true;
        }

        this.hls.loadSource(this.currentUrl);
        this.hls.attachMedia(this.player);

        return await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('Timeout ao carregar stream'));
          }, this.getAdaptiveTimeout());

          this.player.oncanplay = () => {
            clearTimeout(timeout);
            console.log('[AdaptivePlayer] Stream carregado com sucesso');
            this.isPlaying = true;
            resolve(true);
          };

          this.player.onerror = (err) => {
            clearTimeout(timeout);
            reject(err);
          };
        });
      } catch (err) {
        console.error(`[AdaptivePlayer] Erro ao carregar (tentativa ${this.currentRetries + 1}):`, err.message);

        if (this.currentRetries < this.options.MAX_RETRIES) {
          const delay = this.calculateBackoff();
          console.log(`[AdaptivePlayer] Retry em ${delay}ms...`);
          
          await new Promise(resolve => setTimeout(resolve, delay));
          this.currentRetries++;
          return this.attemptLoad();
        } else {
          console.error('[AdaptivePlayer] Máximo de retries atingido');
          return false;
        }
      }
    }

    /**
     * Calcula backoff exponencial com jitter
     */
    calculateBackoff() {
      const exponential = Math.min(
        this.options.RETRY_DELAY_BASE * Math.pow(2, this.currentRetries),
        this.options.RETRY_DELAY_MAX
      );
      // Adicionar jitter (±20%)
      const jitter = 0.8 + Math.random() * 0.4;
      return Math.floor(exponential * jitter);
    }

    /**
     * Retorna timeout adaptativo baseado em tipo de rede
     */
    getAdaptiveTimeout() {
      if (this.bandwidth > PLAYER_CONFIG.BITRATE_THRESHOLDS.FAST) {
        return this.options.TIMEOUT_NORMAL;
      } else if (this.bandwidth > PLAYER_CONFIG.BITRATE_THRESHOLDS.NORMAL) {
        return this.options.TIMEOUT_SLOW;
      } else {
        return this.options.TIMEOUT_VERY_SLOW;
      }
    }

    /**
     * Detecta tipo e velocidade de rede
     */
    detectNetwork() {
      if (!navigator.connection) return;

      const connection = navigator.connection;
      this.networkType = connection.effectiveType || 'unknown';

      // Estimar bandwidth baseado em tipo de rede
      const typeMap = {
        '4g': 5000,
        '3g': 1000,
        '2g': 300,
        'slow-2g': 50,
        'unknown': 2000
      };

      this.bandwidth = typeMap[this.networkType] || 2000;

      // Ajustar config HLS se disponível
      if (this.hls) {
        this.hls.config.hlsFragLoadingTimeoutMs = this.getAdaptiveTimeout();
        this.hls.config.maxBufferLength = this.bandwidth < PLAYER_CONFIG.BITRATE_THRESHOLDS.SLOW
          ? this.options.BUFFER_LENGTH_SLOW
          : this.options.BUFFER_LENGTH_NORMAL;
      }

      console.log(`[AdaptivePlayer] Network: ${this.networkType}, Bandwidth: ~${this.bandwidth}kbps`);
    }

    /**
     * Event: Manifest foi parseado
     */
    onManifestParsed() {
      if (!this.hls || !this.hls.levels) return;

      const levels = this.hls.levels;
      console.log(`[AdaptivePlayer] Qualidades disponíveis: ${levels.map(l => l.bitrate).join(', ')}`);

      // Selecionar qualidade automática baseada em bandwidth
      setTimeout(() => this.selectAdaptiveQuality(), 1000);
    }

    /**
     * Seleciona qualidade automática baseada em bandwidth
     */
    selectAdaptiveQuality() {
      if (!this.hls || !this.hls.levels) return;

      let selectedLevel = 0;

      if (this.bandwidth > PLAYER_CONFIG.BITRATE_THRESHOLDS.FAST) {
        // Máxima qualidade
        selectedLevel = this.hls.levels.length - 1;
        this.quality = 'maximum';
      } else if (this.bandwidth > PLAYER_CONFIG.BITRATE_THRESHOLDS.NORMAL) {
        // Qualidade média
        selectedLevel = Math.floor(this.hls.levels.length * 0.66);
        this.quality = 'normal';
      } else if (this.bandwidth > PLAYER_CONFIG.BITRATE_THRESHOLDS.SLOW) {
        // Qualidade baixa
        selectedLevel = Math.floor(this.hls.levels.length * 0.33);
        this.quality = 'low';
      } else {
        // Qualidade muito baixa
        selectedLevel = 0;
        this.quality = 'minimum';
      }

      this.hls.currentLevel = Math.max(0, Math.min(selectedLevel, this.hls.levels.length - 1));
      console.log(`[AdaptivePlayer] Selecionada qualidade: ${this.quality} (level ${this.hls.currentLevel})`);
    }

    /**
     * Event: Mudou qualidade
     */
    onLevelSwitch(data) {
      const level = this.hls.levels[data.level];
      console.log(`[AdaptivePlayer] Switched to ${level.videoCodec || 'unknown'} @ ${level.bitrate}kbps`);
    }

    /**
     * Event: Erro HLS
     */
    onHLSError(data) {
      console.error('[AdaptivePlayer] HLS Error:', data.type, data.details);

      if (data.fatal) {
        switch (data.type) {
          case window.Hls.ErrorTypes.NETWORK_ERROR:
            console.error('[AdaptivePlayer] Erro de rede, tentando retry...');
            this.attemptLoad();
            break;
          case window.Hls.ErrorTypes.MEDIA_ERROR:
            console.error('[AdaptivePlayer] Erro de mídia, recovery...');
            this.hls.recoverMediaError();
            break;
          default:
            console.error('[AdaptivePlayer] Erro fatal desconhecido');
            break;
        }
      }
    }

    /**
     * Event: Buffering em andamento
     */
    onBuffering() {
      if (this.container) {
        this.container.classList.add('buffering');
      }
      setTimeout(() => {
        if (this.container) {
          this.container.classList.remove('buffering');
        }
      }, 3000);
    }

    /**
     * Play/Pause
     */
    play() {
      if (this.player) this.player.play();
    }

    pause() {
      if (this.player) this.player.pause();
    }

    /**
     * Volume control
     */
    setVolume(volume) {
      if (this.player) this.player.volume = Math.max(0, Math.min(1, volume));
    }

    /**
     * Destroy player
     */
    destroy() {
      if (this.hls) {
        this.hls.destroy();
      }
      if (this.player && this.player.parentNode) {
        this.player.parentNode.removeChild(this.player);
      }
      this.hls = null;
      this.player = null;
      console.log('[AdaptivePlayer] Destruído');
    }

    /**
     * Retorna estatísticas
     */
    getStats() {
      return {
        bandwidth: this.bandwidth,
        networkType: this.networkType,
        quality: this.quality,
        isPlaying: this.isPlaying,
        currentTime: this.player?.currentTime || 0,
        duration: this.player?.duration || 0,
        buffered: this.player?.buffered.length || 0,
      };
    }
  }

  // Exporta para uso global
  window.AdaptivePlayer = AdaptivePlayer;
})();

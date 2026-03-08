/**
 * EXEMPLO DE INTEGRAÇÃO - Player Component
 * ════════════════════════════════════════════════════════════════════
 *
 * Como integrar AdaptivePlayer no componente de player existente
 * Compatible com React, Vue, ou JavaScript puro
 */

// ═══════════════════════════════════════════════════════════════
// EXEMPLO 1: React Component
// ═══════════════════════════════════════════════════════════════

import React, { useRef, useEffect, useState } from 'react';

export function VideoPlayer({ streamUrl, streamType = 'hls' }) {
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initPlayer = async () => {
      if (!videoRef.current) return;

      try {
        setIsLoading(true);
        setError(null);

        // Criar player adaptativo
        playerRef.current = new window.AdaptivePlayer(videoRef.current, {
          autoplay: false,
          controls: true
        });

        // Carregar stream
        const success = await playerRef.current.loadStream(streamUrl, streamType);

        if (!success) {
          setError('Falha ao carregar stream');
        }
      } catch (err) {
        console.error('Erro ao inicializar player:', err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    // Esperar que AdaptivePlayer esteja disponível
    if (window.AdaptivePlayer) {
      initPlayer();
    } else {
      // Retry se não estiver carregado
      const checkInterval = setInterval(() => {
        if (window.AdaptivePlayer) {
          clearInterval(checkInterval);
          initPlayer();
        }
      }, 100);

      return () => clearInterval(checkInterval);
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.stop();
      }
    };
  }, [streamUrl, streamType]);

  return (
    <div className="video-player-container">
      {isLoading && <div className="loader">⏳ Carregando...</div>}
      {error && <div className="error-message">❌ {error}</div>}

      <video
        ref={videoRef}
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#000'
        }}
      />

      {/* Debug Info */}
      <div className="debug-info" style={{ fontSize: '12px', color: '#999' }}>
        Strategy: {window.DEVICE_CONFIG?.playerStrategy} |
        API: {window.DEVICE_CONFIG?.apiLevel}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// EXEMPLO 2: Vue Component
// ═══════════════════════════════════════════════════════════════

/*
<template>
  <div class="video-player-container">
    <div v-if="isLoading" class="loader">⏳ Carregando...</div>
    <div v-if="error" class="error-message">❌ {{ error }}</div>

    <video
      ref="videoElement"
      :style="videoStyle"
      class="video-player"
    />

    <div class="debug-info">
      Strategy: {{ playerStrategy }} | API: {{ apiLevel }}
    </div>
  </div>
</template>

<script>
export default {
  props: {
    streamUrl: { type: String, required: true },
    streamType: { type: String, default: 'hls' }
  },

  data() {
    return {
      isLoading: false,
      error: null,
      player: null,
      playerStrategy: '',
      apiLevel: 0
    };
  },

  computed: {
    videoStyle() {
      return {
        width: '100%',
        height: '100%',
        backgroundColor: '#000'
      };
    }
  },

  watch: {
    streamUrl: 'initPlayer'
  },

  mounted() {
    this.waitForAdaptivePlayer();
  },

  beforeUnmount() {
    if (this.player) {
      this.player.stop();
    }
  },

  methods: {
    waitForAdaptivePlayer() {
      if (window.AdaptivePlayer) {
        this.initPlayer();
      } else {
        setTimeout(() => this.waitForAdaptivePlayer(), 100);
      }
    },

    async initPlayer() {
      try {
        this.isLoading = true;
        this.error = null;

        const videoElement = this.$refs.videoElement;

        this.player = new window.AdaptivePlayer(videoElement, {
          autoplay: false,
          controls: true
        });

        const success = await this.player.loadStream(this.streamUrl, this.streamType);

        if (!success) {
          this.error = 'Falha ao carregar stream';
        }

        // Atualizar info de debug
        this.playerStrategy = window.DEVICE_CONFIG?.playerStrategy;
        this.apiLevel = window.DEVICE_CONFIG?.apiLevel;

      } catch (err) {
        console.error('Erro ao inicializar player:', err);
        this.error = err.message;
      } finally {
        this.isLoading = false;
      }
    }
  }
};
</script>

<style scoped>
.video-player-container {
  position: relative;
  width: 100%;
  height: 100%;
  background-color: #000;
}

.loader, .error-message {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 24px;
  color: #fff;
}

.debug-info {
  position: absolute;
  bottom: 10px;
  right: 10px;
  font-size: 12px;
  color: #999;
  background: rgba(0, 0, 0, 0.7);
  padding: 5px 10px;
  border-radius: 4px;
}
</style>
*/

// ═══════════════════════════════════════════════════════════════
// EXEMPLO 3: Uso em JavaScript Puro
// ═══════════════════════════════════════════════════════════════

/*
// HTML
<div class="player-container">
  <video id="videoPlayer"></video>
</div>

// JavaScript
window.addEventListener('load', async () => {
  const videoElement = document.getElementById('videoPlayer');

  // Criar player adaptativo
  const player = new window.AdaptivePlayer(videoElement, {
    autoplay: false,
    controls: true
  });

  // Carregar stream
  const streamUrl = 'https://example.com/stream.m3u8';
  const success = await player.loadStream(streamUrl, 'hls');

  if (success) {
    console.log('✅ Player pronto!');

    // Opcionalmente, fazer play
    // player.play();
  } else {
    console.error('❌ Falha ao carregar stream');
  }
});
*/

// ═══════════════════════════════════════════════════════════════
// EXEMPLO 4: Carregar Imagens com Cache
// ═══════════════════════════════════════════════════════════════

/*
// React
import React, { useEffect, useState } from 'react';

export function MoviePoster({ imageUrl }) {
  const [src, setSrc] = useState('loading...');

  useEffect(() => {
    let mounted = true;

    const loadImage = async () => {
      const url = await window.ImageLoader.loadImage(imageUrl, {
        timeout: 5000,
        retries: 2,
        useCache: true
      });

      if (mounted) {
        setSrc(url);
      }
    };

    loadImage();

    return () => { mounted = false; };
  }, [imageUrl]);

  return (
    <img
      src={src}
      alt="Poster"
      onError={(e) => {
        e.target.src = window.ImageLoader.PLACEHOLDER;
      }}
    />
  );
}
*/

// ═══════════════════════════════════════════════════════════════
// EXEMPLO 5: Debug Device Config
// ═══════════════════════════════════════════════════════════════

function debugDeviceConfig() {
  const config = window.DEVICE_CONFIG;

  console.group('🎬 RED-X DEVICE CONFIG');
  console.log('API Level:', config.apiLevel);
  console.log('Device:', config.deviceName);
  console.log('Manufacturer:', config.manufacturer);
  console.log('Is Firestick:', config.isFirestick);
  console.log('Is Smart TV:', config.isSmartTV);
  console.log('Player Strategy:', config.playerStrategy);
  console.log('Supports HLS:', config.supportsHLS);
  console.log('Supports MSE:', config.supportsMSE);
  console.log('D-Pad Debounce (ms):', config.navigationConfig.dpadDebounce);
  console.groupEnd();
}

// ═══════════════════════════════════════════════════════════════
// EXEMPLO 6: Testar Player Strategy
// ═══════════════════════════════════════════════════════════════

async function testPlayerStrategy(streamUrl) {
  const videoElement = document.createElement('video');
  document.body.appendChild(videoElement);

  console.log('🧪 Testando player strategies...');

  try {
    const player = new window.AdaptivePlayer(videoElement);

    const success = await player.loadStream(streamUrl, 'hls');

    if (success) {
      console.log(`✅ Strategy funcionando: ${window.DEVICE_CONFIG.playerStrategy}`);
      console.log('Manifest carregado com sucesso!');
    } else {
      console.log('❌ Falha ao carregar stream');
    }
  } catch (error) {
    console.error('❌ Erro ao testar:', error);
  }
}

// ═══════════════════════════════════════════════════════════════
// EXEMPLO 7: Integração com ImageLoader
// ═══════════════════════════════════════════════════════════════

/*
// Helper para carregar e cachear imagens de API
async function loadChannelIcon(channel) {
  const logoUrl = channel.logo || channel.icon;

  if (!logoUrl) {
    return window.ImageLoader.PLACEHOLDER;
  }

  try {
    const cachedUrl = await window.ImageLoader.loadImage(logoUrl, {
      timeout: 3000,
      retries: 1,
      useCache: true
    });

    return cachedUrl;
  } catch (error) {
    console.warn(`Falha ao carregar logo de ${channel.name}:`, error);
    return window.ImageLoader.PLACEHOLDER;
  }
}

// Uso em componente
const channels = [
  { name: 'CNN', logo: 'https://example.com/cnn.png' },
  { name: 'ESPN', logo: 'https://example.com/espn.png' }
];

channels.forEach(async (channel) => {
  const logoUrl = await loadChannelIcon(channel);
  console.log(`${channel.name}: ${logoUrl}`);
});
*/

// ═══════════════════════════════════════════════════════════════
// EXEMPLO 8: D-Pad Navigation Customizado
// ═══════════════════════════════════════════════════════════════

/*
// HTML com atributos de navegação
<div class="menu">
  <button data-nav-item="play">▶️ Play</button>
  <button data-nav-item="pause">⏸️ Pause</button>
  <button data-nav-item="settings">⚙️ Settings</button>
</div>

// D-Pad funcionará automaticamente!
// Use ArrowUp/Down/Left/Right para navegar
// Use Enter/Space para ativar
// Use Escape/Backspace para voltar
*/

console.log('✅ Exemplos de integração carregados');


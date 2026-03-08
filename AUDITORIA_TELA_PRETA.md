# 🔍 Auditoria — Tela Preta sobre Vídeo (Canais e Vinhetas)

**Data:** Março 2025  
**Problema:** Ao abrir canal ou durante vinhetas (filmes/séries), o som funciona mas a tela fica preta — suspeita de overlay cobrindo o vídeo.

---

## 1. DIAGNÓSTICO

| Sintoma | Causa provável |
|---------|----------------|
| Som do canal funciona | Vídeo está reproduzindo corretamente |
| Tela preta | Overlay ou camada de fundo cobrindo o vídeo |
| Canais + vinhetas afetados | Problema comum em ambos os fluxos |

---

## 2. CAUSAS IDENTIFICADAS

### 2.1 LiveTV (Canais)

1. **`bg-black` em LivePlayerArea** — Dois containers com fundo preto sólido cobrindo o vídeo.
2. **CSS `.liveplayer-area`** — Regra com nome incorreto (sem hífen); a classe real é `live-player-area`.
3. **Container interno** — Div interno mantinha `bg-black` mesmo quando o vídeo estava reproduzindo.
4. **Z-index do vídeo** — LiveTVVideo tinha `zIndex: 0`, potencialmente atrás de outras camadas.
5. **Compositing no Android** — Falta de `transform: translateZ(0)` para forçar camada GPU.

### 2.2 Player (Filmes/Séries — Vinhetas)

1. **Vinheta sem `muted`/`playsInline`** — Autoplay pode falhar em Android WebView.
2. **Vinheta sem camada GPU** — Container sem `transform: translateZ(0)`.
3. **Aurora visível no Player** — `data-page="player"` não era setado; Aurora poderia interferir.
4. **Vídeo principal** — Sem z-index explícito e sem forçar camada GPU.

### 2.3 CSS Global

1. **`.redx-player-viewport`** — Background `transparent` permitia ver através; em alguns casos o body/root poderia mostrar conteúdo atrás.
2. **Aurora** — Escondida apenas para `data-page="livetv"`, não para `data-page="player"`.

---

## 3. CORREÇÕES APLICADAS

### 3.1 LivePlayerArea.tsx

- Removido `bg-black` dos dois containers.
- Adicionado `style={{ background: 'transparent' }}` inline para garantir transparência.

### 3.2 index.css

- Incluído `.live-player-area` (com hífen) nas regras de background transparente.
- Regra para `.live-player-area > div` — container interno sempre transparente.
- `[data-stream-playing="true"]` — mantido para compatibilidade.
- `.redx-player-viewport` — background alterado para `#000` (evita ver através quando vídeo não renderiza).
- `.redx-player-video` adicionado às regras de GPU (transform, backface-visibility).
- `.live-tv-video` e `.redx-player-viewport .redx-player-video` — `transform: translateZ(0)`, `isolation: isolate`.
- Aurora escondida também para `html[data-page="player"]`.

### 3.3 LiveTVVideo.tsx

- `zIndex: 10` — garante que o vídeo fique acima de camadas base.
- `transform: 'translateZ(0)'` — força camada de composição GPU no Android.

### 3.4 Player.tsx

- `useEffect` para `data-page="player"` ao montar/desmontar.
- Vinheta: `muted`, `playsInline`, `style={{ position: 'absolute', inset: 0 }}`, `object-cover`.
- Container da vinheta: `transform: 'translateZ(0)'`.
- Camada do vídeo principal: `zIndex: 10`, `transform: 'translateZ(0)'`.

---

## 4. ARQUIVOS ALTERADOS

| Arquivo | Alterações |
|---------|------------|
| `pages/livetv/LivePlayerArea.tsx` | Fundos transparentes |
| `pages/Player.tsx` | data-page, vinheta (muted, GPU), vídeo principal (z-index, GPU) |
| `components/LiveTVVideo.tsx` | z-index 10, translateZ(0) |
| `index.css` | Regras TV Box, Aurora player, GPU, backgrounds |

---

## 5. VALIDAÇÃO SUGERIDA

1. **Canais** — Abrir canal, fechar menu; vídeo deve aparecer sem tela preta.
2. **Vinheta** — Iniciar filme/série; vinheta deve aparecer; ao terminar, vídeo principal visível.
3. **TV Box** — Testar em dispositivo Android real (WebView pode se comportar diferente do navegador).

---

## 6. SE AINDA PERSISTIR

- Verificar `MainActivity.java` — `setMediaPlaybackRequiresUserGesture(false)` e hardware acceleration.
- Verificar se o stream é HLS — Android WebView nativo pode ter suporte limitado; considerar fallback.
- Debug: `DebugOverlay` no LiveTVVideo — checar `videoWidth`/`videoHeight`, `getBoundingClientRect`.

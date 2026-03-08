# 🔍 Auditoria Completa — Navegação por Controle Remoto (TV Box)

**Data:** Março 2025  
**Foco:** Erros gerais + navegação D-Pad / controle remoto em TV Box Android

---

## 1. RESUMO EXECUTIVO

| Área | Status | Prioridade |
|------|--------|------------|
| Bridge `__dispatchTVKey__` | ✅ Funcional | — |
| MainActivity (Android) | ⚠️ Teclas limitadas | Média |
| useSpatialNavigation | ✅ Robusto | — |
| LiveTV (Canais) | ✅ Corrigido recentemente | — |
| Páginas especiais (Futebol, Player, Details) | ⚠️ Inconsistências | Média |
| Erros TypeScript | ⚠️ ~40+ erros | Baixa |

---

## 2. NAVEGAÇÃO POR CONTROLE REMOTO

### 2.1 Bridge `__dispatchTVKey__` (index.html)

**O que funciona:**
- D-Pad: ArrowUp, ArrowDown, ArrowLeft, ArrowRight
- Enter, Space, Escape, Backspace, Back
- Números 0–9
- ChannelUp, ChannelDown, MediaChannelUp, MediaChannelDown (LiveTV)
- Roteamento para LiveTV e Details quando flags ativas

**Problemas identificados:**

| Problema | Impacto | Sugestão |
|----------|---------|----------|
| **Tab não mapeado no objeto `m`** | Tab/Shift+Tab para focus groups pode não funcionar em alguns controles | Adicionar `m['Tab']=9` no index.html |
| **FutebolPage não tem flag `__futebolActive`** | Na rota `/futebol`, teclas vão para elemento focável ou window — pode não chegar ao handler | Criar `__futebolActive` e incluir na condição do bridge (similar a LiveTV/Details) |
| **Player não tem flag `__playerActive`** | Player desabilita SpatialNav; teclas vão para window. Funciona, mas sem roteamento explícito | Opcional: adicionar `__playerActive` para consistência |

### 2.2 MainActivity.java (Android)

**Teclas mapeadas atualmente:**
- D-Pad: Up, Down, Left, Right
- D-Pad Center / Enter
- Back

**Teclas NÃO mapeadas (comuns em controles TV Box):**

| KeyCode Android | Nome | Uso típico |
|-----------------|------|------------|
| 166 | KEYCODE_CHANNEL_UP | Canal + |
| 167 | KEYCODE_CHANNEL_DOWN | Canal − |
| 85 | KEYCODE_MEDIA_PLAY_PAUSE | Play/Pause |
| 86 | KEYCODE_MEDIA_STOP | Stop |
| 87 | KEYCODE_MEDIA_NEXT | Próximo |
| 88 | KEYCODE_MEDIA_PREVIOUS | Anterior |
| 24 | KEYCODE_VOLUME_UP | Volume + |
| 25 | KEYCODE_VOLUME_DOWN | Volume − |
| 164 | KEYCODE_MEDIA_PLAY | Play |
| 127 | KEYCODE_MEDIA_PAUSE | Pause |
| 82 | KEYCODE_MENU | Menu contextual |

**Sugestão:** Adicionar mapeamento para ChannelUp/ChannelDown e MediaPlayPause no MainActivity para compatibilidade com mais controles.

### 2.3 useSpatialNavigation.tsx

**Pontos positivos:**
- Algoritmo de proximidade geométrica
- Debounce (120ms H/V)
- Memória de coluna por row
- Retry de foco (200/600/1200ms)
- Focus trap para modais
- Tab/Shift+Tab para focus groups

**Problemas:**

| Item | Detalhe |
|------|---------|
| **resetNavDebounce importado mas não usado** | `tsc_errors.txt` — remover import ou chamar ao trocar de página |
| **getAllFocusables declarado mas não usado** | Idem — remover ou usar |
| **INPUT/TEXTAREA/SELECT** | Teclas são ignoradas — correto, mas Search overlay na LiveTV precisa de `data-livetv-search` (já existe) |
| **Details: ArrowLeft no back** | `__detailsActive` + `isOnBackButton` — lógica complexa, pode falhar em edge cases |

### 2.4 Páginas com navegação customizada

| Página | Handler | Observação |
|--------|---------|------------|
| **LiveTV** | `handleKeyDown` capture | ✅ Completo — D-Pad, números, ChannelUp/Down |
| **Details** | `__detailsActive` + SpatialNav skip | ✅ Funcional |
| **Player** | `setEnabled(false)` + handler próprio | ⚠️ Listener sem `capture: true` — pode haver conflito |
| **FutebolPage** | Apenas Back/Escape | ⚠️ D-Pad depende do SpatialNav; página usa `data-nav-item` nos cards |
| **ChannelGuide** | `setEnabled(false)` | Modal com navegação própria |
| **Settings** | Navegação por setas no menu | Depende de `data-nav-item` e focus manual |
| **Navigation (submenu)** | `document.addEventListener('keydown')` | ArrowUp/Down no submenu — não usa capture, pode conflitar |

### 2.5 HeroBanner e botões de ação

- Botões "Assistir" e "Detalhes" têm `data-nav-item` e `data-nav-col` (linhas 539–568)
- ✅ Corrigido em auditoria anterior — agora recebem foco via D-Pad

---

## 3. ERROS E INCONSISTÊNCIAS

### 3.1 Erros TypeScript (tsc_errors.txt)

Principais:
- `useSpatialNavigation.tsx`: `resetNavDebounce`, `getAllFocusables` não usados
- `LiveTVVideo.tsx`: parâmetro `event` não usado
- `HeroBanner.tsx`: `tvSafeGlass` não usado
- `PlayerOverlays.tsx`: tipo `RefObject<HTMLButtonElement | null>` incompatível
- `TrailerBanner.tsx`: argumento `number | undefined` onde se espera `number`
- Vários componentes: variáveis declaradas e não usadas

### 3.2 Conflitos de listeners

- **Player** usa `window.addEventListener('keydown')` sem `capture: true`
- **useSpatialNavigation** usa `capture: true`
- Com `setEnabled(false)` no Player, o SpatialNav não processa — o handler do Player recebe. Porém, se outro componente (ex.: modal) interceptar antes, as teclas podem não chegar ao Player.

**Sugestão:** Player usar `capture: true` no listener de teclas para garantir prioridade.

### 3.3 Foco em transições de página

- `LegacyApp` usa `setTimeout(200ms)` para `focusToFirstRow` / `setPosition`
- Em TV Box lento (1GB RAM), o DOM pode não estar pronto
- `useSpatialNavigation` tem retry em 200/600/1200ms — mitiga, mas não garante

**Sugestão:** Chamar `resetNavDebounce()` ao trocar de página para evitar que debounce bloqueie a primeira navegação.

---

## 4. MELHORIAS SUGERIDAS

### Prioridade ALTA

1. **MainActivity: mapear ChannelUp/ChannelDown**
   - KeyCode 166 → `"ChannelUp"`
   - KeyCode 167 → `"ChannelDown"`
   - Controles com botões Canal+/Canal− passarão a funcionar na LiveTV

2. **FutebolPage: flag `__futebolActive`**
   - No mount: `(window as any).__futebolActive = true`
   - No unmount: `(window as any).__futebolActive = false`
   - No `index.html`: incluir `__futebolActive` na condição que envia teclas para `window` (como LiveTV/Details)

3. **Player: listener com capture**
   - Trocar `window.addEventListener('keydown', handler)` para `window.addEventListener('keydown', handler, { capture: true })`

### Prioridade MÉDIA

4. **index.html: mapear Tab**
   - `m['Tab'] = 9` para garantir que Tab funcione em controles que a enviam

5. **resetNavDebounce ao trocar página**
   - Em `LegacyApp`, ao chamar `setCurrentPage` ou `focusToFirstRow`, chamar `resetNavDebounce()` antes do `setTimeout`

6. **MainActivity: MediaPlayPause**
   - KeyCode 85 → `"MediaPlayPause"` (ou " " para Play/Pause no Player)

### Prioridade BAIXA

7. **Remover imports/variáveis não usados** (limpeza TypeScript)

8. **Navigation submenu: usar capture**
   - Se setas no submenu não funcionarem em alguns dispositivos, considerar `document.addEventListener('keydown', handleKey, { capture: true })`

9. **Documentar teclas suportadas**
   - Criar `docs/TECLAS_CONTROLE_REMOTO.md` com tabela de teclas e comportamentos por página

---

## 5. CHECKLIST DE VALIDAÇÃO (TV Box)

- [ ] Home: setas navegam entre rows e cards
- [ ] LiveTV: setas, números, Channel+/−, Back em 3 níveis
- [ ] Player: setas (seek/volume), Enter (play/pause), Back (fechar)
- [ ] Details: setas, Enter, Back
- [ ] Futebol: setas nos cards, Back (voltar)
- [ ] Settings: setas no menu lateral, Enter para selecionar
- [ ] Navigation: setas entre itens, Enter para navegar
- [ ] Modais: Back fecha, setas não escapam (focus trap)
- [ ] Search (LiveTV): setas no overlay de pesquisa

---

## 6. ARQUIVOS RELEVANTES

| Arquivo | Função |
|---------|--------|
| `index.html` | Bridge `__dispatchTVKey__` |
| `android/.../MainActivity.java` | Mapeamento KeyCode → nome |
| `hooks/useSpatialNavigation.tsx` | Navegação espacial global |
| `utils/dpadDebounce.ts` | Debounce D-Pad |
| `pages/LiveTV.tsx` | Handler próprio (desabilita SpatialNav) |
| `pages/Details.tsx` | `__detailsActive` |
| `pages/Player.tsx` | Handler próprio |
| `features/futebol/FutebolPage.tsx` | Apenas Back |
| `LegacyApp.tsx` | Troca de página, focusToFirstRow |

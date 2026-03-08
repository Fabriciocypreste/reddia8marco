# Auditoria Completa — TV Box e WebView (2025)

**Data:** 03/03/2025  
**Objetivo:** Identificar tudo que pode atrapalhar o funcionamento do app em TV Box e WebView Android.

---

## 1. MainActivity e Interceptação de Teclas

### 1.1 Fluxo de Teclas

| Etapa | Comportamento | Risco |
|-------|---------------|-------|
| `inputFocused=true` | Todas as teclas passam ao WebView (teclado virtual da TV) | ✅ Correto |
| `inputFocused=false` | D-Pad, Enter, Back, 0-9 interceptados e injetados via JS | ✅ Correto |
| Teclas não mapeadas | `super.dispatchKeyEvent` — WebView recebe | ✅ Correto |

### 1.2 RedxAndroidBridge e inputFocused

**Arquivo:** `index.html` (focusin/focusout), `MainActivity.java` (setInputFocused)

**Problema potencial:** Se `focusout` disparar antes do `focusin` ao trocar de input, há um frame onde `inputFocused=false` e as teclas voltam a ser interceptadas. Em troca rápida entre email/senha, pode haver um key "perdido".

**Mitigação atual:** `focusin`/`focusout` usam capture phase; a ordem é previsível. Risco: BAIXO.

### 1.3 Teclas Não Mapeadas

**Arquivo:** `MainActivity.java` linha 243

- Keycodes desconhecidos: log `"Key nao mapeada: X"` e `return super.dispatchKeyEvent(event)`.
- Controles de TV Box brasileiros podem enviar keycodes diferentes (ex.: 82=Menu, 24/25=Volume).
- **Sugestão:** Manter log; em novos dispositivos, adicionar keycodes ao switch conforme necessário.

---

## 2. __dispatchTVKey__ (index.html)

### 2.1 Ordem de Decisão

1. `inInput && isLivtvSearch && (ArrowUp/Down)` → window
2. `inInput` → el (input focado)
3. Páginas ativas + teclas conhecidas → window
4. `isFocusable` → el + click se Enter/Space em BUTTON/A
5. Fallback → window

### 2.2 Problemas Potenciais

| Cenário | Risco | Nota |
|---------|-------|------|
| `__dispatchTVKey__` não definido no load | ALTO | Script está no `<head>` antes de outros — OK |
| Página sem flag (Home, Movies, etc.) | BAIXO | `isFocusable` cobre elementos com `data-nav-item` |
| Key com aspas/caracteres especiais em `injectKeyEvent` | MÉDIO | `keyName` vem do switch Java — apenas strings seguras |

### 2.3 Injeção de KeyEvent

**Arquivo:** `MainActivity.java` linha 295

```java
"window.__dispatchTVKey__ && window.__dispatchTVKey__('" + keyName + "'); "
```

- `keyName` é controlado (ArrowUp, Enter, etc.) — sem risco de injection.
- Se `__dispatchTVKey__` for undefined (ex.: antes do script carregar), a chamada falha silenciosamente.

---

## 3. useSpatialNavigation

### 3.1 INPUT/TEXTAREA

- Em INPUT/TEXTAREA: retorna cedo para teclas que **não** são setas → permite digitação normal.
- Setas: processadas para navegação (ex.: sair do campo).

### 3.2 Debounce (dpadDebounce.ts)

- 120ms entre navegações horizontal e vertical.
- Controles baratos enviam eventos repetidos; sem debounce, o foco "pula" linhas.

### 3.3 Teclas 1–9

- Interceptadas para pular ao item 1–9 da row atual.
- **Risco:** Em input focado, 1–9 seriam para digitar. Mas `inputFocused=true` faz o MainActivity passar as teclas ao WebView; o useSpatialNavigation retorna cedo para INPUT com teclas não-seta. Então 1–9 em input vão para digitação. ✅

---

## 4. WebView / Capacitor

### 4.1 Configurações Atuais

| Config | Valor | Impacto |
|--------|-------|---------|
| `setSaveFormData(true)` | Android < 26 | Autocomplete em TVs antigas |
| `setMediaPlaybackRequiresUserGesture(false)` | true | Autoplay sem gesto |
| `setBackgroundColor(TRANSPARENT)` | true | Evita tela preta no vídeo |
| `domStorageEnabled` | true | localStorage/sessionStorage |
| `databaseEnabled` | true | IndexedDB |
| `allowMixedContent` | true (Capacitor) | HTTP em HTTPS |

### 4.2 windowSoftInputMode (AndroidManifest)

- `adjustResize|stateHidden`: teclado redimensiona a tela; inicia oculto.
- Em TV Box com teclado virtual do sistema, `adjustResize` ajuda o layout.

### 4.3 captureInput (Capacitor)

- `captureInput: false` — teclas não são capturadas pelo Capacitor antes do app. Correto para D-Pad customizado.

---

## 5. Build e Limpeza de Storage (index.html)

### 5.1 Limpeza ao Mudar Build

```javascript
if(localStorage.getItem('redx-build')!==B){
  sessionStorage.clear();
  indexedDB.deleteDatabase('redx-epg-db');
  // Remove TODAS as chaves exceto redx-catalog-cache
  keysToRemove.forEach(k => localStorage.removeItem(k));
  localStorage.setItem('redx-build', B);
}
```

**Impacto:**
- `sessionStorage.clear()` — limpa sessão (ex.: perfil ativo pode ser perdido até novo login).
- `localStorage` — mantém só `redx-catalog-cache`; demais chaves são removidas.
- Autocomplete de e-mail: geralmente fica no armazenamento interno do WebView/Android, não em localStorage. **Risco:** BAIXO para autocomplete.
- Se o app salvar tokens ou preferências em localStorage com chaves diferentes de `redx-catalog-cache`, serão apagados a cada novo build.

**Sugestão:** Preservar chaves críticas (ex.: `redx-active-profile`, `redx-post_login_redirect`) na lista de exceções.

---

## 6. DeviceDetector e tv-box-mode

### 6.1 Inicialização

- `deviceDetector.init()` roda em `DOMContentLoaded` ou imediatamente se o DOM já estiver pronto.
- Se for TV, adiciona `tv-box-mode` em `document.documentElement`.

### 6.2 tv-box-mode no CSS

**Arquivo:** `index.css` linhas 585–594

```css
.tv-box-mode [class*="backdrop-blur"],
.tv-box-mode .backdrop-blur-sm, ...
.tv-box-mode [style*="backdrop-filter"] {
  backdrop-filter: none !important;
}
```

- Reduz custo de GPU em TVs antigas.
- **Risco:** `tv-box-mode` depende de `deviceDetector.init()` assíncrono. No primeiro frame, a classe pode ainda não existir → breve uso de backdrop-filter antes de ser desativado.

### 6.3 Detecção de TV

- Baseada em `userAgent` (ex.: firestick, android tv, mxq, etc.).
- TVs com userAgent genérico podem não ser detectadas → `tv-box-mode` não é aplicado → backdrop-filter continua ativo → possível lag.

---

## 7. Backdrop-Filter e Performance

### 7.1 Uso Atual

| Página/Componente | Uso | Com tv-box-mode |
|------------------|-----|------------------|
| Login | backdrop-blur-[30px] | Desabilitado |
| WhoIsWatching | backdrop-blur-[30px] | Desabilitado |
| LiveTV | backdrop-blur-[30px], [80px] | Desabilitado |
| Details | backdrop-blur-2xl, visionGlass | Desabilitado |
| AnimatedBackground | filter: blur(12px) | Não afetado |

### 7.2 filter: blur() em AnimatedBackground

- `filter: blur(12px)` em elementos de glow não é desativado por `tv-box-mode`.
- Pode impactar TVs muito antigas. **Risco:** MÉDIO.

---

## 8. Focus e Acessibilidade

### 8.1 focus-visible

- Outline e box-shadow em `:focus-visible` para D-Pad.
- `outline-offset: 3px` — visível em TV.

### 8.2 Ordem de Carregamento

1. `deviceDetector.js`
2. `__dispatchTVKey__` + RedxAndroidBridge listeners
3. `index.tsx` (React)

- `__dispatchTVKey__` deve existir antes do primeiro key inject. ✅
- `RedxAndroidBridge` é adicionado em `configureWebViewForTV()`, que roda após o WebView estar pronto. Os listeners `focusin`/`focusout` podem disparar antes da bridge existir → `setInputFocused` falha no primeiro focus. **Mitigação:** `try/catch` e checagem de `window.RedxAndroidBridge`. Na prática, o primeiro focus em input costuma ser após a bridge estar pronta.

---

## 9. Autocomplete e Login

### 9.1 Atributos Atuais (Login.tsx)

- `type="email"`, `name="email"`, `autoComplete="email"`
- `name="password"`, `autoComplete="current-password"`
- `autoComplete="on"` no form

### 9.2 Android Autofill (API 26+)

- Em Android 8+, `setSaveFormData` não tem efeito; o Autofill Framework gerencia.
- `name` e `autoComplete` corretos ajudam o sistema a identificar os campos.

---

## 10. Checklist de Riscos

| # | Item | Risco | Status |
|---|------|-------|--------|
| 1 | MainActivity intercepta teclas com input focado | ALTO | ✅ Corrigido (inputFocused) |
| 2 | __dispatchTVKey__ undefined no primeiro load | MÉDIO | ✅ Script no head |
| 3 | RedxAndroidBridge antes de focusin | BAIXO | ⚠️ Possível race no primeiro focus |
| 4 | Build clear apaga dados úteis (perfil, etc.) | MÉDIO | ⚠️ Avaliar exceções |
| 5 | tv-box-mode não aplicado (userAgent atípico) | MÉDIO | ⚠️ Backdrop-filter ativo |
| 6 | filter: blur em AnimatedBackground | MÉDIO | ⚠️ Não desabilitado em TV |
| 7 | Keycodes não mapeados em novos controles | BAIXO | ✅ Log + super.dispatch |
| 8 | DeviceDetector init assíncrono | BAIXO | ⚠️ Primeiro frame sem tv-box-mode |
| 9 | sessionStorage.clear() no build change | BAIXO | Perfil pode precisar reseleção |
| 10 | Capacitor captureInput | BAIXO | ✅ false |

---

## 11. Recomendações

### Prioridade Alta

1. **Preservar chaves no build clear:** Incluir `redx-active-profile`, `redx-post_login_redirect` (e outras críticas) na lista de chaves não removidas.
2. **Fallback para tv-box-mode:** Se `deviceDetector` falhar ou userAgent for genérico, considerar heurística extra (ex.: `isLeanback`, `screenSize`) para aplicar `tv-box-mode`.

### Prioridade Média

3. **AnimatedBackground em TV:** Avaliar desabilitar ou reduzir `filter: blur` quando `tv-box-mode` estiver ativo.
4. **RedxAndroidBridge:** Garantir que `setInputFocused` seja chamado após a bridge estar disponível (ex.: retry no primeiro focus em input).

### Prioridade Baixa

5. **Documentar keycodes:** Manter lista de keycodes mapeados e exemplos de controles testados.
6. **Testes em dispositivos reais:** Validar em 2–3 TV Boxes diferentes (Firestick, Android TV genérico, STB nacional).

---

## 12. Arquivos Relevantes

| Arquivo | Função |
|---------|--------|
| `android/.../MainActivity.java` | Interceptação de teclas, WebView, RedxAndroidBridge |
| `index.html` | __dispatchTVKey__, focusin/focusout, build clear |
| `hooks/useSpatialNavigation.tsx` | Navegação D-Pad, tratamento de INPUT |
| `utils/dpadDebounce.ts` | Debounce de teclas |
| `public/assets/deviceDetector.js` | Detecção de TV, tv-box-mode |
| `index.css` | tv-box-mode, focus-visible, vision-glass |
| `capacitor.config.json` | captureInput, mediaPlaybackRequiresUserGesture |
| `AndroidManifest.xml` | windowSoftInputMode, configChanges |

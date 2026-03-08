# Auditoria Técnica — Duplicatas e Erros Persistentes

**Data:** 03/03/2026  
**Objetivo:** Identificar causas de 2 telas de Login, 2 telas WhoIsWatching e logos de plataformas em loop contínuo.

---

## 1. DUPLICATAS DE LOGIN E WHOISWATCHING

### 1.1 Fluxo de Carregamento Atual

```
Usuário acessa /
    ↓
App.tsx: Route "/*" → <Suspense fallback={ProfileSelectFallback}><LegacyApp/></Suspense>
    ↓
[LegacyApp carregando] → MOSTRA ProfileSelectFallback ("Quem está assistindo?" skeleton)
    ↓
LegacyApp carrega → AuthContext: user? isProfileSelected?
    ↓
Caso A: !user → Page.LOGIN
    renderPage() retorna <Suspense fallback={LazyFallback}><Login/></Suspense>
    [Login lazy carregando] → MOSTRA LazyFallback ("Carregando..." spinner)
    Login carrega → MOSTRA Login (formulário)
    
Caso B: user mas !isProfileSelected → Page.PROFILES  
    renderPage() retorna <Suspense fallback={ProfileSelectFallback}><WhoIsWatching/></Suspense>
    [WhoIsWatching lazy carregando] → MOSTRA ProfileSelectFallback (skeleton)
    WhoIsWatching carrega → MOSTRA WhoIsWatching (perfis reais)
```

### 1.2 Problema: Fallback Errado no App.tsx

| Etapa | Tela mostrada | Problema |
|-------|---------------|----------|
| App carregando LegacyApp | **ProfileSelectFallback** ("Quem está assistindo?") | **ERRADO** quando usuário precisa de Login! |
| LegacyApp → Login | LazyFallback ("Carregando...") | Correto |
| LegacyApp → WhoIsWatching | ProfileSelectFallback | Correto |

**Causa raiz:** App.tsx usa `ProfileSelectFallback` como fallback da rota `/*`. Esse fallback mostra skeleton de "Quem está assistindo?" mesmo quando o usuário será redirecionado para **Login** (não autenticado). O usuário vê:
1. Tela "Quem está assistindo?" (errada)
2. Tela "Carregando..." (LazyFallback)
3. Tela Login (correta)

### 1.3 Problema: Dupla Transição em WhoIsWatching

| Etapa | Tela mostrada |
|-------|---------------|
| App carregando LegacyApp | ProfileSelectFallback (skeleton) |
| LegacyApp carregou, WhoIsWatching lazy | ProfileSelectFallback (mesmo skeleton) |
| WhoIsWatching carregou | WhoIsWatching (perfis reais) |

O usuário vê o **mesmo skeleton duas vezes** (redundante) antes do WhoIsWatching real.

### 1.4 Duplicatas no Código

| Arquivo | Descrição |
|---------|-----------|
| `App.tsx` L61-78 | ProfileSelectFallback (duplicado) |
| `LegacyApp.tsx` L52-70 | ProfileSelectFallback (duplicado) |
| `App.tsx` L44-58 | LazyFallback (genérico) |
| `LegacyApp.tsx` L36-49 | LazyFallback (duplicado, estilo diferente) |

**Conclusão:** App.tsx e LegacyApp definem fallbacks idênticos/duplicados. O App não sabe se o usuário precisa de Login ou WhoIsWatching no momento do carregamento, então deve usar um fallback **neutro** (sem texto "Quem está assistindo?").

---

## 2. LOGOS DE PLATAFORMAS EM LOOP CONTÍNUO

### 2.1 Componente StreamingPlatforms.tsx

**Arquivo:** `components/StreamingPlatforms.tsx`

```javascript
// Linha 24-26: Apenas paused por hover/focus
const [paused, setPaused] = useState(false);

// Linha 35: platform-track com animação
<div className={`platform-track ... ${paused ? 'platform-paused' : ''}`}>

// Linhas 65-76: CSS inline
.platform-track {
  animation: scroll 40s linear infinite;
}
.platform-paused { animation-play-state: paused; }
```

### 2.2 Problema

- **AUDITORIA_VERIFICACAO.md** documenta que StreamingPlatforms deveria ter `animPaused = paused || tvBox` para pausar em TV Box.
- **Código atual:** NÃO possui `isTVBox` — animação roda sempre (40s no desktop, 120s em tv-box-mode via CSS).
- **index.css** L602-605: `.tv-box-mode .platform-track { animation-duration: 120s !important; }` — apenas **reduz velocidade**, não pausa.
- Em TV Box com controle remoto, não há hover/focus fácil → logos **passam sem parar**.

### 2.3 Correção Necessária

Adicionar em `StreamingPlatforms.tsx`:
- `import { isTVBox } from '@/utils/tvBoxDetector'`
- `const animPaused = paused || isTVBox()`
- Aplicar `platform-paused` quando `animPaused` for true

**Nota:** `tvBoxDetector` usa classe `tv-box`; `deviceDetector.js` usa `tv-box-mode`. O index.tsx chama `initTVBoxMode()` que adiciona `tv-box`. O deviceDetector.js (carregado no index.html) adiciona `tv-box-mode`. Em WebView/Capacitor ambos podem estar presentes. Usar `isTVBox()` que verifica `tv-box` — ou verificar ambas as classes para maior robustez.

---

## 3. RESUMO DAS CORREÇÕES

| # | Problema | Arquivo | Correção |
|---|----------|---------|----------|
| 1 | Fallback errado para Login | App.tsx | Trocar ProfileSelectFallback por LazyFallback na rota `/*` |
| 2 | Fallbacks duplicados | App.tsx, LegacyApp.tsx | Manter LazyFallback neutro no App; LegacyApp mantém fallbacks específicos |
| 3 | Logos em loop em TV Box | StreamingPlatforms.tsx | Adicionar `animPaused = paused \|\| isTVBox()` e aplicar platform-paused |

---

## 4. ARQUIVOS AFETADOS

- `App.tsx` — linha 161
- `StreamingPlatforms.tsx` — linhas 1, 24, 35

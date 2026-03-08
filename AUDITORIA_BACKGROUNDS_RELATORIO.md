# AUDITORIA TÉCNICA — BACKGROUNDS DO PROJETO REACT

**Data:** 03/03/2025  
**Objetivo:** Identificar se backgrounds causam tela preta, travamento do player, queda de performance, sobreposição, renderização incorreta, conflitos de CSS ou alto uso de GPU na TV Box.

---

## ETAPA 1 — MAPEAMENTO DE PÁGINAS E BACKGROUNDS

| Página | Background usado | Arquivo | Tipo | Efeitos |
|--------|------------------|---------|------|---------|
| **HomePage** | AnimatedBackground + gradiente cinema | Home.tsx, AnimatedBackground.tsx, animations.css | linear-gradient animado + motion.div blur | blur(20px), animate-gradient 20s |
| **MoviesPage** | AnimatedBackground + gradiente cinema | Movies.tsx, AnimatedBackground.tsx, animations.css | linear-gradient animado + motion.div blur | blur(20px), animate-gradient 20s |
| **SeriesPage** | AnimatedBackground + gradiente cinema | Series.tsx, AnimatedBackground.tsx, animations.css | linear-gradient animado + motion.div blur | blur(20px), animate-gradient 20s |
| **KidsPage** | AnimatedBackground + gradiente cinema | Kids.tsx, AnimatedBackground.tsx, animations.css | linear-gradient animado + motion.div blur | blur(20px), animate-gradient 20s |
| **MyListPage** | AnimatedBackground + gradiente cinema | MyList.tsx, AnimatedBackground.tsx, animations.css | linear-gradient animado + motion.div blur | blur(20px), animate-gradient 20s |
| **DetailsPage** | Poster backdrop + gradientes overlay | Details.tsx | imagem dinâmica (backdropUrl) + gradientes CSS | backdrop-blur-2xl, visionGlass blur(30px) |
| **LiveTVPage** | Gradiente + múltiplos backdrop-blur | LiveTV.tsx | gradiente + glass panels | backdrop-blur-[30px], backdrop-blur-[80px] |
| **LoginPage** | Gradiente + blur decorativo | Login.tsx | linear-gradient + blur-[30px] | blur-[30px], backdrop-blur-[30px] |
| **WhoIsWatchingPage** | Gradiente + blur decorativo | WhoIsWatching.tsx | linear-gradient + blur-[80px] | blur-[80px], blur-[70px], blur-[60px], backdrop-blur-[30px] |
| **PlayerPage** | Preto sólido (overlays) | Player.tsx, PlayerOverlays.tsx | bg-black | sem background decorativo |
| **SettingsPage** | Via LegacyApp | Settings.tsx | redx-background | gradientes estáticos |
| **SearchPage** | Via LegacyApp | Search.tsx | redx-background | gradientes estáticos |
| **App global** | redx-background | App.tsx, redx-bg.css | gradientes CSS | radial + linear |
| **Body/HTML** | #0B0618 (index.html) | index.html inline | cor sólida | nenhum |
| **AuroraBackground** | Não usado em src_clean | components/AuroraBackground.tsx | blur(100px) + gradientes | blur(100px) — usado em tv/src_clean |

---

## ETAPA 2 — ORIGEM DO BACKGROUND POR PÁGINA

| Página | Arquivo CSS/Tailwind | Componente React | Origem |
|--------|----------------------|------------------|--------|
| Home, Movies, Series, Kids, MyList | animations.css, Tailwind | AnimatedBackground | CSS (bg-cinema, animate-gradient) + JS (motion.div inline style) |
| Details | Details.tsx inline | Details | JS (visionGlass), Tailwind (backdrop-blur-2xl), imagem (backdropUrl) |
| LiveTV | LiveTV.tsx Tailwind | LiveTV | Tailwind (backdrop-blur-[30px], backdrop-blur-[80px]) |
| Login | Login.tsx Tailwind | Login | Tailwind (blur-[30px], backdrop-blur-[30px]) |
| WhoIsWatching | WhoIsWatching.tsx Tailwind | WhoIsWatching | Tailwind (blur-[80px], blur-[70px], blur-[60px], backdrop-blur-[30px]) |
| Player | PlayerOverlays.tsx | Player | Tailwind (bg-black) |
| App | redx-bg.css | App.tsx | CSS (.redx-background) |
| index.html | inline style | — | CSS inline (body background-color) |

---

## ETAPA 3 — EFEITOS PESADOS DETECTADOS

| Efeito | Localização exata | Valor | Risco TV Box |
|--------|------------------|-------|--------------|
| **filter blur** | AnimatedBackground.tsx L40, L55 | blur(20px) | Médio (2 elementos animados) |
| **filter blur** | AuroraBackground.css L23 | blur(100px) | **ALTO** — não usado em src_clean |
| **filter blur** | index.css .poster-aura L419 | blur(20px) | Médio |
| **backdrop-filter** | Details.tsx visionGlass L68 | blur(30px) | **ALTO** |
| **backdrop-filter** | Details.tsx L508 (trailer overlay) | backdrop-blur-2xl (~24px) | Médio |
| **backdrop-filter** | LiveTV.tsx L663, L718 | backdrop-blur-[30px] | Médio |
| **backdrop-filter** | LiveTV.tsx L809 | backdrop-blur-[80px] | **MUITO ALTO** |
| **backdrop-filter** | Login.tsx L78 | backdrop-blur-[30px] | Médio |
| **backdrop-filter** | WhoIsWatching.tsx L111 | backdrop-blur-[30px] | Médio |
| **filter blur** | Login.tsx L71-72 | blur-[30px] | Baixo (decorativo) |
| **filter blur** | WhoIsWatching.tsx L95, L99, L103 | blur-[80px], blur-[70px], blur-[60px] | **ALTO** (3 elementos) |
| **mix-blend-mode** | index.css .vision-glow L491 | soft-light | Médio |
| **backdrop-filter** | index.css .glass-panel-lilac L522 | blur(30px) | Médio |
| **animated gradient** | animations.css .animate-gradient | moveGradient 20s | Baixo |
| **animated gradient** | AnimatedBackground motion.div | 18s e 22s | Médio (2 elementos) |

---

## ETAPA 4 — Z-INDEX E SOBREPOSIÇÃO

| Elemento | position | z-index | Problema potencial |
|---------|----------|---------|---------------------|
| redx-background | absolute | -1 | OK — atrás do conteúdo |
| AnimatedBackground motion.div | absolute | — | OK — pointer-events-none |
| .aurora-fixed-container | fixed | -10 | OK — escondido em livetv/player via data-page |
| Details hero backdrop | absolute | — | OK — gradientes sobre imagem |
| Details trailer overlay | absolute | z-20 | OK — acima do hero |
| Details botão voltar | fixed | 99999 | OK — sempre clicável |
| LiveTV sidebar | — | — | OK — não bloqueia player |
| Player overlays | absolute | z-10 a z-50 | OK — acima do vídeo |
| .poster-aura | absolute | -1 | OK — atrás do card |
| .vision-glow | absolute | 5 | OK — decorativo |

**Conclusão:** Não há evidência de background cobrindo player ou bloqueando interação. O player define `data-page="player"` e o index.css esconde `.aurora-fixed-container` em `html[data-page="player"]` e `html[data-page="livetv"]`.

---

## ETAPA 5 — DUPLICAÇÃO DE BACKGROUND

| Situação | Local | Descrição |
|----------|-------|-----------|
| **AnimatedBackground** | Home, Movies, Series, Kids, MyList | Cada página monta seu próprio AnimatedBackground — não há duplicação na mesma tela |
| **redx-background** | App.tsx | Um único div global — OK |
| **Gradientes sobrepostos** | AnimatedBackground | Base (bg-cinema ou brandColor) + 2 motion.div blur — camadas intencionais |
| **Details** | Backdrop + gradientes | Imagem + 2 gradientes overlay — intencional |
| **WhoIsWatching** | Gradiente base + 4 blobs blur | 1 gradiente + 4 divs blur — pode ser excessivo |

**Conclusão:** Não há loops de renderização detectados. WhoIsWatching tem 4 elementos blur que podem ser reduzidos.

---

## ETAPA 6 — PERFORMANCE PARA TV BOX

| Background/Efeito | Uso GPU | Uso memória | Re-render | Recomendação |
|-------------------|---------|-------------|-----------|--------------|
| blur(20px) AnimatedBackground | Médio | Baixo | 2 motion.div animados | Reduzir para blur(12px) ou desativar em TV Box |
| backdrop-blur-[80px] LiveTV | **Muito alto** | Alto | — | **Reduzir para max 24px** |
| backdrop-blur-[30px] múltiplos | Alto | Médio | — | Reduzir para 12–16px em TV Box |
| blur-[80px] WhoIsWatching | **Muito alto** | Alto | — | **Reduzir para max 24px** |
| .poster-aura filter blur(20px) | Médio | Baixo | animação 4s | Considerar desativar em TV Box |
| .vision-glow mix-blend-mode | Médio | Baixo | — | OK se poucos elementos |
| animate-gradient 20s | Baixo | Baixo | — | OK |
| redx-background | Baixo | Baixo | — | OK — apenas gradientes |

**Regra de ouro:** blur acima de 40px é pesado em TV Box. O projeto tem blur-[80px] em LiveTV e WhoIsWatching.

---

## ETAPA 7 — ERROS QUE PODEM CAUSAR TELA PRETA

| Cenário | Arquivo | Condição | Risco |
|---------|---------|----------|-------|
| backdropUrl null/undefined | Details.tsx L491 | `backdropUrl \|\| PLACEHOLDER_POSTER` | **Mitigado** — fallback para PLACEHOLDER_POSTER |
| getMediaBackdrop retorna null | utils/mediaUtils | — | PLACEHOLDER_POSTER usado em Details |
| Imagem backdrop onError | Details.tsx L494-497 | onError troca para PLACEHOLDER_POSTER | **Mitigado** |
| Gradiente inválido | AnimatedBackground | brandColor hex inválido → rgb null | glowColor undefined — usa fallback rgba(247,37,133,0.2) |
| CSS background-image undefined | — | — | Não aplicável |
| Aurora não escondida no player | index.css L708-710 | data-page="player" | **Mitigado** — Aurora não é usada em src_clean |
| Player sem data-page | Player.tsx L36-37 | setAttribute data-page | **Mitigado** — sempre define ao montar |

**Conclusão:** O risco de tela preta por background é baixo. Os fallbacks (PLACEHOLDER_POSTER, onError) estão implementados. O principal risco seria um gradiente ou URL inválida em cenários edge.

---

## ETAPA 8 — RELATÓRIO FINAL ESTRUTURADO

### HomePage
- **Background:** AnimatedBackground (gradiente cinema + 2 motion.div blur 20px)
- **Arquivo:** Home.tsx, AnimatedBackground.tsx, animations.css
- **Tipo:** linear-gradient animado + blur
- **Impacto performance:** Médio — 2 blurs animados
- **Problema detectado:** blur(20px) em 2 elementos com animação 18s/22s pode pesar em TV Box fraca
- **Correção recomendada:** Reduzir blur para 12px ou adicionar classe TV Box que desativa motion.div

### MoviesPage
- **Background:** AnimatedBackground (idem Home)
- **Arquivo:** Movies.tsx, AnimatedBackground.tsx, animations.css
- **Tipo:** linear-gradient animado + blur
- **Impacto performance:** Médio
- **Problema detectado:** Idem Home
- **Correção recomendada:** Idem Home

### SeriesPage
- **Background:** AnimatedBackground (idem Home)
- **Arquivo:** Series.tsx, AnimatedBackground.tsx, animations.css
- **Tipo:** linear-gradient animado + blur
- **Impacto performance:** Médio
- **Problema detectado:** Idem Home
- **Correção recomendada:** Idem Home

### KidsPage
- **Background:** AnimatedBackground (idem Home)
- **Arquivo:** Kids.tsx, AnimatedBackground.tsx, animations.css
- **Tipo:** linear-gradient animado + blur
- **Impacto performance:** Médio
- **Problema detectado:** Idem Home
- **Correção recomendada:** Idem Home

### MyListPage
- **Background:** AnimatedBackground (idem Home)
- **Arquivo:** MyList.tsx, AnimatedBackground.tsx, animations.css
- **Tipo:** linear-gradient animado + blur
- **Impacto performance:** Médio
- **Problema detectado:** Idem Home
- **Correção recomendada:** Idem Home

### DetailsPage
- **Background:** Poster backdrop (imagem) + gradientes overlay
- **Arquivo:** Details.tsx
- **Tipo:** imagem dinâmica + gradientes + visionGlass backdrop-blur
- **Impacto performance:** Alto — visionGlass blur(30px), overlay trailer backdrop-blur-2xl
- **Problema detectado:** visionGlass usa blur(30px) em vários elementos; overlay de trailer backdrop-blur-2xl
- **Correção recomendada:** Reduzir visionGlass blur para 16px em TV Box; considerar overlay trailer sem blur

### LiveTVPage
- **Background:** Múltiplos backdrop-blur (sidebar 30px, painel EPG 80px)
- **Arquivo:** LiveTV.tsx
- **Tipo:** Tailwind backdrop-blur
- **Impacto performance:** **Muito alto** — backdrop-blur-[80px] no painel principal
- **Problema detectado:** blur 80px é extremamente pesado para GPU de TV Box
- **Correção recomendada:** **Prioritário** — reduzir para backdrop-blur-[24px] ou menos

### LoginPage
- **Background:** Gradiente + 2 blobs blur-[30px] + card backdrop-blur-[30px]
- **Arquivo:** Login.tsx
- **Tipo:** Tailwind blur + backdrop-blur
- **Impacto performance:** Médio
- **Problema detectado:** 3 elementos com blur (2 decorativos + 1 card)
- **Correção recomendada:** Reduzir blur decorativo para 16px; card pode manter 24px

### WhoIsWatchingPage
- **Background:** Gradiente + 4 blobs blur (80px, 70px, 60px) + card backdrop-blur-[30px]
- **Arquivo:** WhoIsWatching.tsx
- **Tipo:** Tailwind blur + backdrop-blur
- **Impacto performance:** **Muito alto** — blur-[80px], blur-[70px], blur-[60px]
- **Problema detectado:** 4 elementos com blur forte; 80px é crítico para TV Box
- **Correção recomendada:** **Prioritário** — reduzir todos para max 24px; considerar 1–2 blobs em vez de 4

### PlayerPage
- **Background:** Preto sólido (bg-black em overlays)
- **Arquivo:** Player.tsx, PlayerOverlays.tsx
- **Tipo:** cor sólida
- **Impacto performance:** Nenhum
- **Problema detectado:** Nenhum
- **Correção recomendada:** Nenhuma

### App global (redx-background)
- **Background:** Gradientes CSS (radial + linear)
- **Arquivo:** App.tsx, redx-bg.css
- **Tipo:** CSS gradientes estáticos
- **Impacto performance:** Baixo
- **Problema detectado:** Nenhum
- **Correção recomendada:** Nenhuma

---

## ETAPA 9 — TABELA RESUMO FINAL

| Página | Background | Onde está | Pode causar erro | Pode causar tela preta | Pode quebrar player |
|--------|------------|-----------|------------------|------------------------|---------------------|
| Home | AnimatedBackground + cinema | AnimatedBackground.tsx, animations.css | Não | Não | Não |
| Movies | AnimatedBackground + cinema | AnimatedBackground.tsx, animations.css | Não | Não | Não |
| Series | AnimatedBackground + cinema | AnimatedBackground.tsx, animations.css | Não | Não | Não |
| Kids | AnimatedBackground + cinema | AnimatedBackground.tsx, animations.css | Não | Não | Não |
| MyList | AnimatedBackground + cinema | AnimatedBackground.tsx, animations.css | Não | Não | Não |
| Details | Poster backdrop + overlays | Details.tsx | Não (fallback) | Baixo risco | Não |
| LiveTV | backdrop-blur 30px/80px | LiveTV.tsx | Não | Não | Não (player em rota separada) |
| Login | blur 30px + backdrop | Login.tsx | Não | Não | N/A |
| WhoIsWatching | blur 60–80px + backdrop | WhoIsWatching.tsx | Não | Não | N/A |
| Player | bg-black | PlayerOverlays.tsx | Não | Não | Não |
| App | redx-background | redx-bg.css | Não | Não | Não |

---

## CORREÇÕES RECOMENDADAS (PRIORIDADE)

1. **LiveTV — backdrop-blur-[80px]:** Reduzir para `backdrop-blur-[24px]` (ou `backdrop-blur-xl`).
2. **WhoIsWatching — blur-[80px], blur-[70px], blur-[60px]:** Reduzir todos para `blur-[24px]`; considerar remover 2 dos 4 blobs.
3. **AnimatedBackground — blur(20px):** Adicionar variante `tvBox` que usa `blur(12px)` ou desativa os motion.div.
4. **Details — visionGlass blur(30px):** Reduzir para 16px em TV Box (via media query ou classe).
5. **Compatibilidade TV Box:** Criar utilitário `useTVBoxMode()` e aplicar classes condicionais para reduzir blur/backdrop-filter quando detectado.

---

*Relatório gerado automaticamente. Nenhuma alteração de código foi feita.*

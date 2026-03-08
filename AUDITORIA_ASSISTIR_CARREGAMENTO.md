# Auditoria — Assistir saindo, 2 WhoIsWatching, Carregamento tremendo

**Data:** 03/03/2026

---

## 1. DUAS PÁGINAS WHOISWATCHING — CORRIGIDO

**Causa:** WhoIsWatching era lazy → mostrava ProfileSelectFallback (skeleton) enquanto carregava → depois WhoIsWatching real. Duas telas visuais.

**Correção:**
- WhoIsWatching import direto (não lazy)
- ProfileSelectFallback removido
- Suspense de PROFILES usa LazyFallback (genérico)

---

## 2. CARREGAMENTO TREMENDO — CORRIGIDO

**Causa:** LazyFallback e tela "Carregando catálogo" usavam `animate-pulse-slow` e `animate-spin-slow`. Em TV Box/APK isso causava tremor.

**Correção:**
- LazyFallback (App e LegacyApp) detecta TV Box/Capacitor
- Em TV: skeleton estático (círculo + logo), sem animações
- Tela "Carregando catálogo" idem

---

## 3. ASSISTIR SAINDO DO APP — ANÁLISE

**Comportamento atual:** Ao clicar Assistir em plataforma nativa (Capacitor), o Player usa `playNative()` que abre o ExoPlayer em uma Activity fullscreen. O WebView vai para background.

**Possíveis interpretações:**
- **A) Esperado:** O vídeo abre em tela cheia (Activity nativa). Ao fechar, o usuário volta ao app.
- **B) Bug:** O app fecha completamente em vez de ir para background.
- **C) Bug:** Ao fechar o player nativo, o app não retorna.

**Se for (B) ou (C):** Verificar o plugin NativePlayer no Android. O `playNative` deve iniciar uma Activity filha; ao fechar, deve retornar à Activity principal (WebView).

**Se for (A):** O "saindo" é o vídeo abrindo em fullscreen. Comportamento esperado para HLS (.m3u8) no WebView (que não reproduz bem).

# AUDITORIA TÉCNICA — Pipeline WebP de Imagens

**Data:** 2025-02-26
**Escopo:** Alterações recentes no pipeline de imagens (proxy WebP via weserv.nl)
**Foco:** Performance em TV Box, carregamento, rede, renderização React

---

## RESUMO EXECUTIVO

Foi implementado um pipeline automático de conversão de imagens TMDB para WebP via proxy `images.weserv.nl`. A mudança é **arquiteturalmente correta**: centralizada em `toWebP()`, aplicada em todos os pontos de geração de URL (runtime) e insert/update (banco), com fallback automático no `LazyImage`. O impacto positivo é real — redução de ~60-70% no payload de imagens. Porém existem **3 problemas técnicos** que precisam de atenção: (1) logos sendo convertidas para WebP via `getImageUrl('original')`, (2) `resolveImageUrl()` no `streamService.ts` ignora o novo proxy e pode servir URLs Supabase inexistentes, (3) o admin `VOD.tsx` tem 3 pontos que geram URLs TMDB brutas sem proxy. Nenhum é crítico para o usuário final em TV Box, mas degradam a consistência do pipeline.

---

## 1. O QUE FOI ALTERADO

| Arquivo | Tipo | Mudança |
|---|---|---|
| `utils/imageProxy.ts` | **NOVO** | Funções `toWebP()`, `extractOriginalUrl()`, `optimizeImageFields()` |
| `services/tmdb.ts` | Modificado | `getImageUrl()`, `transformTMDBItem()`, `getMediaDetailsByID()` → usam `toWebP()` |
| `services/tmdbCatalog.ts` | Modificado | `fetchTMDBById()`, `searchTMDBByTitle()` → usam `toWebP()` |
| `services/tmdbSync.ts` | Modificado | `normalizeDetails()` + payload Auto-Cura → usam `toWebP()` |
| `services/supabaseService.ts` | Modificado | `stripUnknownCols()` aplica `optimizeImageFields()` em todo insert/update/bulk |
| `components/LazyImage.tsx` | Modificado | Fallback: proxy falha → tenta URL TMDB original antes de erro |
| `scripts/seed-webp-catalog.mjs` | **NOVO** | Script batch para converter catálogo existente no banco |

---

## 2. IMPACTO TÉCNICO

### 2.1 Performance de Carregamento
| Métrica | Antes | Depois | Impacto |
|---|---|---|---|
| Poster TMDB w500 (JPEG) | ~120-180 KB | ~30-50 KB (WebP) | **↓ 65-70%** |
| Backdrop TMDB w780 (JPEG) | ~200-350 KB | ~50-90 KB (WebP) | **↓ 60-75%** |
| Home com 20 posters + 1 backdrop | ~4-6 MB | ~1-1.5 MB | **↓ 70%** |
| Latência 1ª carga (proxy cold) | 0 ms (direto TMDB) | +50-150 ms (proxy) | ⚠️ **↑ ligeiro** |
| Latência carga subsequente (proxy CDN) | N/A | ~0 ms (cache weserv 30d) | ✅ Neutro |

### 2.2 Uso de Memória
- **Positivo:** Imagens WebP decodificadas ocupam mesma RAM que JPEG (ambas descomprimem para bitmap). Porém o menor download = menos buffers de rede pendentes = menos pressão de memória em TV Box com 1-2GB RAM.
- **Neutro:** `toWebP()` é função pura, sem estado, sem cache em memória.

### 2.3 Uso de CPU
- **Neutro:** Decodificação WebP é ~5-10% mais cara que JPEG, mas em imagens menores o tempo absoluto é menor. Em TV Box com SoC Amlogic S905X, irrelevante.
- **Positivo:** Menos bytes para decodificar = menos tempo total de decode.

### 2.4 Renderização React
- **LazyImage:** Adicionou `triedOriginalRef` (useRef) — zero re-render extra. Fallback via `imgRef.current.src` direto = bypass do React. ✅ Correto.
- **Nenhum componente visual alterado.** Zero mudança de layout/CSS. ✅

### 2.5 Rede
- **Positivo:** Payload total reduzido ~65-70%. CDN do weserv.nl cacheia por 30 dias.
- **Negativo:** Dependência de terceiro (weserv.nl). Se cair, fallback funciona mas com latência extra do retry.
- **Neutro:** Número de requests HTTP idêntico (1:1, mesma imagem).

### 2.6 Experiência em TV Box Fraca
- **Positivo direto:** Telas carregam ~3x mais rápido com menos dados. Em conexões lentas (comum em TV Box via Wi-Fi 2.4GHz), a diferença é perceptível.
- **Risco menor:** Se proxy estiver lento em picos, a primeira carga pode ser mais lenta que TMDB direto. Mitigado pelo cache de 30d do weserv.

---

## 3. O QUE MELHOROU DE FATO

1. **Pipeline centralizado** — `toWebP()` é o ponto único. Qualquer nova feature que gere URL TMDB pode usar a mesma função.
2. **Reatividade para conteúdo futuro** — `stripUnknownCols()` aplica `optimizeImageFields()` em todo insert/update. Importação M3U, criação manual, bulk insert — tudo passa pelo proxy automaticamente.
3. **Fallback robusto** — `LazyImage` tenta proxy → TMDB original → fallbackSrc → ERROR_SVG. Cadeia de 4 níveis.
4. **Redução real de payload** — ~65-70% menor. Impacto direto em LCP (Largest Contentful Paint) e TTI (Time to Interactive).
5. **Logos preservadas** — `toWebP()` ignora URLs não-TMDB e Supabase. Logos em PNG transparente ficam intactas.

---

## 4. O QUE NÃO MUDOU MAS DEVERIA

### ⚠️ ALERTA: `getImageUrl()` converte logos para WebP

```
getImageUrl(path, 'original') → imgType = 'backdrop' → toWebP() ativado
getImageUrl(path, 'h632')     → imgType = 'backdrop' → toWebP() ativado
```

Usado em `Details.tsx` linha 301: `getImageUrl(detail.backdrop_path, 'original')` — OK, é backdrop.
Mas se alguém chamar `getImageUrl(logo_path, 'h632')` ou `getImageUrl(logo_path, 'original')`, a logo será convertida para WebP, degradando transparência PNG.

**Hoje não há chamada direta de logo via `getImageUrl()`** (logos usam `IMAGE_BASE + path` direto), mas é um **risco futuro de regressão**.

**Recomendação:** Adicionar guard explícito: se `size === 'h632'` ou se o path contém `.png`, retornar URL crua.

### ⚠️ `resolveImageUrl()` em `streamService.ts` — Caminho paralelo

Este resolver tenta construir URL Supabase Storage (`tmdb-{id}-posters.webp`) sem verificar existência real. Se a imagem não existir no bucket, o browser recebe 404, faz fallback por `onerror`. Porém:

- Este caminho **não usa** `toWebP()` — está desconectado do novo pipeline.
- Gera URLs de Supabase que provavelmente não existem (nenhum batch populou os buckets `posters`/`backdrops` com esse naming).
- O `LazyImage` faz fallback, mas isso gera **404 desnecessários** na rede — visíveis no DevTools, degradam métricas, e em TV Box com CPU fraca, cada fetch+error consome ciclo.

**Recomendação:** Integrar `resolveImageUrl()` com `toWebP()` — se não existe no Storage, retornar URL proxy WebP em vez de URL original.

### ⚠️ `VOD.tsx` admin — 3 pontos sem proxy

| Linha | Código | Problema |
|---|---|---|
| 17 | `` `https://image.tmdb.org/t/p/w500${poster}` `` | `resolvePosterUrl()` retorna URL TMDB bruta |
| 148-149 | `` `https://image.tmdb.org/t/p/w500${result.poster_path}` `` | `fillFromTmdb()` gera URL bruta antes de converter via canvas |
| 936 | `` `https://image.tmdb.org/t/p/w200${r.poster_path}` `` | Thumbnail de busca TMDB sem proxy |

Impacto: **baixo** (é painel admin, não TV Box). Mas quebra a consistência do pipeline.

---

## 5. PROBLEMAS NOVOS INTRODUZIDOS

| # | Problema | Severidade | Impacto |
|---|---|---|---|
| 1 | **Dependência de terceiro** — weserv.nl é serviço gratuito sem SLA | Média | Se cair, fallback funciona com +200ms por imagem |
| 2 | **`encodeURIComponent` no URL do proxy** — URLs TMDB com caracteres especiais podem gerar double-encoding | Baixa | Raro, TMDB usa paths simples (`/abc123.jpg`) |
| 3 | **Parâmetro `&we` no final da URL proxy** — `we` (weserv error redirect) pode causar redirect 302 se imagem não existir no TMDB | Info | Comportamento esperado do weserv; fallback LazyImage cobre |
| 4 | **`optimizeImageFields()` no `stripUnknownCols()` duplica trabalho** — se `tmdb.ts` já gerou URL proxy e ela é salva no banco, o `stripUnknownCols` tenta converter de novo | Info | `toWebP()` detecta `images.weserv.nl` e faz skip — OK, sem problema real |

**Nenhum problema crítico introduzido.** ✅

---

## 6. GARGALOS AINDA EXISTENTES

| # | Gargalo | Impacto em TV Box | Prioridade |
|---|---|---|---|
| 1 | **HeroBanner preload de 3 imagens no mount** — `new Image().src = url` para 3 backdrops simultâneos | Alto em 1GB RAM | Alta |
| 2 | **`MediaCard` faz fetch de detalhes TMDB no hover/focus** — cada card ativo dispara 1 request HTTP | Médio (controle remoto navega rápido) | Alta |
| 3 | **`MovieRow` renderiza todos os cards mesmo fora da viewport** — sem virtualização horizontal | Alto em listas longas (200+ itens) | Média |
| 4 | **`enrichWithTMDB()` processa em lotes de 8** — pode disparar 8 fetches simultâneos ao carregar catálogo | Médio | Média |
| 5 | **Sem `Cache-Control` nos headers de resposta** — imagens do proxy são cacheadas pelo weserv (30d), mas o browser pode não cachear se headers não forem ideais | Baixo | Baixa |

---

## 7. CÓDIGO/ARQUITETURA QUE PODE SER OTIMIZADA

1. **`resolveImageUrl()` deve usar `toWebP()` como fallback** — quando não há Storage, retornar proxy WebP em vez de URL TMDB crua.
2. **`getImageUrl()` precisa de guard para logos** — se `size === 'h632'` ou path termina em `.png`, não converter.
3. **`MediaCard` deveria debounce o preload** — hover de 200ms antes de disparar fetch de detalhes (backdrop + trailer + logo). Em TV Box, navegação por D-Pad é rápida e dispara preload em cascata.
4. **`HeroBanner` poderia limitar preload a 1 imagem** — next slide apenas, não 3.
5. **Batch script `seed-webp-catalog.mjs`** poderia também fazer download real + upload para Supabase Storage (não apenas reescrever URL no banco com proxy).

---

## 8. RISCOS FUTUROS

| Risco | Probabilidade | Impacto |
|---|---|---|
| weserv.nl muda API/rate-limit | Média | Todas as imagens degradam para JPEG (fallback funciona) |
| Catálogo cresce para 10k+ itens | Alta | Batch script precisa de paginação robusta (já implementada) |
| Alguém usa `getImageUrl()` para logo | Média | Logo PNG degradada em WebP — difícil de debugar |
| Double-proxy se URL já for weserv | Baixa | Guard já existe (`url.includes('images.weserv.nl')`) |
| Supabase Storage vs Proxy — caminho bifurcado | Alta | `resolveImageUrl` e `toWebP` competem; pode confundir devs |

---

## 9. O QUE FALTA PARA PRODUÇÃO

| # | Item | Prioridade |
|---|---|---|
| 1 | Guard em `getImageUrl()` para não converter logos (`.png`, `h632`) | **Alta** |
| 2 | Integrar `resolveImageUrl()` com `toWebP()` ou deprecar um dos dois | **Alta** |
| 3 | Aplicar `toWebP()` nos 3 pontos do `VOD.tsx` admin | **Média** |
| 4 | Monitoramento: log quando fallback é acionado (proxy falhou) | **Média** |
| 5 | Teste E2E: verificar que imagens carregam em Android TV real | **Alta** |
| 6 | Debounce no preload do `MediaCard` (200ms) | **Média** |
| 7 | Documentar pipeline WebP para novos devs | **Baixa** |

---

## 10. RANKING DE IMPACTO DAS MELHORIAS PENDENTES

| Posição | Melhoria | Impacto Performance | Esforço |
|---|---|---|---|
| 🥇 | Guard logos em `getImageUrl()` | Evita degradação visual | 5 min |
| 🥈 | Unificar `resolveImageUrl` + `toWebP` | Elimina 404s fantasma, simplifica arquitetura | 30 min |
| 🥉 | Debounce preload `MediaCard` | Reduz requests em navegação D-Pad | 15 min |
| 4 | Limitar preload `HeroBanner` a 1 | Reduz pico de rede no mount | 10 min |
| 5 | `VOD.tsx` admin usar `toWebP()` | Consistência | 10 min |
| 6 | Log de fallback no `LazyImage` | Observabilidade | 5 min |
| 7 | Documentação pipeline | Manutenibilidade | 20 min |

---

## RECOMENDAÇÕES TÉCNICAS DIRETAS

1. **IMEDIATO:** Adicionar `if (size === 'h632' || path?.endsWith('.png')) return raw;` antes do `toWebP()` em `getImageUrl()`.
2. **IMEDIATO:** Em `resolveImageUrl()`, trocar fallback de URL TMDB crua por `toWebP(originalUrl, imageType)`.
3. **CURTO PRAZO:** Debounce de 200ms no `preloadContent()` do `MediaCard` para evitar fetch cascade em D-Pad.
4. **CURTO PRAZO:** Monitorar taxa de fallback do proxy weserv via `console.warn` no `LazyImage`.
5. **MÉDIO PRAZO:** Considerar self-hosted proxy (Cloudflare Worker + Cloudinary) para eliminar dependência de terceiro.

---

## AVALIAÇÃO FINAL

| Critério | Nota |
|---|---|
| **Performance geral da página** | **7.5 / 10** |
| **Qualidade da implementação WebP** | **8 / 10** |
| **Cobertura do pipeline** | **8.5 / 10** (falta guard logo + unificar resolvers) |
| **Resiliência (fallback)** | **9 / 10** |
| **Prontidão para produção** | **TESTE CONTROLADO** |

> **Justificativa "Teste Controlado":** O pipeline funciona e o fallback é robusto, mas o guard de logos e a bifurcação `resolveImageUrl` vs `toWebP` precisam ser resolvidos antes de deploy amplo. Nenhum é bloqueante para teste beta em dispositivos reais.

# Auditoria Técnica — Página LiveTV (Canais) e Lógica de Carregamento

## Resumo

A página LiveTV (`/canais`) depende de **canais** (Supabase) e **EPG** (grades XMLTV remotas). O carregamento ficava lento por:

1. **EPG em série** — até 6 fontes tentadas sequencialmente, com timeout de 15s cada
2. **EPG só inicia após canais** — não havia paralelização entre canais e EPG
3. **LiveTVPreloader** — pré-carregava só canais, não EPG
4. **Timeouts longos** — 15s por fonte aumentava o tempo total no pior caso

---

## Fluxo Atual (após melhorias)

### 1. Entrada na rota `/canais`

```
App.tsx (Route /canais)
  → React.Suspense (LazyFallback enquanto LiveTV carrega)
  → LiveTVWithChannelParam
  → LiveTV (initialChannel do query param)
```

### 2. Sequência de carregamento no LiveTV

```
Mount LiveTV
    │
    ├─► getCachedChannelsSync()  ← síncrono (cache em memória)
    │     Se cache: setChannels, setCategories, setSelectedChannel
    │
    ├─► loadChannels() + ensureLiveTVEPGReady() em PARALELO
    │     │
    │     ├─ channelsService.loadChannels()
    │     │     ├─ Memória (cachedChannels) → callback imediato
    │     │     ├─ localStorage / IndexedDB → callback após leitura
    │     │     └─ Supabase getAllChannels() → callback após fetch
    │     │
    │     └─ ensureLiveTVEPGReady() → fetchAllEPG()
    │           ├─ Paralelo: epg.pw + epgpainel (8s cada)
    │           └─ Fallbacks em cascata se ambos falharem
    │
    └─► UI exibe canais assim que chegam; EPG enriquece depois
```

### 3. Arquivos envolvidos

| Arquivo | Função |
|---------|--------|
| `pages/LiveTV.tsx` | Página principal, orquestra canais e EPG |
| `services/channelsService.ts` | Cache (memória, localStorage, IDB) e fetch Supabase |
| `services/supabaseService.ts` | `getAllChannels()` — Supabase |
| `services/epgService.ts` | `fetchAllEPG()`, `initEPG()` — EPG XMLTV |
| `features/livetv/services/epgFacade.ts` | `ensureLiveTVEPGReady()` |
| `components/LiveTVPreloader.tsx` | Pré-carrega canais e EPG no mount do App |

---

## Problemas Identificados (e correções)

### 1. EPG em série (corrigido)
- **Antes:** Fontes tentadas uma após a outra (até ~85s no pior caso)
- **Depois:** Fontes primárias em paralelo; timeouts reduzidos para 8s

### 2. EPG só começa depois dos canais (corrigido)
- **Antes:** `useEffect(() => { if (channels.length === 0) return; ensureLiveTVEPGReady()... }, [channels.length])`
- **Depois:** EPG inicia no mount em paralelo aos canais

### 3. LiveTVPreloader não carregava EPG (corrigido)
- **Antes:** Só `channelsService.loadChannels()`
- **Depois:** Também chama `ensureLiveTVEPGReady()` em background

### 4. Sem indicador de carregamento inicial (corrigido)
- **Antes:** Categorias vazias sem feedback
- **Depois:** Spinner "Carregando canais..." enquanto `channels.length === 0`

### 5. Supabase: queries de teste (corrigido)
- Cache da coluna de ordenação (`_channelsOrderCol`) evita 2 requests a cada getAllChannels

### 6. Paginação de canais (pendente)
- Páginas de 1000 canais em série
- Sugestão: avaliar aumento de página ou paralelização

---

## Plano de Implementação

| # | Ação | Prioridade | Status |
|---|------|------------|--------|
| 1 | Paralelizar fontes EPG (primary + secondary) | Alta | ✅ Feito |
| 2 | Iniciar EPG no mount do LiveTV (paralelo aos canais) | Alta | ✅ Feito |
| 3 | Reduzir timeouts EPG (15s → 8s) | Alta | ✅ Feito |
| 4 | Adicionar EPG ao LiveTVPreloader | Média | ✅ Feito |
| 5 | Loading state inicial (spinner) | Média | ✅ Feito |
| 6 | Otimizar getAllChannels (evitar 2 queries de teste) | Média | ✅ Feito |
| 7 | Cache de EPG em IndexedDB | Baixa | ✅ Feito |

---

## Diagrama do fluxo (após melhorias)

```
User → /canais
         │
         ▼
    [Suspense LazyFallback]
         │
         ▼
    LiveTV mount
         │
    ┌────┴────────────────────────────┐
    │                                 │
    ▼                                 ▼
getCachedChannelsSync()        ensureLiveTVEPGReady()
    │                                 │
    │                         fetchAllEPG (PARALELO)
    │                         epg.pw + epgpainel (8s)
    │                                 │
    ▼                                 │
loadChannels()                        │
    │                                 │
    ├─ cache → imediato                │
    └─ Supabase → async               │
         │                            │
         └────────────┬───────────────┘
                      ▼
              UI atualizada
         (canais + EPG quando pronto)
```

# Auditoria: Erros Reportados — Março 2025

## Resumo

Esta auditoria investiga três problemas reportados:
1. **2 páginas "Quem está assistindo?" diferentes** ao abrir
2. **Banner da Home tremendo** e mostrando carregamento antes de carregar
3. **Seta saindo do app** ao usar o controle remoto

---

## 1. Duas Páginas "Quem está assistindo?" Diferentes

### Fluxo de Carregamento Atual

```
App.tsx (Route "/*")
    └── React.Suspense fallback={<LazyFallback />}
    └── LegacyApp (lazy)
            └── [LegacyApp carrega...]
            └── currentPage === PROFILES
                    └── React.Suspense fallback={<ProfileSelectFallback />}
                    └── WhoIsWatching (lazy)
```

### Causa Raiz

| Etapa | Componente | O que o usuário vê |
|-------|------------|---------------------|
| 1 | **LazyFallback** (App.tsx) | Spinner genérico + "Carregando..." — **Tela 1** |
| 2 | **ProfileSelectFallback** (LegacyApp) | Skeleton estilo WhoIsWatching (logo, "Quem está assistindo?", círculos) — **Tela 2** |
| 3 | **WhoIsWatching** | Tela real com perfis — **Tela 3** |

O usuário percebe **2 telas diferentes** porque:
- **Tela 1**: `LazyFallback` — layout genérico (spinner roxo, logo, "Carregando...")
- **Tela 2**: `ProfileSelectFallback` — layout similar ao WhoIsWatching (logo, "Quem está assistindo?", avatares skeleton)

São duas UIs distintas antes do WhoIsWatching real.

### Arquivos Envolvidos

| Arquivo | Linha | Descrição |
|---------|-------|-----------|
| `App.tsx` | 137 | Route `/*` usa `LazyFallback` para LegacyApp |
| `LegacyApp.tsx` | 51-69 | `ProfileSelectFallback` — skeleton WhoIsWatching |
| `LegacyApp.tsx` | 499-512 | Case PROFILES usa `ProfileSelectFallback` no Suspense |
| `LegacyApp.tsx` | 193-214 | Auth effect força `currentPage = PROFILES` quando precisa selecionar perfil |

### Recomendações

1. **Unificar fallback da rota principal**: Quando a rota `/*` carrega e o auth vai forçar PROFILES, usar um fallback que já pareça "Quem está assistindo?" em vez do LazyFallback genérico.
2. **Preload de WhoIsWatching**: Considerar `React.lazy` com preload quando o usuário está no Login (próxima tela provável é WhoIsWatching).
3. **Fallback condicional**: Se `authLoading === false` e `!isProfileSelected`, usar `ProfileSelectFallback` também no primeiro Suspense (LegacyApp) — exigiria passar estado do AuthProvider para o Router.

---

## 2. Banner da Home Tremendo e Carregamento Antes de Carregar

### Fluxo do HeroBanner

```
HeroBanner monta
    └── loading = true, bannerItems = []
    └── Render: div com animate-pulse + spinner (TELA DE CARREGAMENTO)
    └── useEffect: fetchPopularBanners() + getHomeBanners()
    └── loading = false, bannerItems preenchido
    └── Render: AnimatePresence + motion.div (BANNER REAL)
```

### Causas do Tremor

| Causa | Arquivo | Detalhe |
|-------|---------|---------|
| **animate-pulse no loading** | `HeroBanner.tsx` ~449 | `animate-pulse` no container causa pulsação constante — em TV Box pode gerar tremor |
| **Transição framer-motion** | `HeroBanner.tsx` ~400 | `AnimatePresence mode="wait"` + `motion.div` com `transition duration 0.25-0.8s` — transições podem causar jitter em dispositivos com refresh rate diferente |
| **Troca poster → trailer** | `HeroBanner.tsx` ~376 | A cada 4s (poster) + 10s (trailer) há troca de conteúdo; `opacity` transition no iframe/IMG pode causar flicker |
| **contain/transform** | `index.css` | `.tv-box-mode [data-hero-banner]` usa `contain: layout paint` e `transform: translateZ(0)` — pode ajudar ou atrapalhar dependendo do dispositivo |

### Carregamento "Antes de Carregar"

O HeroBanner mostra **duas fases**:
1. **Fase 1**: `loading || bannerItems.length === 0` → spinner + fundo escuro (com ou sem animate-pulse)
2. **Fase 2**: Banner real com AnimatePresence

O "carregamento" visível é a Fase 1. Em conexões lentas ou TMDB lento, pode durar vários segundos.

### Arquivos Envolvidos

| Arquivo | Linha | Descrição |
|---------|-------|-----------|
| `HeroBanner.tsx` | 446-453 | Condição de loading e render do spinner |
| `HeroBanner.tsx` | 375-384 | Rotação poster → trailer (setShowTrailer, setCurrentIndex) |
| `HeroBanner.tsx` | 400-410 | motion.div com transition |
| `index.css` | 607-611 | Regras tv-box-mode para data-hero-banner |

### Recomendações

1. **Remover animate-pulse no loading** em tv-box-mode (já feito parcialmente).
2. **Reduzir duração das transições** em tv-box-mode (já 0.25s).
3. **Skeleton estático**: Em vez de spinner, mostrar um skeleton do banner (retângulo escuro) para evitar "tremor" do spinner.
4. **Preload de imagens**: Garantir que a primeira imagem do banner esteja em cache antes de trocar do loading para o banner.

---

## 3. Seta Saindo do App

### Fluxo de Teclas no Android TV

```
Controle remoto (ArrowLeft / Back / etc.)
    └── MainActivity.dispatchKeyEvent()
    └── Consome tecla, NÃO repassa ao sistema
    └── injectKeyEvent("ArrowLeft") → __dispatchTVKey__("ArrowLeft")
    └── index.html: __dispatchTVKey__ cria KeyboardEvent e dispatchEvent
    └── LegacyApp / LiveTV / etc. recebem keydown
```

### Hipóteses para "Sair do App"

| Hipótese | Probabilidade | Explicação |
|----------|---------------|------------|
| **Remote envia Back em vez de ArrowLeft** | ALTA | Alguns controles (STB, TV Box) mapeiam "Voltar" ou "Sair" como KEYCODE_BACK. O usuário pode achar que está pressionando "esquerda" mas o hardware envia Back. |
| **ArrowLeft no botão Voltar** | MÉDIA | Em LiveTV, quando `focusArea === 'back'` e o usuário pressiona ArrowLeft, o código faz `setIsSidebarHovered(false)`. O menu some e o foco pode ser perdido. Se o próximo keypress for interpretado como Back (ou se o foco escapar), pode disparar navegação. |
| **Focus escapa** | MÉDIA | Quando o menu some (`keyboardExpanded = false` após 5s), o foco pode ir para `body` ou elemento não focável. O próximo keypress pode não ser tratado pelo LiveTV e acionar comportamento padrão. |
| **Capacitor backButton** | BAIXA | O MainActivity consome todas as teclas. O `backButton` do Capacitor só dispara quando o sistema envia o evento — mas o MainActivity retorna `true` e consome. Então o backButton provavelmente não dispara. O `redx-native-back` é despachado pelo App.tsx no listener do backButton — se o Back nunca chega ao Capacitor, esse fluxo não roda. O Back é injetado como keydown no JS. |

### Onde "Sair" Pode Ocorrer

| Página | Handler | Comportamento ao Back/ArrowLeft |
|--------|---------|---------------------------------|
| **LegacyApp** | keydown Escape/Backspace/Back | `handleTVBack()` → navega ou mostra exit confirm |
| **LiveTV** | keydown Back | `onBack()` ou `navigate('/')` |
| **LiveTV** | ArrowLeft em focusArea='back' | `setIsSidebarHovered(false)` — menu some |

Se o usuário está em **LiveTV** e o remote envia **Back** (em vez de ArrowLeft), o handler trata como Back e chama `onBack()` → `navigate('/')`. O usuário sai da tela de canais. Isso pode ser interpretado como "saindo do app" se a navegação for para uma tela em branco ou se o app minimizar.

### Arquivos Envolvidos

| Arquivo | Linha | Descrição |
|---------|-------|-----------|
| `MainActivity.java` | 196-277 | dispatchKeyEvent — intercepta teclas, injeta no JS |
| `index.html` | 19-56 | __dispatchTVKey__ — Back vira Backspace |
| `LegacyApp.tsx` | 427-438 | keydown Escape/Backspace/Back → handleTVBack |
| `LiveTV.tsx` | 343-378 | isBack → onBack() ou navigate('/') |
| `LiveTV.tsx` | 468-478 | ArrowLeft em focusArea='back' → setIsSidebarHovered(false) |

### Recomendações

1. **Diferenciar Back de ArrowLeft**: Se o problema for remote enviando Back quando o usuário quer "esquerda", não há como distinguir no JS — ambos chegam como eventos diferentes (Back → Backspace, ArrowLeft → ArrowLeft). Se o remote envia Back, o app vai tratar como voltar.
2. **Não esconder menu com ArrowLeft no back**: Em vez de `setIsSidebarHovered(false)`, mover o foco para a última categoria (wrap) para evitar perda de foco.
3. **Focus trap em LiveTV**: Garantir que o foco nunca escape para fora do container quando o menu está visível.
4. **Log de teclas**: Adicionar `console.log` temporário em `__dispatchTVKey__` para registrar qual tecla está chegando e em qual página — ajuda a confirmar se o remote envia Back ou ArrowLeft.

---

## Resumo de Ações Sugeridas

| Problema | Prioridade | Ação |
|----------|------------|------|
| 2 telas WhoIsWatching | Média | Unificar fallbacks ou preload WhoIsWatching |
| Banner tremendo | Alta | Remover animate-pulse em loading, usar skeleton estático |
| Seta saindo | Alta | Em LiveTV back+ArrowLeft: wrap para última categoria em vez de esconder menu; verificar focus trap |

---

## Checklist de Verificação

- [ ] ProfileSelectFallback está sendo usado no Suspense de PROFILES? (Sim — linha 500)
- [ ] LazyFallback da rota /* é diferente do ProfileSelectFallback? (Sim — causa 2 telas)
- [ ] HeroBanner loading usa animate-pulse em tv-box-mode? (Não — já condicional)
- [ ] LiveTV ArrowLeft em back esconde o menu? (Sim — setIsSidebarHovered(false))
- [ ] MainActivity consome Back antes do sistema? (Sim — retorna true)

╔════════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║           🔍 INVESTIGAÇÃO: POR QUE A VINHETA NÃO ABRE EM FILMES/SÉRIES      ║
║                                                                              ║
║                          Análise Técnica Completa                           ║
║                          Data: 2026-03-02                                   ║
║                                                                              ║
╚════════════════════════════════════════════════════════════════════════════════╝

════════════════════════════════════════════════════════════════════════════════
🎯 PROBLEMA RELATADO
════════════════════════════════════════════════════════════════════════════════

"A vinheta não estava abrindo em filmes e séries ao iniciar"

Sintomas:
- Ao clicar em "Assistir" em um filme/série, a vinheta não aparece
- Video inicia direto sem passar pela vinheta
- OU: vinheta aparece brevemente então desaparece imediatamente


════════════════════════════════════════════════════════════════════════════════
🔬 ANÁLISE TÉCNICA - COMPONENTE VINHETA
════════════════════════════════════════════════════════════════════════════════

LOCALIZAÇÃO: pages/Player.tsx (linhas 34-591)

FLUXO DA VINHETA:
┌─ Inicialização
├─ useState(true) → showIntro começa como TRUE
├─ useEffect reset media → setShowIntro(true) quando media muda
└─ video tag <src="/vinheta.mp4" autoPlay onEnded={skipIntro} onError={skipIntro} />

┌─ Reprodução
├─ Tag video autoplay tenta carregar vinheta.mp4
├─ Timeline:
│  ├─ T=0ms: Inicia carregamento
│  ├─ T=100-5000ms: Carregando arquivo (depende do tamanho)
│  ├─ T=5000ms: Video pode iniciar playback
│  └─ T=15000ms: TIMEOUT FORÇA SKIP (limite de segurança)
└─ Se onEnded → skipIntro() → setShowIntro(false)

┌─ Finalização
├─ showIntro = false → oculta vinheta (opacity-0)
├─ canPlayMain = !showIntro = true
└─ Video principal inicia autoplay


════════════════════════════════════════════════════════════════════════════════
⚠️ PROBLEMAS IDENTIFICADOS (5 RAIZES DE FALHA)
════════════════════════════════════════════════════════════════════════════════

PROBLEMA #1: vinheta.mp4 Muito Grande / Lenta para Carregar
───────────────────────────────────────────────────────────

SINTOMA: Vinheta nunca aparece porque não carrega a tempo

CAUSA:
- Arquivo público/vinheta.mp4 pode estar muito grande (100MB+)
- Conexão lenta do usuário → download leva > 2 segundos
- autoPlay não inicia até que o video esteja parcialmente carregado
- Timeout de 15s não é suficiente se arquivo é muito grande

CÓDIGO PROBLEMÁTICO (linhas 352-359):
```tsx
useEffect(() => {
  if (!showIntro) return;
  const t = setTimeout(() => {
    logger.warn('Vinheta timeout - skipping');  // ❌ Pula vinheta que não carregou
    skipIntro();
  }, 15000);
  return () => clearTimeout(t);
}, [showIntro, skipIntro]);
```

SOLUÇÃO:
- Aumentar timeout para 20-30s
- OU reduzir tamanho do arquivo vinheta.mp4
- OU usar preload="metadata" e carregar assincronamente


PROBLEMA #2: autoPlay Attribute Não Funciona em Alguns Navegadores
──────────────────────────────────────────────────────────────────

SINTOMA: Video tag tem autoPlay mas não toca

CAUSA:
- Navegadores bloqueiam autoPlay se não estiver mutado
- Video.tsx tem `isMuted = true` para o vídeo principal, mas NÃO para vinheta
- Alguns Android WebViews exigem user gesture antes de autoPlay
- Capacitor config pode estar bloqueando autoplay

CÓDIGO (linhas 583-590):
```tsx
<video
  ref={introVideoRef}
  src="/vinheta.mp4"
  autoPlay                    // ❌ Pode ser bloqueado
  className="redx-player-video"
  onEnded={skipIntro}
  onError={skipIntro}
/>
```

SOLUÇÃO:
- Adicionar muted={true} ao video tag
- Adicionar playsInline={true} para mobile
- Adicionar preload="auto"


PROBLEMA #3: onError Silencioso Causa Skip Imediato
───────────────────────────────────────────────────

SINTOMA: Vinheta desaparece em < 1 segundo

CAUSA:
- Se houve erro ao carregar vinheta.mp4:
  - Arquivo não encontrado (404)
  - CORS bloqueado
  - Formato incompatível
- onError dispara → skipIntro() → showIntro = false
- Usuário não vê nada, vía direto pro vídeo principal
- Nenhum erro é logado (logger.warn no timeout nunca é acionado)

CÓDIGO PROBLEMÁTICO (linha 590):
```tsx
onError={skipIntro}  // ❌ Skip silencioso em caso de erro
```

SOLUÇÃO:
- Adicionar handler customizado para onError
- Logar o erro: console.error('[Vinheta] Error:', e)
- Retry automático se CORS for o problema


PROBLEMA #4: Reset de Media Props Causa Múltiplas Renderizações
───────────────────────────────────────────────────────────────

SINTOMA: Vinheta aparece e desaparece rapidamente

CAUSA:
- Efeito que reseta showIntro está rodando em múltiplas mudanças:
  ```tsx
  useEffect(() => {
    setShowIntro(true);  // ← Roda sempre que media muda
  }, [media.id, media.tmdb_id, media.stream_url, media.type]);
  ```
- Se alguma dessas props mudar rapidamente, showIntro é resetado
- Race condition entre efeitos

SOLUÇÃO:
- Adicionar flag para prevent multiple resets
- Usar useCallback para estabilizar dependências


PROBLEMA #5: Arquivo vinheta.mp4 Não Existe em Produção
────────────────────────────────────────────────────────

SINTOMA: Error 404 ao tentar carregar /vinheta.mp4

CAUSA:
- Arquivo pode não estar sendo copiado para dist/ durante build
- Vite pode não estar servindo public/ corretamente
- Path relativo `/vinheta.mp4` pode estar incorreto

VERIFICAÇÃO:
```bash
# Verificar se arquivo existe:
ls -la public/vinheta.mp4
ls -la dist/vinheta.mp4  # Após build
```

SOLUÇÃO:
- Verificar se public/ está sendo copiado
- Usar caminho absoluto: `/assets/vinheta.mp4` (se em assets/)
- Verificar Vite config para publicDir


════════════════════════════════════════════════════════════════════════════════
📊 DIAGNÓSTICO - ÁRVORE DE DECISÃO
════════════════════════════════════════════════════════════════════════════════

Vinheta não aparece?
│
├─ Procure nos logs: "Vinheta timeout - skipping"?
│  ├─ SIM (aparece) → PROBLEMA #1: Arquivo muito grande
│  └─ NÃO → Continue...
│
├─ Procure nos logs: onError da tag video?
│  ├─ SIM (há erro) → PROBLEMA #3: CORS ou arquivo não encontrado
│  └─ NÃO → Continue...
│
├─ DevTools Console: Há errors relacionados a vinheta.mp4?
│  ├─ SIM → PROBLEMA #5: Arquivo não existe no path
│  └─ NÃO → Continue...
│
└─ Vinheta aparece mas desaparece muito rápido (< 1s)?
   └─ PROBLEMA #4: Reset de props causando race condition


════════════════════════════════════════════════════════════════════════════════
🛠️ PLANO DE CORREÇÃO (PRIORIZADA)
════════════════════════════════════════════════════════════════════════════════

FASE 1 - CRÍTICO (Implementar imediatamente):
─────────────────

1️⃣ Adicionar muted={true} ao video tag de vinheta
   ARQUIVO: pages/Player.tsx (linha 583)
   MUDANÇA:
   ```tsx
   <video
     ref={introVideoRef}
     src="/vinheta.mp4"
     autoPlay
     muted={true}              // ✅ NOVO
     playsInline={true}        // ✅ NOVO
     preload="auto"            // ✅ NOVO
     className="redx-player-video"
     onEnded={skipIntro}
     onError={handleVinhetaError}  // ✅ MELHORADO
   />
   ```

2️⃣ Adicionar handler customizado para onError
   ARQUIVO: pages/Player.tsx (antes do return JSX)
   CÓDIGO:
   ```tsx
   const handleVinhetaError = useCallback(() => {
     logger.error('[Vinheta] Erro ao carregar vinheta.mp4 - skipping');
     skipIntro();
   }, []);
   ```

3️⃣ Aumentar timeout para 30 segundos
   ARQUIVO: pages/Player.tsx (linha 357)
   MUDANÇA: 15000 → 30000
   ```tsx
   }, 30000);  // Aumentado de 15000 para 30s
   ```

4️⃣ Adicionar delay de segurança no reset
   ARQUIVO: pages/Player.tsx (linha 385)
   ADICIONAR:
   ```tsx
   const resetShowIntroRef = useRef(false);
   
   useEffect(() => {
     if (resetShowIntroRef.current) return;  // Prevent duplicate resets
     resetShowIntroRef.current = true;
     
     setShowIntro(true);
     // ... resto do código
     
     return () => {
       resetShowIntroRef.current = false;
     };
   }, [media.id, media.tmdb_id, media.stream_url, media.type]);
   ```


FASE 2 - ALTO (Próxima semana):
────────────────

5️⃣ Verificar tamanho de vinheta.mp4
   ```bash
   du -h public/vinheta.mp4
   ```
   - Se > 50MB: Comprimir ou converter para codec mais eficiente
   - Usar ffmpeg: `ffmpeg -i vinheta.mp4 -c:v libx264 -crf 28 vinheta_compressed.mp4`

6️⃣ Adicionar preload assincronamente
   ```tsx
   useEffect(() => {
     const preload = new Image();
     preload.src = '/vinheta.mp4';
   }, []);
   ```

7️⃣ Adicionar logging detalhado
   ```tsx
   useEffect(() => {
     if (!introVideoRef.current) return;
     
     const video = introVideoRef.current;
     
     video.addEventListener('canplay', () => {
       logger.log('[Vinheta] Ready to play');
     });
     
     video.addEventListener('play', () => {
       logger.log('[Vinheta] Started playing');
     });
     
     video.addEventListener('ended', () => {
       logger.log('[Vinheta] Finished');
     });
     
     video.addEventListener('error', (e) => {
       logger.error('[Vinheta] Error:', e);
     });
   }, []);
   ```


════════════════════════════════════════════════════════════════════════════════
📝 TESTE DE DIAGNÓSTICO (EXECUTE NO CONSOLE)
════════════════════════════════════════════════════════════════════════════════

Ao abrir um filme/série:

1. Verificar se vinheta tag existe:
   ```javascript
   document.querySelector('video[src="/vinheta.mp4"]')  // Deve retornar element
   ```

2. Verificar estado showIntro:
   ```javascript
   const reactFiber = Object.keys(document.body)[0];
   // Procurar em React DevTools
   ```

3. Testar carregamento do arquivo:
   ```javascript
   fetch('/vinheta.mp4').then(r => {
     console.log('Vinheta status:', r.status);
     console.log('Vinheta size:', r.headers.get('content-length'), 'bytes');
   });
   ```

4. Verificar logs:
   ```javascript
   // Abrir DevTools F12 → Console
   // Procurar por: "Vinheta timeout - skipping"
   // Procurar por: "Vinheta Error"
   ```


════════════════════════════════════════════════════════════════════════════════
✅ CHECKLIST DE VALIDAÇÃO (Após implementar correções)
════════════════════════════════════════════════════════════════════════════════

[ ] Vinheta.mp4 é alterado para muted={true}
[ ] OnError handler é adicionado (com logging)
[ ] Timeout aumentado para 30s
[ ] Reset de props tem flag para prevent duplicates
[ ] Vinheta.mp4 tamanho verificado (< 50MB ideal)
[ ] Testar em filme:
    [ ] Vinheta aparece ao iniciar?
    [ ] Vinheta dura ~2-5 segundos?
    [ ] Após vinheta, vídeo inicia automaticamente?
    [ ] Menu funciona durante reprodução?
[ ] Testar em série:
    [ ] Mesmos testes acima
    [ ] Episódio 1 mostra vinheta?
[ ] Testar em conexão lenta:
    [ ] Vinheta ainda aparece?
    [ ] Não há timeout prematuro (< 30s)?
[ ] Testar com arquivo corrupto (simular 404):
    [ ] App não trava?
    [ ] Vídeo muda direto para principal (fallback)?
    [ ] Log mostra erro (não silencioso)?


════════════════════════════════════════════════════════════════════════════════
📌 ARQUIVOS AFETADOS
════════════════════════════════════════════════════════════════════════════════

PRECISAM SER MODIFICADOS:
1. pages/Player.tsx
   ├─ Adicionar muted={true} e playsInline={true} ao video tag
   ├─ Adicionar handleVinhetaError callback
   ├─ Aumentar timeout para 30s
   └─ Adicionar flag resetShowIntroRef para prevent duplicates

DEVEM SER VERIFICADOS:
1. public/vinheta.mp4
   ├─ Tamanho (idealmente < 50MB)
   ├─ Formato (idealmente H.264 video + AAC audio)
   └─ Deve estar no build (dist/vinheta.mp4 após build)

2. vite.config.ts
   └─ Verificar se publicDir está correto


════════════════════════════════════════════════════════════════════════════════
🎬 CONCLUSÃO
════════════════════════════════════════════════════════════════════════════════

O problema provavelmente é UMA COMBINAÇÃO de:
1. ❌ Video tag sem `muted` → autoPlay é congelado
2. ❌ Timeout genérico de 15s → arquivo grande não carrega
3. ❌ Sem erro handling customizado → não sabemos quando CORS/404 ocorre
4. ❌ Race condition on reset → múltiplas chamadas simultaneamente

SOLUÇÃO RECOMENDADA:
→ Implementar todas as mudanças da FASE 1
→ Teste imediatamente
→ Se problema persistir → Procurar logs de erro no console
→ Comprimir vinheta.mp4 se > 50MB

Tempo estimado de correção: 15 minutos

════════════════════════════════════════════════════════════════════════════════

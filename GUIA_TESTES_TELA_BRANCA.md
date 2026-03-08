╔════════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║               🧪 GUIA DE TESTES PÓS-CORREÇÃO TELA BRANCA                   ║
║                                                                              ║
║                       Validação em TVBox, Firestick, Smart TV              ║
║                                                                              ║
╚════════════════════════════════════════════════════════════════════════════════╝

════════════════════════════════════════════════════════════════════════════════
📱 TESTES NO NAVEGADOR (Chrome DevTools) - ANTES DE TVBOX
════════════════════════════════════════════════════════════════════════════════

1️⃣ Verificar se HLS.js carregou
   ────────────────────────────
   
   No Console (F12 → Console):
   ```javascript
   console.log(typeof window.Hls)  // Deve retornar "object"
   console.log(window.Hls.version)  // Mostra versão do HLS.js
   ```
   
   ✅ SUCESSO: "object" é exibido
   ❌ FALHA: "undefined" = HLS.js não carregou


2️⃣ Verificar Background Color
   ──────────────────────────
   
   ```javascript
   const html = document.documentElement;
   const computed = window.getComputedStyle(html);
   console.log('HTML bg:', computed.backgroundColor);  // Deve ser rgb(11, 6, 24)
   
   const body = document.body;
   const bodyComputed = window.getComputedStyle(body);
   console.log('Body bg:', bodyComputed.backgroundColor);  // Deve ser rgb(11, 6, 24)
   
   const root = document.getElementById('root');
   const rootComputed = window.getComputedStyle(root);
   console.log('Root bg:', rootComputed.backgroundColor);  // Deve ser rgb(11, 6, 24)
   ```
   
   ✅ SUCESSO: Todos os 3 retornam "rgb(11, 6, 24)" (#0b0618)
   ❌ FALHA: Algum retorna "transparent" ou "rgba(0, 0, 0, 0)"


3️⃣ Verificar Timeout Adaptativo
   ───────────────────────────
   
   ```javascript
   // Simular conexão lenta no DevTools:
   // 1. F12 → Network → Throttling → "Slow 3G"
   
   // Depois, abrir Console:
   console.log(navigator.connection?.effectiveType)  // Mostra "4g", "3g", "2g"
   
   // Se quiser testar TVBox antiga (API < 21):
   window.__DEVICE_CONFIG = { apiLevel: 19 };
   console.log('TVBox API:', window.__DEVICE_CONFIG.apiLevel);
   ```
   
   ✅ SUCESSO: Console mostra "3g" ou "2g" dependendo do throttling
   
   
4️⃣ Verificar Adaptive Player Carregou
   ────────────────────────────────
   
   ```javascript
   console.log(typeof window.AdaptivePlayer)  // Deve ser "function"
   ```
   
   ✅ SUCESSO: "function"
   ❌ FALHA: "undefined"


5️⃣ Verificar CSS Video Wrapper
   ───────────────────────────
   
   ```javascript
   // Procure por elemento .live-tv-wrapper ou [data-page="livetv"]
   const wrapper = document.querySelector('.live-tv-wrapper, [data-page="livetv"]');
   if (wrapper) {
     const style = window.getComputedStyle(wrapper);
     console.log('Wrapper bg:', style.backgroundColor);  // Deve ser rgb(11, 6, 24)
   }
   ```
   
   ✅ SUCESSO: "rgb(11, 6, 24)"
   ❌ FALHA: "transparent"


════════════════════════════════════════════════════════════════════════════════
📺 TESTES EM TVBOX FÍSICA
════════════════════════════════════════════════════════════════════════════════

SETUP:
1. Certifique-se de que APK foi compilado com as mudanças
   → Verifique se dist/ contém os arquivos atualizados
   → HLS.js deve estar em dist/assets/
   
2. Reinstale APK em TVBox
   ```bash
   adb install -r dist/RedXTVBox.apk
   ```

3. Limpe cache se tiver atualizado antes
   ```bash
   adb shell pm clear com.redx.tvbox
   ```


TESTE 1: Abrir Live TV e selecionar canal - Conexão Rápida (4G/WiFi)
───────────────────────────────────────────────────────────────────

Pré-condições:
- TVBox conectada a WiFi rápida (> 5Mbps)
- Aplicativo aberto

Procedimento:
1. Navegar para Live TV
2. Selecionar um canal (ex: Globo)
3. Aguardar carregamento do vídeo

Comportamento Esperado:
✅ Vídeo começa em até 5-10 segundos
✅ Nenhuma tela branca visível
✅ Menu funciona durante reprodução (D-Pad cima/baixo)
✅ Trocar de canal: vídeo muda em < 3s

Resultado:
[ ] PASSOU
[ ] FALHOU → Descrever o que aconteceu


TESTE 2: Reproduzir em Conexão Lenta (3G ou simular)
──────────────────────────────────────────────────

Pré-condições:
- TVBox conectada a WiFi lenta (simular < 2Mbps)
  OU usar hotspot de celular com 3G

Procedimento:
1. Navegar para Live TV
2. Selecionar um canal
3. Aguardar carregamento (pode levar até 40 segundos)

Comportamento Esperado:
✅ Vídeo começa em até 40 segundos (timeout aumentado)
✅ SEM tela branca (background mantém escuro)
✅ Menu permanece responsivo durante load
✅ Se falhar, retry automático acontece (até 5 tentativas)

Resultado:
[ ] PASSOU
[ ] FALHOU → Descrever o que aconteceu


TESTE 3: TVBox Antiga (API < 21) - Timeout Muito Lento
───────────────────────────────────────────────────┬───

Pré-condições:
- TVBox muito antiga (MXQ Pro, genérica, etc) com API < 21
- Conexão lenta (2G ou 3G)

Procedimento:
1. Navegar para Live TV
2. Selecionar um canal
3. Aguardar até 60 segundos se necessário

Comportamento Esperado:
✅ Timeout foi aumentado para 60 segundos (máximo para TVBox)
✅ Vídeo carrega mesmo em TVBox velha
✅ Sem tela branca durante carregamento
✅ Menu nunca fica congelado

Resultado:
[ ] PASSOU
[ ] FALHOU → Descrever o que aconteceu


TESTE 4: Menu durante Reprodução
───────────────────────────────

Pré-condições:
- Vídeo reproduzindo normalmente
- Menu visível (pressione D-Pad cima ou botão Menu)

Procedimento:
1. Reproduzir vídeo de um canal
2. Pressionar botão Menu ou D-Pad cima para abrir sidebar
3. Navegar entre canais usando D-Pad
4. Fechar menu (D-Pad baixo ou Escape)

Comportamento Esperado:
✅ Menu abre/fecha suavemente
✅ Background continua #0b0618 (escuro) em todos momentos
✅ Sem tela branca ao trocar de canal
✅ Video pausa/retoma corretamente

Resultado:
[ ] PASSOU
[ ] FALHOU → Descrever o que aconteceu


TESTE 5: Múltiplas Trocas de Canal Rápidas
──────────────────────────────────────────

Pré-condições:
- Aplicativo aberto em Live TV
- Menu visível

Procedimento:
1. Navegar com D-Pad cima/baixo entre 5-10 canais rapidamente
2. Não aguardar carregamento completo de cada um
3. Voltar em cada canal testado

Comportamento Esperado:
✅ Sem crashes
✅ Sem tela branca entre trocas
✅ Video mais recente é o que carrega (não acumula)
✅ Sem lag perceptível

Resultado:
[ ] PASSOU
[ ] FALHOU → Descrever o que aconteceu


════════════════════════════════════════════════════════════════════════════════
🔧 COLETA DE LOGS (se algo der errado)
════════════════════════════════════════════════════════════════════════════════

AKCESSO REMOTO A LOGS DE TVBOX:
```bash
# 1. Conectar via ADB
adb connect <IP_TVBOX>

# 2. Ver logs em tempo real
adb logcat | grep -E "LiveTV|Video|HLS|AdaptivePlayer|tela"

# 3. OU salvar logs em arquivo
adb logcat > tvbox_logs.txt

# 4. Procurar por erros específicos
adb logcat | grep -i "error\|exception\|white\|blank"
```

CHROME DEVTOOLS REMOTO (para TVBox com browsers compatíveis):
```bash
# 1. Verificar se webview debugging está ativo (capacitor.config.json)
#    webContentsDebuggingEnabled: true ✅

# 2. Abrir Chrome em PC
chrome://inspect/#devices

# 3. Conectar TVBox via USB ou WiFi
# 4. Ver logs do app em tempo real
```

PALAVRAS-CHAVE PARA PROCURAR NOS LOGS:
- "tela branca" / "white screen" / "blank"
- "timeout" / "Timeout"
- "HLS" / "hls" / "stream"
- "Error" / "error" / "ERROR"
- "FATAL" / "Fatal"
- "AdaptivePlayer"
- "LiveTV"
- "Cannot read" / "undefined"


════════════════════════════════════════════════════════════════════════════════
📊 MATRIZ DE TESTES
════════════════════════════════════════════════════════════════════════════════

| Teste | Device | Network | Esperado | Resultado | Notas |
|-------|--------|---------|----------|-----------|-------|
| 1 | Firestick 4K | 4G | OK em 5s | [ ] | |
| 1 | Firestick 2G | 4G | OK em 5s | [ ] | |
| 1 | MXQ Pro | WiFi | OK em 5s | [ ] | |
| 1 | Samsung TV | WiFi | OK em 5s | [ ] | |
| 2 | Firestick 4K | 3G | OK em 40s | [ ] | |
| 2 | MXQ Pro | 3G | OK em 60s | [ ] | TVBox velha |
| 3 | Qualquer | 2G | OK em 60s | [ ] | Timeout máximo |
| 4 | Qualquer | 4G | Menu OK | [ ] | |
| 5 | Qualquer | 4G | Sem crash | [ ] | Spam D-Pad |


════════════════════════════════════════════════════════════════════════════════
✅ CRITÉRIO DE SUCESSO
════════════════════════════════════════════════════════════════════════════════

Mínimo Requerido (DEVE passar):
- ✅ Testes 1 e 4 em Firestick/Samsung TV (conexão rápida)
- ✅ Testes 2 em TVBox genérica (conexão 3G/lenta)
- ✅ Nenhuma "tela branca" em nenhum teste
- ✅ Build sem erros críticos

Desejável (DEVERIA passar):
- ✅ Teste 3 em TVBox muito velha (API < 21)
- ✅ Teste 5 sem crashes ou lag
- ✅ Menu responsivo em todos momentos

════════════════════════════════════════════════════════════════════════════════
📝 RELATÓRIO FINAL
════════════════════════════════════════════════════════════════════════════════

Após rodar os testes, prereencha:

Data de Teste: ____________________
Device Testado: ____________________
Network: ____________________
Build Version: ____________________

Resultado Geral:
[ ] ✅ SUCESSO - Tela branca foi totalmente eliminada
[ ] ⚠️ PARCIAL - Melhorou mas ainda há problemas em alguns cenários
[ ] ❌ FALHA - Problema persiste

Principais Achados:
_____________________________________________________________________________
_____________________________________________________________________________

Próximos Passos:
[ ] Pronto para deploy em produção
[ ] Precisa de ajustes menores
[ ] Precisa de investigação adicional

════════════════════════════════════════════════════════════════════════════════

╔════════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║                  🚀 QUICK START - DEPLOYMENT APK                           ║
║                                                                              ║
║              Build, Sign e Deploy da correção de Tela Branca              ║
║                                                                              ║
╚════════════════════════════════════════════════════════════════════════════════╝

════════════════════════════════════════════════════════════════════════════════
📝 PRÉ-REQUISITOS
════════════════════════════════════════════════════════════════════════════════

✅ Node.js 18+ instalado
✅ npm ou yarn
✅ Java JDK 11+ instalado
✅ Android SDK instalado
✅ Capacitor instalado localmente
✅ Chave de assinatura Android (keystore)


════════════════════════════════════════════════════════════════════════════════
🔨 PASSO 1: BUILD WEB
════════════════════════════════════════════════════════════════════════════════

1. Navegar para diretório do projeto:
   ```bash
   cd c:\Users\Fabricio\Downloads\devin-main\devin-main\src_clean
   ```

2. Limpar build anterior (opcional):
   ```bash
   rm -r dist
   ```

3. Executar build:
   ```bash
   npm run build
   ```

4. Verificar sucesso:
   - Procure por: "✓ built in XX.XXs"
   - Verifique se dist/ foi criado com arquivos
   - dist/assets/hls-*.js deve existir (HLS.js)
   - dist/assets/adaptivePlayer.js deve existir


════════════════════════════════════════════════════════════════════════════════
🤖 PASSO 2: SINCRONIZAR COM CAPACITOR
════════════════════════════════════════════════════════════════════════════════

1. Copiar arquivos web para Android:
   ```bash
   npx cap sync android
   ```

   Isto irá:
   - Copiar dist/ para android/app/src/main/assets/public/
   - Sincronizar plugins
   - Atualizar capacitor config

2. Verificar sincronização:
   ```bash
   ls -la android/app/src/main/assets/public/index.html
   ls -la android/app/src/main/assets/public/assets/
   ```

   ✅ Deve conter:
   - index.html (com HLS.js CDN e deviceDetector carregados)
   - assets/adaptivePlayer.js
   - assets/imageLoader.js
   - assets/deviceDetector.js
   - index.css (com background #0b0618)


════════════════════════════════════════════════════════════════════════════════
🏗️ PASSO 3: BUILD ANDROID
════════════════════════════════════════════════════════════════════════════════

OPÇÃO A: Build via Gradlew (recomendado)
─────────────────────────────────────

1. Navegar para pasta Android:
   ```bash
   cd android
   ```

2. Limpar build anterior:
   ```bash
   ./gradlew clean
   ```

3. Fazer release build:
   ```bash
   ./gradlew assembleRelease
   ```

   Tempo estimado: 3-5 minutos
   Output: android/app/build/outputs/apk/release/app-release-unsigned.apk


OPÇÃO B: Build via Android Studio GUI
──────────────────────────────────

1. Abrir Android Studio
2. File → Open → Selecionar pasta android/
3. Build → Build Bundle(s) / APK(s) → Build APK(s)
4. Aguardar build completar


════════════════════════════════════════════════════════════════════════════════
🔏 PASSO 4: ASSINAR APK (Release)
════════════════════════════════════════════════════════════════════════════════

⚠️ IMPORTANTE: Use a MESMA chave de assinatura que você usa em produção!

1. Verificar se tem chave de assinatura:
   ```bash
   ls -la ~/.android/redx_keystore.jks
   # OU em Windows:
   Get-Item $env:USERPROFILE\.android\redx_keystore.jks
   ```

2. Se NÃO tem, criar uma (UMA VEZ APENAS):
   ```bash
   keytool -genkey -v -keystore ~/.android/redx_keystore.jks \
     -keyalg RSA -keysize 2048 -validity 10000 \
     -alias redx_key
   ```
   
   Será pedido:
   - Senha (ANOTE, será necessário depois!)
   - Nome
   - Organização: RedX
   - Cidade, Estado, País, etc.

3. Assinar APK:
   ```bash
   jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 \
     -keystore ~/.android/redx_keystore.jks \
     android/app/build/outputs/apk/release/app-release-unsigned.apk \
     redx_key
   ```
   
   (Será pedida a senha da keystore)

4. Alinhar (optimize) APK:
   ```bash
   zipalign -v 4 \
     android/app/build/outputs/apk/release/app-release-unsigned.apk \
     android/app/build/outputs/apk/release/app-release.apk
   ```

5. Verificar APK gerado:
   ```bash
   ls -lh android/app/build/outputs/apk/release/app-release.apk
   ```


════════════════════════════════════════════════════════════════════════════════
📱 PASSO 5: DEPLOY EM TVBOX
════════════════════════════════════════════════════════════════════════════════

OPÇÃO A: Deploy via USB + ADB
──────────────────────────────

1. Conectar TVBox via USB:
   ```bash
   adb devices
   ```
   
   ✅ Deve listar o device

2. Instalar APK:
   ```bash
   adb install -r android/app/build/outputs/apk/release/app-release.apk
   ```
   
   Tempo: ~30-60s

3. Aguardar conclusão:
   ```bash
   adb logcat | grep "Success" | grep -i "install"
   ```

4. Lançar app:
   ```bash
   adb shell am start -n com.redx.tvbox/.MainActivity
   ```

5. Ver logs em tempo real:
   ```bash
   adb logcat | grep -E "LiveTV|HLS|AdaptivePlayer|tela"
   ```


OPÇÃO B: Deploy via WiFi + ADB
───────────────────────────────

1. Conectar TVBox e PC na mesma WiFi

2. Obter IP da TVBox:
   ```bash
   adb shell ifconfig | grep inet
   # OU verificar na TVBox: Configurações → Rede → IP
   ```

3. Conectar via WiFi:
   ```bash
   adb connect <IP_TVBOX>:5555
   adb devices
   ```

4. Instalar:
   ```bash
   adb install -r android/app/build/outputs/apk/release/app-release.apk
   ```


OPÇÃO C: Deploy Manual
──────────────────────

1. Copiar APK para pen drive
2. Inserir pen drive em TVBox
3. Abrir gerenciador de arquivos
4. Navegue: Apps → Instaladores
5. Selecione app-release.apk
6. Clique em "Instalar"
7. Aguarde instalação


════════════════════════════════════════════════════════════════════════════════
🧪 PASSO 6: TESTES PÓSINSTALLAÇÃO
════════════════════════════════════════════════════════════════════════════════

TESTES CRÍTICOS (Executar todos):

1. Abrir Live TV:
   - Vídeo deve começar em < 5-10 segundos
   - ✅ SEM TELA BRANCA
   - Menu funciona (D-Pad cima/baixo)

2. Trocar de canal (várias vezes):
   - Transição suave sem tela branca
   - Sem crashes

3. Menu:
   - Abre/fecha com D-Pad
   - Background preto (nunca branco)

4. Conexão lenta (simular 3G):
   - Timeout aumentado (até 40s)
   - Vídeo carrega mesmo em conexão lenta

5. TVBox antiga:
   - Timeout até 60s
   - Sem travamentos


════════════════════════════════════════════════════════════════════════════════
🛠️ TROUBLESHOOTING
════════════════════════════════════════════════════════════════════════════════

❌ ERRO: "app-release-unsigned.apk not found"
→ Verificar se build completou sem erros
→ Executar: ./gradlew clean && ./gradlew assembleRelease


❌ ERRO: "Invalid keystore"
→ Senha incorreta na assinatura
→ Verificar senha: echo $REDX_KEYSTORE_PASSWORD
→ Ou usar: -storepass SUA_SENHA


❌ ERRO: "Device not found" (ADB)
→ Certificar que USB está conectado
→ Habilitar Debug USB em Settings → About → Build


❌ ERRO: "Application conflict" (ao instalar)
→ Remover versão antiga: adb uninstall com.redx.tvbox
→ Depois reinstalar: adb install -r ...


❌ "Tela branca" persiste após update
→ Coleta logs: adb logcat > logs.txt
→ Procure por: ERROR, Exception, HLS, timeout
→ Verifique se index.html tem <script src="HLS.js">
→ Verifique se adaptivePlayer.js foi copiado
→ Limpar cache: adb shell pm clear com.redx.tvbox


❌ Build falha com TypeScript errors
→ Executar: npm run build -- --force
→ Se persistir: rm -rf node_modules && npm install
→ Depois: npm run build


════════════════════════════════════════════════════════════════════════════════
📊 CHECKLIST PRÉ-DEPLOY
════════════════════════════════════════════════════════════════════════════════

[ ] npm run build completou com sucesso
[ ] dist/ contém todos os arquivos
[ ] npx cap sync android completou
[ ] android/app/src/main/assets/public/ tem arquivos atualizados
[ ] ./gradlew assembleRelease completou
[ ] APK foi gerado (~80-150 MB)
[ ] APK foi assinado com keystore correto
[ ] APK foi alinhado (zipalign)
[ ] APK foi testado em TVBox de desenvolvimento
[ ] Nenhuma "tela branca" em testes básicos
[ ] Menu funciona corretamente
[ ] D-Pad responde


════════════════════════════════════════════════════════════════════════════════
✅ DEPLOYMENT COMPLETO!
════════════════════════════════════════════════════════════════════════════════

Seu APK com a correção de tela branca está pronto para:
✅ Beta testing em múltiplos devices
✅ Distribuição interna
✅ Upload para Google Play (se aplicável)

Lembre-se:
- Manter a senha da keystore em local seguro
- Usar a MESMA keystore para atualizações futuras
- Manter backup do arquivo redx_keystore.jks

Como próximo passo:
1. Execute os testes no arquivo GUIA_TESTES_TELA_BRANCA.md
2. Reporte resultados
3. Se tudo OK → Deploy para produção
4. Se problema persiste → Coleta logs e investiga

════════════════════════════════════════════════════════════════════════════════

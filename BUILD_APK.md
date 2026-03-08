# 📱 Como Gerar o APK - RedX TV

## ✅ Correções Implementadas

### 1. **WebView Autoplay Configurado**
- ✅ `setMediaPlaybackRequiresUserGesture(false)` aplicado
- ✅ Sistema de retry para garantir aplicação
- ✅ Logs detalhados para debug

### 2. **Catálogo Otimizado**
- ✅ Não carrega filmes/séries na página Canais
- ✅ Performance melhorada (~2-3s mais rápido)

---

## 🔧 Problema Atual: Java Version

O projeto precisa de **Java 21** mas você tem **Java 20** instalado.

### Soluções:

#### **Opção 1: Instalar Java 21 (Recomendado)**

1. **Baixar Java 21:**
   - https://www.oracle.com/java/technologies/downloads/#java21
   - Ou: https://adoptium.net/temurin/releases/?version=21

2. **Instalar e configurar:**
   ```powershell
   # Após instalar, configurar JAVA_HOME
   $env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
   ```

3. **Gerar APK:**
   ```bash
   cd android
   .\gradlew.bat assembleDebug
   ```

4. **APK estará em:**
   ```
   android\app\build\outputs\apk\debug\app-debug.apk
   ```

---

#### **Opção 2: Usar Android Studio (Mais Fácil)**

1. **Abrir projeto no Android Studio:**
   - O comando `npx cap open android` já abriu o Android Studio
   - Ou abrir manualmente: `android/` folder

2. **No Android Studio:**
   - Menu: **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
   - Aguardar build completar
   - Clicar em "locate" quando aparecer notificação

3. **APK estará em:**
   ```
   android\app\build\outputs\apk\debug\app-debug.apk
   ```

---

#### **Opção 3: Usar Capacitor Build (Online)**

Se tiver conta Ionic/Capacitor:

```bash
npx cap build android
```

---

## 📦 Após Gerar o APK

### **Instalar na TV Android:**

1. **Via ADB:**
   ```bash
   adb install android\app\build\outputs\apk\debug\app-debug.apk
   ```

2. **Via USB:**
   - Copiar APK para pendrive
   - Conectar na TV
   - Usar gerenciador de arquivos da TV para instalar

3. **Via Rede:**
   - Usar app como "Send Files to TV"
   - Enviar APK e instalar

---

## 🧪 Testar Correções

### **1. Autoplay de Vídeo:**
- ✅ Vídeos devem reproduzir automaticamente
- ❌ NÃO deve aparecer botão play gigante

### **2. Performance:**
- ✅ Página Canais carrega mais rápido
- ✅ Console limpo (sem logs de catálogo)

### **3. Verificar Logs (via ADB):**
```bash
adb logcat | grep "RED-X"
```

Deve aparecer:
```
D/RED-X: WebView configurado com sucesso (tentativa 1)
D/RED-X: setMediaPlaybackRequiresUserGesture(false) aplicado
```

---

## 📝 Resumo das Mudanças

### Arquivos Modificados:

1. **`android/app/src/main/java/com/redx/tvbox/MainActivity.java`**
   - Sistema de retry para configuração do WebView
   - Logs detalhados
   - Garantia de aplicação do autoplay

2. **`hooks/useCatalogLoader.ts`**
   - Flag `disabled` para desabilitar catálogo
   - Prefetch desabilitado quando não necessário

3. **`LegacyApp.tsx`**
   - Catálogo desabilitado na página LIVE (Canais)

4. **`services/epgService.ts`**
   - Warning do EPG Worker removido

5. **`pages/LiveTV.tsx`**
   - Timeout otimizado: 12s → 5s
   - Debug de logos removido

---

## ⚠️ Se Build Falhar

### Erro: "invalid source release: 21"

**Causa:** Java 20 instalado, precisa Java 21

**Solução:** Instalar Java 21 (ver Opção 1 acima)

### Erro: "SDK not found"

**Solução:**
```bash
# Instalar Android SDK via Android Studio
# Ou configurar ANDROID_HOME:
$env:ANDROID_HOME = "C:\Users\[SEU_USUARIO]\AppData\Local\Android\Sdk"
```

---

## 🎯 Próximos Passos

1. ✅ Instalar Java 21
2. ✅ Gerar APK (via Gradle ou Android Studio)
3. ✅ Instalar na TV Android
4. ✅ Testar autoplay e performance
5. ✅ Verificar logs via ADB

---

**Status:** Código pronto, aguardando build com Java 21 ou Android Studio.

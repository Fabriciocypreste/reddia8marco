╔════════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║                    🔧 SOLUÇÃO DE ERROS DE BUILD APK                         ║
║                    RED X TV BOX - Correções para Gradle/AGP                 ║
║                          Data: 2026-02-28                                   ║
║                                                                              ║
╚════════════════════════════════════════════════════════════════════════════════╝


════════════════════════════════════════════════════════════════════════════════
🔍 PROBLEMAS IDENTIFICADOS
════════════════════════════════════════════════════════════════════════════════

1. ❌ capacitor-android:compileDbuglayout error
   └─ Causa: Incompatibilidade de versão do Gradle/AGP com compileSdk 35

2. ❌ jimagetransform error
   └─ Causa: Biblioteca de transformação de imagem não sincronizada

3. ❌ Java/Kotlin compilation error
   └─ Causa: Mismatch entre JDK 20 e versão de Java definida (17/21)

4. ❌ Duplicated modules error
   └─ Causa: Configuração de repositórios duplicados


════════════════════════════════════════════════════════════════════════════════
✅ SOLUÇÃO RÁPIDA (Execute em Ordem)
════════════════════════════════════════════════════════════════════════════════

PASSO 1: Limpar Cache e Build
──────────────────────────────
$ cd android
$ ./gradlew clean
$ cd ..
$ rm -rf android/app/build
$ rm -rf android/build


PASSO 2: Sincronizar Gradle
─────────────────────────────
$ cd android
$ ./gradlew --refresh-dependencies


PASSO 3: Build Debug (para testar)
───────────────────────────────────
$ ./gradlew assembleDebug -x lint

(Se funcionar, prosseguir para release)


PASSO 4: Build Release
──────────────────────
$ ./gradlew assembleRelease -x lint


════════════════════════════════════════════════════════════════════════════════
🛠️ CORREÇÕES DE CONFIGURAÇÃO
════════════════════════════════════════════════════════════════════════════════

SE AINDA TIVER ERRO: Aplicar essas mudanças:

─────────────────────────────────────────────────────────────────────────────
CORREÇÃO 1: Reduzir compileSdk para 34 (mais estável)
─────────────────────────────────────────────────────────────────────────────

Arquivo: android/variables.gradle

MUDAR DE:
   compileSdkVersion = 35

PARA:
   compileSdkVersion = 34


─────────────────────────────────────────────────────────────────────────────
CORREÇÃO 2: Adicionar gradle.properties para JVM config
─────────────────────────────────────────────────────────────────────────────

Arquivo: android/gradle.properties

ADICIONAR NO FIM:
   # Configuração JVM para compatibilidade
   org.gradle.jvmargs=-Xmx4096m -XX:MaxPermSize=512m
   
   # Build cache
   org.gradle.caching=true
   
   # Parallel execution
   org.gradle.parallel=true
   
   # Kotlin
   kotlin.incremental=true


─────────────────────────────────────────────────────────────────────────────
CORREÇÃO 3: Atualizar AGP (Android Gradle Plugin) - OPCIONAL
─────────────────────────────────────────────────────────────────────────────

Arquivo: android/build.gradle

MUDAR DE:
   classpath 'com.android.tools.build:gradle:8.1.0'

PARA:
   classpath 'com.android.tools.build:gradle:8.2.1'


─────────────────────────────────────────────────────────────────────────────
CORREÇÃO 4: Remover Duplicatas de Repositórios
─────────────────────────────────────────────────────────────────────────────

Arquivo: android/app/build.gradle

SE HOUVER "flatDir" duplicado, deixar apenas UMA ocorrência:

repositories {
    flatDir {
        dirs '../capacitor-cordova-android-plugins/src/main/libs', 'libs'
    }
}


─────────────────────────────────────────────────────────────────────────────
CORREÇÃO 5: Forçar Versão Kotlin (se tiver erro de Kotlin)
─────────────────────────────────────────────────────────────────────────────

Arquivo: android/app/build.gradle

ADICIONAR NESTA SEÇÃO (dependencies):

    implementation "org.jetbrains.kotlin:kotlin-stdlib:1.9.20"
    implementation "org.jetbrains.kotlin:kotlin-reflect:1.9.20"


════════════════════════════════════════════════════════════════════════════════
⚡ COMANDOS ÚTEIS PARA DEBUGGING
════════════════════════════════════════════════════════════════════════════════

Se precisar de mais informações de erro:

$ ./gradlew assembleDebug --stacktrace

Or para informações completas:

$ ./gradlew assembleDebug -x lint --info > build.log 2>&1


Depois analisar o arquivo build.log:

$ type build.log | grep -i "error"


════════════════════════════════════════════════════════════════════════════════
📋 CHECKLIST DE VERIFICAÇÃO
════════════════════════════════════════════════════════════════════════════════

[ ] Ter Java 17 instalado (mínimo)
    └─ Verificar: java -version

[ ] Gradle 8.0+ instalado
    └─ Verificar: ./gradlew -version (em android/)

[ ] compileSdk = 34 or 35 (compatível)

[ ] targetSdk = 34 or 35

[ ] minSdk = 22 (para compatibilidade com TV Box antiga)

[ ] Android Studio atualizado (versão 2024.1+)

[ ] NDK versão 25.x ou 26.x


════════════════════════════════════════════════════════════════════════════════
🎯 RESUMO DO BUILD PROCESS
════════════════════════════════════════════════════════════════════════════════

1. $ cd android
2. $ ./gradlew clean (limpar)
3. $ ./gradlew --refresh-dependencies (atualizar deps)
4. $ ./gradlew assembleDebug -x lint (build debug)
   └─ SE OK → prosseguir para release
5. $ ./gradlew assembleRelease -x lint (build release)

APK final será gerado em:
   → android/app/build/outputs/apk/debug/app-debug.apk (DEBUG)
   → android/app/build/outputs/apk/release/app-release.apk (RELEASE)


════════════════════════════════════════════════════════════════════════════════
✨ AFTER BUILD SUCCESS
════════════════════════════════════════════════════════════════════════════════

Após sucesso:

1. [ ] Testar APK em Firestick/TV Box
    $ adb install -r android/app/build/outputs/apk/debug/app-debug.apk

2. [ ] Verificar D-Pad navigation funcionando

3. [ ] Verificar streaming sem erros

4. [ ] Se tudo OK, fazer release build:
    $ ./gradlew assembleRelease -x lint

5. [ ] APK pronto em:
    android/app/build/outputs/apk/release/app-release.apk


════════════════════════════════════════════════════════════════════════════════
💡 DICAS SE AINDA TIVER ERRO
════════════════════════════════════════════════════════════════════════════════

✓ Se erro é sobre "find command":
  └─ Usar PowerShell ou Git Bash, não cmd.exe

✓ Se erro é sobre "path com espaços":
  └─ Colocar entre aspas: "C:\Program Files\..."

✓ Se erro é sobre "permission denied":
  └─ Aumentar permissões do gradlew:
     chmod +x android/gradlew

✓ Se erro é sobre "memory":
  └─ Aumentar heap em gradle.properties:
     org.gradle.jvmargs=-Xmx8192m

✓ Se erro persiste:
  └─ Ir para: android/
  └─ Deletar: .gradle/ folder completamente
  └─ Re-sync projeto no Android Studio


════════════════════════════════════════════════════════════════════════════════
📞 SE AINDA NÃO FUNCIONAR
════════════════════════════════════════════════════════════════════════════════

Listar os passos executados e o erro exato:

1. Qual comando foi executado?
2. A saída completa do erro (primeiras 20 linhas)
3. Sistema operacional (Windows/Mac/Linux)
4. Versão de Java: java -version
5. Versão de Gradle: ./gradlew -version

════════════════════════════════════════════════════════════════════════════════

Documento gerado: 2026-02-28
Status: Ready to apply these fixes


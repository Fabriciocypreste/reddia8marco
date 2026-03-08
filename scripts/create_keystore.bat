@echo off
REM Gera keystore para assinatura release do APK
REM Senha: redx2024 (conforme build.gradle)

set KEYSTORE=%~dp0..\android\redx-release.jks
set KEYTOOL=

REM Tenta encontrar keytool
where keytool >nul 2>&1 && set KEYTOOL=keytool
if "%KEYTOOL%"=="" if exist "%JAVA_HOME%\bin\keytool.exe" set KEYTOOL=%JAVA_HOME%\bin\keytool.exe
if "%KEYTOOL%"=="" if exist "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" set KEYTOOL=C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe
if "%KEYTOOL%"=="" if exist "C:\Program Files\Eclipse Adoptium\jdk-17*\bin\keytool.exe" for %%J in ("C:\Program Files\Eclipse Adoptium\jdk-17*\bin\keytool.exe") do set KEYTOOL=%%~fJ

if "%KEYTOOL%"=="" (
  echo ERRO: keytool nao encontrado. Instale JDK ou Android Studio.
  echo Para gerar APK de teste, use: npm run build:apk:debug
  exit /b 1
)

echo Gerando keystore em %KEYSTORE%
"%KEYTOOL%" -genkey -v -keystore "%KEYSTORE%" -keyalg RSA -keysize 2048 -validity 10000 -alias redx-key -storepass redx2024 -keypass redx2024 -dname "CN=REDX TV Box, OU=Dev, O=REDX, L=City, S=State, C=BR"

if %ERRORLEVEL% equ 0 (
  echo.
  echo Keystore criado com sucesso!
  echo Agora pode executar: npm run build:apk
) else (
  echo Erro ao criar keystore.
  exit /b 1
)

# Auditoria — WhoIsWatching antes da correta, Voltar em Canais

**Data:** 03/03/2026

---

## 1. TELA WHOISWATCHING ANTES DA CORRETA (com Kids)

**Problema:** Aparecia uma tela "Quem está assistindo?" (com opção Kids) antes da página correta carregar.

**Causa:** Durante `authLoading`, o auth effect não rodava. O `currentPage` podia ser PROFILES (de estado anterior ou race) e exibir WhoIsWatching antes do auth decidir se o usuário precisa de Login ou de seleção de perfil.

**Correção:** Em `LegacyApp.tsx`, quando `authLoading` é true, exibir apenas `LazyFallback` (tela neutra de carregamento). Só após o auth terminar é que Login, WhoIsWatching ou Home são mostrados.

---

## 2. SETA VOLTAR EM CANAIS SAINDO DO APP

**Problema:** Ao pressionar Voltar em Canais (Live TV), o app fechava em vez de voltar ao menu anterior.

**Causa:** A rota `/canais` usa Suspense. Enquanto o LiveTV carrega, o listener de `redx-native-back` ainda não existe. O botão Back do Capacitor não era tratado e o app minimizava.

**Correção:** O listener de `redx-native-back` foi movido para `LiveTVWithChannelParam` (wrapper da rota). Assim, o handler existe assim que a rota `/canais` é montada, antes do LiveTV carregar. Ao receber Back, faz `navigate('/')` e `preventDefault`, voltando ao menu em vez de sair do app.

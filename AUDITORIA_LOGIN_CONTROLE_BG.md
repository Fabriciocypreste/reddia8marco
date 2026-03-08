# Auditoria: Login não aceitava controle (D-Pad) — Background animado

## Problema
O login não estava aceitando navegação por controle remoto (D-Pad) na TV Box.

## Causa provável
O **AnimatedBackground** usava:
1. **Framer Motion** (`motion.div`) com animações infinitas (18s e 22s)
2. **animate-gradient** (CSS) — gradiente em movimento 20s
3. **Kids**: elementos flutuantes com `kids-float` animation

Em dispositivos com recursos limitados (TV Box), animações contínuas podem:
- Consumir CPU/GPU e atrasar o processamento de eventos de teclado
- Causar re-renders que interferem no foco (focus)
- O `will-change: transform` e animações podem criar camadas de composição que atrasam a resposta ao D-Pad

## Solução aplicada

### 1. AnimatedBackground → estático
- **Removido**: `motion.div` (Framer Motion) — orbs em movimento
- **Removido**: classe `animate-gradient` — gradiente animado
- **Mantido**: mesmas cores (roxo, magenta, #0a0a0f, #0f051d, etc.)
- **Substituído**: orbs em posição fixa (10% 20% e 55% 50%)

### 2. Kids — FloatingElement
- **Desativado**: `enableFloatingMotion` (era `hardwareConcurrency >= 6`)
- Agora sempre `animated={false}` — elementos decorativos estáticos

### 3. Details — bg-cinema
- **Removido**: `animate-gradient` do background
- **Adicionado**: `backgroundSize: '100% 100%'` para exibir gradiente estático

### Arquivos alterados
- `components/AnimatedBackground.tsx`
- `appandroid/components/AnimatedBackground.tsx`
- `pages/Kids.tsx`
- `appandroid/pages/Kids.tsx`
- `pages/Details.tsx`

## Resultado esperado
- Login deve aceitar navegação por D-Pad/controle
- Mesma aparência visual (cores roxas)
- Melhor performance em TV Box

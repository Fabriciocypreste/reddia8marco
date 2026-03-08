# Ponto de Restauração — Gradient Background (03/03/2025)

## O que foi alterado

- Substituição do `AnimatedBackground` animado por versão estática inspirada em [gradients-bg](https://github.com/baunov/gradients-bg)
- Sem animação, blur ou filtros SVG — TV Box safe

## Como restaurar (se der erro)

1. Copie o conteúdo de `AnimatedBackground.tsx` deste backup para:
   ```
   src_clean/components/AnimatedBackground.tsx
   ```

2. (Opcional) Remova os arquivos do GradientBackgroundStatic se quiser limpar:
   - `src_clean/components/GradientBackgroundStatic.tsx`
   - `src_clean/components/GradientBackgroundStatic.css`

3. Execute `npm run build` para validar.

## Arquivos no backup

- `AnimatedBackground.tsx` — versão original com motion.div e blur

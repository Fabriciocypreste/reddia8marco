/**
 * Logger condicional — só em desenvolvimento.
 * Em produção, logs são silenciados para performance e privacidade.
 */
const isDev = import.meta.env.DEV;

export const logger = {
  log: (...args: unknown[]) => { if (isDev) console.log(...args); },
  warn: (...args: unknown[]) => { if (isDev) console.warn(...args); },
  error: (...args: unknown[]) => { if (isDev) console.error(...args); }, // DEV-only para não expor detalhes internos em produção
  info: (...args: unknown[]) => { if (isDev) console.info(...args); },
  debug: (...args: unknown[]) => { if (isDev) console.debug(...args); },
  time: (label: string) => { if (isDev) console.time(label); },
  timeEnd: (label: string) => { if (isDev) console.timeEnd(label); },
};

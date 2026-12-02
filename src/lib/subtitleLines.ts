import type {CaptionPage} from './captions';

/** Linea de subtitulo ya escrita (p. ej. traducida). Tiempos en segundos del video ORIGINAL, como todo el plan. */
export type SubtitleLine = {start: number; end: number; text: string};

export const SUBTITLE_LANGUAGES = ['es', 'en'] as const;
export type SubtitleLanguage = (typeof SUBTITLE_LANGUAGES)[number];

/** Una linea que dura menos que esto tras reubicarla (zona cortada) se descarta. */
const MIN_LINE_SECONDS = 0.12;

/** Parte `words` en trozos de hasta `max`, repartidos parejos y prefiriendo cortar tras . , ; : ? ! */
export const chunkWords = (words: string[], max: number): string[][] => {
  const limit = Math.max(1, Math.floor(max));
  if (words.length <= limit) return words.length ? [words] : [];
  const n = Math.ceil(words.length / limit);
  const out: string[][] = [];
  let i = 0;
  for (let k = 0; k < n; k++) {
    const left = n - k;
    const remaining = words.length - i;
    let take = Math.min(limit, Math.ceil(remaining / left));
    // si hay una pausa (puntuacion) cerca, corta ahi
    for (let j = take; j >= Math.max(1, take - 1); j--) {
      if (/[.,;:?!]$/.test(words[i + j - 1]) && remaining - j >= left - 1) {
        take = j;
        break;
      }
    }
    if (k === n - 1) take = remaining;
    out.push(words.slice(i, i + take));
    i += take;
  }
  return out.filter((c) => c.length);
};

/**
 * Paginas de subtitulo desde lineas escritas a mano. `mapAt` reubica un tiempo original en la linea de tiempo final
 * (tras los cortes). Cada linea se reparte en paginas de hasta `maxWords` palabras segun su numero de letras.
 * Las lineas que colapsan (quedan en una zona cortada) se descartan; las paginas nunca se solapan.
 */
export const buildLinePages = (lines: SubtitleLine[], maxWords: number, mapAt: (t: number) => number): CaptionPage[] => {
  const pages: CaptionPage[] = [];
  const sorted = [...lines].sort((a, b) => a.start - b.start);
  for (const line of sorted) {
    const start = mapAt(line.start);
    const end = mapAt(line.end);
    if (!(end - start >= MIN_LINE_SECONDS)) continue;
    const chunks = chunkWords(line.text.split(/\s+/).filter(Boolean), maxWords);
    if (!chunks.length) continue;
    const weights = chunks.map((c) => c.join(' ').length + 1);
    const total = weights.reduce((a, b) => a + b, 0);
    let t = start;
    chunks.forEach((c, i) => {
      const pStart = t;
      const pEnd = i === chunks.length - 1 ? end : t + ((end - start) * weights[i]) / total;
      const per = (pEnd - pStart) / c.length;
      pages.push({start: pStart, end: pEnd, tokens: c.map((w, k) => ({text: w, start: pStart + k * per, end: pStart + (k + 1) * per}))});
      t = pEnd;
    });
  }
  // sin solapes: una pagina termina como mucho donde empieza la siguiente
  pages.forEach((p, i) => {
    const next = pages[i + 1];
    if (next && p.end > next.start) p.end = Math.max(p.start + 0.01, next.start);
  });
  return pages.filter((p) => p.end > p.start);
};

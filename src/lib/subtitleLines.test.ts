import {describe, expect, test} from 'vitest';
import {buildLinePages, chunkWords} from './subtitleLines';

const id = (t: number) => t;

describe('chunkWords', () => {
  test('cabe en una pagina', () => expect(chunkWords(['a', 'b', 'c'], 5)).toEqual([['a', 'b', 'c']]));
  test('reparte parejo, sin dejar una palabra suelta', () => {
    const c = chunkWords('uno dos tres cuatro cinco seis siete'.split(' '), 5);
    expect(c.map((x) => x.length)).toEqual([4, 3]);
  });
  test('prefiere cortar tras la puntuacion', () => {
    const c = chunkWords(['Hola,', 'esto', 'es', 'una', 'prueba', 'larga'], 4);
    expect(c[0]).toEqual(['Hola,', 'esto', 'es']);
  });
  test('vacio y limite invalido', () => {
    expect(chunkWords([], 4)).toEqual([]);
    expect(chunkWords(['a', 'b'], 0)).toEqual([['a'], ['b']]);
  });
});

describe('buildLinePages', () => {
  test('una linea corta = una pagina con sus tiempos', () => {
    const p = buildLinePages([{start: 1, end: 3, text: 'Hello there my friend'}], 5, id);
    expect(p).toHaveLength(1);
    expect([p[0].start, p[0].end]).toEqual([1, 3]);
    expect(p[0].tokens.map((t) => t.text)).toEqual(['Hello', 'there', 'my', 'friend']);
  });
  test('una linea larga se parte en paginas consecutivas que cubren todo el tramo', () => {
    const p = buildLinePages([{start: 0, end: 4, text: 'one two three four five six seven eight'}], 4, id);
    expect(p).toHaveLength(2);
    expect(p[0].start).toBe(0);
    expect(p[1].end).toBe(4);
    expect(p[0].end).toBeCloseTo(p[1].start);
  });
  test('reubica los tiempos con mapAt y descarta lineas que colapsan', () => {
    const map = (t: number) => (t >= 10 ? t - 5 : t);
    const p = buildLinePages([{start: 11, end: 13, text: 'late'}, {start: 3, end: 3, text: 'gone'}], 4, map);
    expect(p).toHaveLength(1);
    expect([p[0].start, p[0].end]).toEqual([6, 8]);
  });
  test('ordena y evita solapes', () => {
    const p = buildLinePages([{start: 2, end: 5, text: 'b b'}, {start: 0, end: 3, text: 'a a'}], 4, id);
    expect(p[0].tokens[0].text).toBe('a');
    expect(p[0].end).toBeLessThanOrEqual(p[1].start);
  });
  test('texto vacio no genera paginas', () => expect(buildLinePages([{start: 0, end: 2, text: '   '}], 4, id)).toEqual([]));
});

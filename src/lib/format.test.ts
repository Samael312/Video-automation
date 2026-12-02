import {describe, expect, test} from 'vitest';
import {formatOf, layoutFor, sizeOf} from './format';

describe('formatOf', () => {
  test('mas ancho que alto = horizontal; vertical, cuadrado o raro = vertical', () => {
    expect(formatOf(1280, 720)).toBe('landscape');
    expect(formatOf(720, 1280)).toBe('portrait');
    expect(formatOf(720, 720)).toBe('portrait');
    expect(formatOf(0, 0)).toBe('portrait');
  });
  test('sizeOf devuelve el tamano normalizado', () => {
    expect(sizeOf('landscape')).toEqual({width: 1280, height: 720});
    expect(sizeOf('portrait')).toEqual({width: 720, height: 1280});
  });
});

describe('layoutFor', () => {
  test('vertical conserva los valores de siempre', () => {
    const L = layoutFor(720, 1280);
    expect([L.titleY, L.itemY, L.endY, L.chat.y, L.behindTitleY, L.behindItemY]).toEqual([150, 190, 270, 720, 330, 340]);
    expect(L.captions.top).toBeUndefined();
    expect(L.itemHidesCaptions).toBe(true);
  });
  test('horizontal: subtitulos abajo, titulo arriba y todo dentro del frame 1280x720', () => {
    const L = layoutFor(1280, 720);
    expect(L.captions.bottom).toBeGreaterThan(0);
    expect(L.itemHidesCaptions).toBe(false);
    for (const y of [L.titleY, L.itemY, L.endY, L.chat.y, L.behindTitleY, L.behindItemY, L.guide.labelY, L.guide.emojiY]) {
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(L.height);
    }
    for (const x of [...L.guide.labelXs, ...L.guide.emojiXs]) expect(x).toBeLessThan(L.width);
    expect(L.chat.left).toBeGreaterThan(L.width / 2); // el chat va a la derecha, sin tapar a la profe
  });
});

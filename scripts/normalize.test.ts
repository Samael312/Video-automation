import path from 'node:path';
import {describe, expect, test} from 'vitest';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const {isHdr, normalizeFilter, publicMp4} = require('./normalize.js');

describe('publicMp4', () => {
  test('cualquier entrada (mov, MOV, mp4, m4v) -> public/<nombre>.mp4', () => {
    for (const f of ['media/input/clase.mov', 'clase.MOV', 'clase.mp4', 'C:\\x\\clase.m4v']) {
      expect(publicMp4(f, '/r')).toBe(path.join('/r', 'public', 'clase.mp4'));
    }
  });
});

describe('isHdr', () => {
  test('HLG y PQ son HDR; bt709 o sin dato no', () => {
    expect(isHdr({color_transfer: 'arib-std-b67'})).toBe(true);
    expect(isHdr({color_transfer: 'smpte2084'})).toBe(true);
    expect(isHdr({color_transfer: 'bt709'})).toBe(false);
    expect(isHdr({})).toBe(false);
  });
});

describe('normalizeFilter', () => {
  test('siempre 30 fps y 720x1280 (cubre y recorta el centro)', () => {
    const f = normalizeFilter({color_transfer: 'bt709'});
    expect(f).toContain('fps=30');
    expect(f).toContain('scale=720:1280:force_original_aspect_ratio=increase');
    expect(f).toContain('crop=720:1280');
    expect(f).not.toContain('tonemap');
  });
  test('HDR (iPhone) se convierte a SDR bt709 antes de escalar', () => {
    const f = normalizeFilter({color_transfer: 'arib-std-b67'});
    expect(f.indexOf('tonemap')).toBeGreaterThan(-1);
    expect(f.indexOf('tonemap')).toBeLessThan(f.indexOf('scale=720'));
  });
});

describe('formato de salida', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const {targetSize, displaySize, PORTRAIT, LANDSCAPE} = require('./normalize.js');
  test('16:9 horizontal -> 1280x720 (sin recortar a vertical)', () => {
    expect(targetSize({width: 1920, height: 1080})).toBe(LANDSCAPE);
    const f = normalizeFilter({width: 1920, height: 1080, color_transfer: 'bt709'});
    expect(f).toContain('scale=1280:720:force_original_aspect_ratio=increase');
    expect(f).toContain('crop=1280:720');
  });
  test('vertical, cuadrado o sin datos -> 720x1280', () => {
    expect(targetSize({width: 1080, height: 1920})).toBe(PORTRAIT);
    expect(targetSize({width: 1000, height: 1000})).toBe(PORTRAIT);
    expect(targetSize({})).toBe(PORTRAIT);
  });
  test('movil grabado de lado: la rotacion decide el formato', () => {
    // codificado 1920x1080 pero girado 90: se ve vertical
    expect(targetSize({width: 1920, height: 1080, tags: {rotate: '90'}})).toBe(PORTRAIT);
    expect(targetSize({width: 1920, height: 1080, side_data_list: [{rotation: -90}]})).toBe(PORTRAIT);
    // codificado 1080x1920 girado 90: se ve horizontal
    expect(displaySize({width: 1080, height: 1920, tags: {rotate: '270'}})).toEqual({w: 1920, h: 1080});
    expect(targetSize({width: 1080, height: 1920, tags: {rotate: '270'}})).toBe(LANDSCAPE);
  });
});

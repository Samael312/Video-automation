import {describe, expect, test} from 'vitest';
import {PANEL_SHIFT} from './format';
import {assignSides, SHIFT_FRAMES, videoShift} from './sidePanels';

describe('assignSides', () => {
  test('alterna derecha / izquierda en orden de tiempo', () => {
    expect(assignSides([{from: 0, duration: 30}, {from: 60, duration: 30}, {from: 120, duration: 30}])).toEqual(['right', 'left', 'right']);
  });
  test('respeta el orden del arreglo aunque venga desordenado, y los nulos', () => {
    expect(assignSides([{from: 100, duration: 30}, null, {from: 0, duration: 30}])).toEqual(['left', null, 'right']);
  });
  test('un lado pedido manda y el siguiente alterna desde el', () => {
    expect(assignSides([{from: 0, duration: 30, side: 'right'}, {from: 60, duration: 30}, {from: 120, duration: 30, side: 'full'}, {from: 200, duration: 30}])).toEqual(['right', 'left', 'full', 'right']);
  });
});

describe('videoShift', () => {
  const span = {from: 100, duration: 60};
  test('panel a la derecha lleva el video a la izquierda; a la izquierda, a la derecha', () => {
    expect(videoShift(130, [{...span, side: 'right'}])).toBe(-PANEL_SHIFT);
    expect(videoShift(130, [{...span, side: 'left'}])).toBe(PANEL_SHIFT);
  });
  test('sin panel, o con panel full, no se mueve', () => {
    expect(videoShift(50, [{...span, side: 'right'}])).toBe(0);
    expect(videoShift(130, [{...span, side: 'full'}])).toBe(0);
    expect(videoShift(130, [{...span, side: null}])).toBe(0);
  });
  test('entra y sale suave: a medio camino esta entre 0 y el maximo', () => {
    const mid = videoShift(100 + SHIFT_FRAMES / 2, [{...span, side: 'right'}]);
    expect(mid).toBeLessThan(0);
    expect(mid).toBeGreaterThan(-PANEL_SHIFT);
    expect(videoShift(160 - SHIFT_FRAMES / 2, [{...span, side: 'right'}])).toBeLessThan(0);
    expect(videoShift(160, [{...span, side: 'right'}])).toBe(0);
  });
});

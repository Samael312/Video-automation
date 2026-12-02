import {describe, expect, test} from 'vitest';
import {defaultPlan, type EditPlan} from './plan';
import {diffPlans, formatDiff} from './planDiff';
import {changedFrames} from './preview';

const base = (): EditPlan => ({
  ...defaultPlan('v.mp4'),
  title: {line1: 'Hola', line2: 'mundo', start: 0, end: 2},
  overlays: [{kind: 'label', text: 'uno', start: 3, end: 4, x: 250, y: 250, dir: 'right'}, {kind: 'item', n: 1, text: 'actually', start: 5, end: 6}],
  scenes: [{type: 'translate', start: 7, end: 9, data: {word: 'actually', translation: 'en realidad'}}],
  sfx: [{at: 3, name: 'pop'}],
});
const withPlan = (f: (p: EditPlan) => void): EditPlan => {
  const p = base();
  f(p);
  return p;
};

describe('diffPlans', () => {
  test('planes iguales = sin cambios', () => {
    const d = diffPlans(base(), base());
    expect(d.changes).toEqual([]);
    expect(d.global).toBe(false);
    expect(formatDiff(d)).toBe('Sin cambios en el plan.');
  });
  test('cambiar un label es una modificacion local con su tramo', () => {
    const d = diffPlans(base(), withPlan((p) => ((p.overlays[0] as {text: string}).text = 'dos')));
    expect(d.changes).toHaveLength(1);
    expect(d.changes[0].text).toContain('modificado');
    expect(d.changes[0].text).toContain('«dos»');
    expect(d.changes[0].span).toEqual({start: 3, end: 4});
    expect(d.global).toBe(false);
  });
  test('quitar y añadir', () => {
    const d = diffPlans(base(), withPlan((p) => {
      p.overlays = p.overlays.slice(0, 1);
      p.scenes.push({type: 'quiz', start: 10, end: 12, data: {question: 'q', options: ['a', 'b'], answer: 0}});
    }));
    expect(d.changes.map((c) => c.text).join('\n')).toMatch(/overlay quitado: ítem 1/);
    expect(d.changes.map((c) => c.text).join('\n')).toMatch(/escena añadido: escena quiz/);
  });
  test('cambios de estilo, zoom, musica o subtitulos afectan a todo el video', () => {
    expect(diffPlans(base(), withPlan((p) => (p.music = {file: 'x.mp3'}))).global).toBe(true);
    expect(diffPlans(base(), withPlan((p) => (p.zoom.peak = 1.2))).global).toBe(true);
    expect(diffPlans(base(), withPlan((p) => (p.captions.maxWords = 3))).global).toBe(true);
  });
  test('titulo y gancho: local', () => {
    const d = diffPlans(base(), withPlan((p) => ((p.title as {line1: string}).line1 = 'Nuevo')));
    expect(d.changes[0].text).toContain('«Hola / mundo» → «Nuevo / mundo»');
    expect(d.global).toBe(false);
  });
  test('lineas de subtitulo traducidas: solo cambia la linea tocada', () => {
    const a = withPlan((p) => (p.captions.lines = [{start: 1, end: 2, text: 'one'}, {start: 3, end: 4, text: 'two'}]));
    const b = withPlan((p) => (p.captions.lines = [{start: 1, end: 2, text: 'one'}, {start: 3, end: 4, text: 'three'}]));
    const d = diffPlans(a, b);
    expect(d.changes).toHaveLength(1);
    expect(d.changes[0].span).toEqual({start: 3, end: 4});
    expect(d.global).toBe(false);
  });
});

describe('changedFrames (preview solo de lo cambiado)', () => {
  const keeps = [{start: 0, end: 20}];
  test('un frame por cambio, ordenados', () => {
    const d = diffPlans(base(), withPlan((p) => {
      (p.overlays[1] as {text: string}).text = 'otro';
      (p.overlays[0] as {text: string}).text = 'dos';
    }));
    const f = changedFrames(d, keeps, 30, 600)!;
    expect(f).toHaveLength(2);
    expect(f[0].frame).toBeLessThan(f[1].frame);
    expect(f[0].label).toContain('cambio:');
  });
  test('global o sin cambios -> null (preview completo)', () => {
    expect(changedFrames(diffPlans(base(), withPlan((p) => (p.music = {file: 'x'}))), keeps, 30, 600)).toBeNull();
    expect(changedFrames(diffPlans(base(), base()), keeps, 30, 600)).toBeNull();
  });
});

import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import type {Keep} from './cuts';
import type {Scene} from './plan';
import {sceneEnvelope, sceneFrames, transitionStyle} from './scenes';
import type {Theme} from '../styles/themes';
import {TEMPLATES} from '../templates';
import {GENERATED} from '../scenes/generated';
import {Stage} from './Stage';
import {SidePanel} from './SidePanel';
import {useFrame} from './frame';
import type {PanelSide} from './sidePanels';

const IN_FRAMES = 8;
const OUT_FRAMES = 8;

const SceneFrame: React.FC<{scene: Scene; duration: number; theme: Theme}> = ({scene, duration, theme}) => {
  const f = useCurrentFrame();
  const {width} = useFrame();
  const env = sceneEnvelope(f, duration, IN_FRAMES, OUT_FRAMES);
  const Template = scene.type === 'generated' ? undefined : TEMPLATES[scene.type];
  const Generated = scene.type === 'generated' ? GENERATED[String(scene.data.component)] : undefined;
  const props = (scene.data.props ?? {}) as Record<string, unknown>;
  return (
    <AbsoluteFill style={{backgroundColor: theme.sceneBg, ...transitionStyle(scene.transition, env, width)}}>
      {/* En horizontal, las plantillas (franja central) y las escenas generadas (lienzo entero) se montan centradas: ver Stage */}
      {Template ? <Stage><Template data={scene.data} theme={theme} durationInFrames={duration} /></Stage> : null}
      {Generated ? <Stage mode="fit"><Generated props={props} theme={theme} durationInFrames={duration} /></Stage> : null}
    </AbsoluteFill>
  );
};

/** Escenas a pantalla completa sobre el video (que sigue montado debajo: la voz no se interrumpe). */
/** `sides`: lado del panel de cada escena en horizontal (mismo orden que `scenes`); en vertical se ignora. */
export const SceneLayer: React.FC<{scenes: Scene[]; keeps: Keep[]; theme: Theme; fps: number; sides?: (PanelSide | null)[]}> = ({scenes, keeps, theme, fps, sides = []}) => (
  <>
    {scenes.map((s, i) => {
      const fr = sceneFrames(s.start, s.end, keeps, fps);
      if (!fr) return null;
      return (
        <Sequence key={i} from={fr.from} durationInFrames={fr.duration}>
          <SidePanel side={sides[i]}>
            <SceneFrame scene={s} duration={fr.duration} theme={theme} />
          </SidePanel>
          <Audio src={staticFile('sfx/swoosh.wav')} volume={theme.sfxVolume} />
        </Sequence>
      );
    })}
  </>
);

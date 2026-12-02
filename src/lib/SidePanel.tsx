import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {LATERAL} from './format';
import {FrameProvider} from './frame';
import type {PanelSide} from './sidePanels';

/**
 * Caja a un lado del frame (solo en horizontal): su contenido se dibuja como si el frame midiera `width` x alto,
 * recortado a la caja. En vertical, o con `side` = full / sin lado, no hace nada (pantalla completa).
 * `zone` (overlays sin fondo) usa un ancho mas angosto que el panel de una escena.
 */
export const SidePanel: React.FC<{side: PanelSide | null | undefined; zone?: boolean; children: React.ReactNode}> = ({side, zone = false, children}) => {
  const {width, height} = useVideoConfig();
  if (width <= height || !side || side === 'full') return <>{children}</>;
  const w = zone ? LATERAL.zoneWidth : LATERAL.panelWidth;
  return (
    <AbsoluteFill style={{overflow: 'hidden', pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top: 0, height, width: w, [side]: 0, overflow: 'hidden', boxShadow: zone ? undefined : `${side === 'right' ? '-' : ''}14px 0 40px rgba(0,0,0,.35)`}}>
        <FrameProvider width={w} height={height}>
          <AbsoluteFill>{children}</AbsoluteFill>
        </FrameProvider>
      </div>
    </AbsoluteFill>
  );
};

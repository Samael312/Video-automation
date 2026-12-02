import React, {createContext, useContext} from 'react';
import {useVideoConfig} from 'remotion';

type Size = {width: number; height: number};
const FrameContext = createContext<Size | null>(null);

/** Tamano del "frame" donde se dibuja el contenido: el de la composicion, o el del panel lateral que lo contiene. */
export const useFrame = (): Size => {
  const {width, height} = useVideoConfig();
  return useContext(FrameContext) ?? {width, height};
};

export const FrameProvider: React.FC<{width: number; height: number; children: React.ReactNode}> = ({width, height, children}) => (
  <FrameContext.Provider value={{width, height}}>{children}</FrameContext.Provider>
);

import {useVideoConfig} from 'remotion';
import {layoutFor, type FormatLayout} from './format';

/** Layout del formato de la composicion actual (vertical u horizontal). */
export const useLayout = (): FormatLayout => {
  const {width, height} = useVideoConfig();
  return layoutFor(width, height);
};

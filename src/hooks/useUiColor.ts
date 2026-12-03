import { useSettingsStore } from '../store/useSettingsStore';
import { colorOnWhite } from '../utils/contrast';

/** Keep colour-coded DOM readouts consistent with plots without washing out text on white. */
export function useUiColor() {
  const light = useSettingsStore(s => s.appearance === 'white');
  return (color: string) => light ? colorOnWhite(color) : color;
}

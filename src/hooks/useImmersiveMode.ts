import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export type ImmersiveMode = 'none' | 'native' | 'fallback';

export interface ImmersiveModeApi {
  /** True while the immersive layout is active (native fullscreen or CSS fallback). */
  active: boolean;
  /** Whether the browser exposes a usable Fullscreen API at all. */
  supported: boolean;
  enter(): Promise<void>;
  exit(): Promise<void>;
  toggle(): Promise<void>;
}

/**
 * Element fullscreen with an immersive-layout fallback.
 *
 * - Tries the Fullscreen API on the provided element when the browser allows it.
 * - If the API is missing or the request is rejected (permissions, headless, iframe
 *   policies) it falls back to a fixed-position immersive layout instead, so the
 *   control always does something useful.
 * - Mirrors `fullscreenchange`, handles the Escape key in fallback mode and cleans
 *   up any fullscreen element owned by this hook when the caller unmounts.
 */
export function useImmersiveMode(ref: RefObject<HTMLElement | null>): ImmersiveModeApi {
  const [active, setActive] = useState(false);
  const modeRef = useRef<ImmersiveMode>('none');

  const supported =
    typeof document !== 'undefined' && 'fullscreenEnabled' in document && Boolean(document.fullscreenEnabled);

  const exit = useCallback(async () => {
    const owned = modeRef.current;
    modeRef.current = 'none';
    if (owned === 'native' && typeof document !== 'undefined' && document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        /* the browser may already be leaving fullscreen */
      }
    }
    setActive(false);
  }, []);

  const enter = useCallback(async () => {
    const el = ref.current;
    setActive(true);
    if (el && supported && typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen({ navigationUI: 'hide' });
        modeRef.current = 'native';
        return;
      } catch {
        /* rejected — fall through to the immersive layout fallback */
      }
    }
    modeRef.current = 'fallback';
  }, [ref, supported]);

  const toggle = useCallback(async () => {
    if (modeRef.current === 'none' && !active) await enter();
    else await exit();
  }, [active, enter, exit]);

  // Browser fullscreen changes (Escape, OS gestures, other API consumers).
  useEffect(() => {
    const onChange = () => {
      const el = ref.current;
      if (typeof document !== 'undefined' && document.fullscreenElement === el) {
        modeRef.current = 'native';
        setActive(true);
      } else if (modeRef.current === 'native') {
        modeRef.current = 'none';
        setActive(false);
      }
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange as EventListener);
    };
  }, [ref]);

  // Escape handling for the fallback layout (native fullscreen handles its own Escape).
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && modeRef.current !== 'native') void exit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, exit]);

  // Resource cleanup: never leave the document in fullscreen after unmount.
  useEffect(
    () => () => {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      }
      modeRef.current = 'none';
    },
    [],
  );

  return { active, supported, enter, exit, toggle };
}

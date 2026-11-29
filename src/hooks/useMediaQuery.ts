import { useEffect, useState } from 'react';

export function useMediaQuery(query: string): boolean {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mql = window.matchMedia(query);
    const h = () => setMatches(mql.matches);
    h();
    mql.addEventListener?.('change', h);
    return () => mql.removeEventListener?.('change', h);
  }, [query]);
  return matches;
}

import { memo, useMemo } from 'react';
import katex from 'katex';

/** KaTeX renderer. Never throws: malformed TeX is shown in red source form. */
export const Tex = memo(function Tex({ tex, block = false, className, label }: { tex: string; block?: boolean; className?: string; label?: string }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: 'ignore', output: 'htmlAndMathml', trust: false });
    } catch {
      return `<code>${tex.replace(/</g, '&lt;')}</code>`;
    }
  }, [tex, block]);
  return <span className={`tex ${block ? 'tex--block' : ''} ${className ?? ''}`} aria-label={label} dangerouslySetInnerHTML={{ __html: html }} />;
});

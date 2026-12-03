/** Preserve a plotted colour's hue while giving it at least 6:1 on white (leaving margin for pale panel surfaces). */
export function colorOnWhite(color: string): string {
  const match = /^#([\da-f]{6})$/i.exec(color);
  if (!match) return color;
  const rgb = [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16));
  const luminance = () => rgb.reduce((sum, c, i) => {
    const s = c / 255;
    return sum + (s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i];
  }, 0);
  while (1.05 / (luminance() + .05) < 6) for (let i = 0; i < 3; i++) rgb[i] = Math.floor(rgb[i] * .92);
  return `#${rgb.map(c => c.toString(16).padStart(2, '0')).join('')}`;
}

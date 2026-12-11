import { colors } from './theme';

// WCAG 2.x contrast ratio between two #rrggbb colours.
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Every text-on-surface pair the app draws must reach AA (4.5:1 for normal text).
const surfaces = ['background', 'card', 'elevated', 'accentSoft'] as const;
const texts = ['text', 'muted', 'accent', 'danger', 'success', 'streak'] as const;

describe('theme contrast', () => {
  it.each(surfaces.flatMap((s) => texts.map((t) => [t, s] as const)))('%s on %s reaches AA', (t, s) => {
    // `muted` is only drawn on the page and card surfaces, not on the faint accent wash.
    if (t === 'muted' && s === 'accentSoft') return;
    expect(contrast(colors[t], colors[s])).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps button text readable on the accent, pressed accent and disabled fills', () => {
    expect(contrast(colors.onAccent, colors.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.onAccent, colors.accentPressed)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.muted, colors.disabled)).toBeGreaterThanOrEqual(4.5);
  });
});

/**
 * Design tokens for the Ledgerly UI.
 *
 * Two complete palettes (light / dark) expose the same keys so every component
 * can read `theme.colors.x` without branching on the color scheme.
 */

export const radius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const typography = {
  display: { fontSize: 34, fontWeight: '800' as const, letterSpacing: -1 },
  title: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.6 },
  heading: { fontSize: 18, fontWeight: '700' as const, letterSpacing: -0.3 },
  body: { fontSize: 15, fontWeight: '500' as const },
  label: { fontSize: 13, fontWeight: '600' as const },
  caption: { fontSize: 12, fontWeight: '500' as const },
} as const;

const brand = {
  violet: '#6C5CE7',
  violetSoft: '#8F84FF',
  mint: '#00C48C',
  coral: '#FF5C7A',
  amber: '#FFAF38',
  sky: '#38BDF8',
};

/**
 * Categorical chart palette — assigned in this fixed order, never cycled or
 * re-sorted by value, so a category keeps its color as the data changes.
 *
 * Both orders were verified with the dataviz palette validator (lightness band,
 * chroma floor, deuteranopia/tritanopia separation, normal-vision floor and
 * contrast against each mode's chart surface). Re-run the validator before
 * editing any of these hexes.
 */
export const chartPaletteLight = [
  '#6C5CE7',
  '#D97706',
  '#10B981',
  '#2563EB',
  '#BE123C',
  '#65A30D',
  '#0284C7',
  '#EA580C',
  '#C026D3',
  '#0D9488',
] as const;

export const chartPaletteDark = [
  '#6C5CE7',
  '#D97706',
  '#0FA070',
  '#2563EB',
  '#D42E4E',
  '#65A30D',
  '#0284C7',
  '#EA580C',
  '#C026D3',
  '#12A594',
] as const;

/** Palette offered when creating a category or wallet (same validated order). */
export const swatches = chartPaletteLight;

export const lightColors = {
  brand: brand.violet,
  brandSoft: brand.violetSoft,
  brandMuted: 'rgba(108, 92, 231, 0.12)',
  onBrand: '#FFFFFF',

  background: '#F5F6FB',
  surface: '#FFFFFF',
  surfaceAlt: '#FAFAFE',
  surfaceSunken: '#EEF0F8',
  border: 'rgba(17, 20, 45, 0.08)',
  borderStrong: 'rgba(17, 20, 45, 0.16)',

  text: '#11142D',
  textMuted: '#6B7091',
  textFaint: '#9AA0BC',

  income: brand.mint,
  incomeMuted: 'rgba(0, 196, 140, 0.14)',
  expense: brand.coral,
  expenseMuted: 'rgba(255, 92, 122, 0.14)',
  warning: brand.amber,
  warningMuted: 'rgba(255, 175, 56, 0.16)',
  info: brand.sky,
  infoMuted: 'rgba(56, 189, 248, 0.16)',

  heroGradient: ['#6C5CE7', '#8F84FF', '#4E9BFF'] as readonly string[],
  shadow: '#11142D',
  overlay: 'rgba(17, 20, 45, 0.45)',
  skeleton: 'rgba(17, 20, 45, 0.06)',

  /** Recessive chart furniture: gridlines and axis ticks. */
  grid: 'rgba(17, 20, 45, 0.08)',
  chartPalette: chartPaletteLight as readonly string[],
};

export const darkColors: typeof lightColors = {
  brand: '#8F84FF',
  brandSoft: '#A79EFF',
  brandMuted: 'rgba(143, 132, 255, 0.18)',
  onBrand: '#0B0F1A',

  background: '#0B0F1A',
  surface: '#141A2A',
  surfaceAlt: '#182033',
  surfaceSunken: '#0F1524',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',

  text: '#F3F5FF',
  textMuted: '#98A0BF',
  textFaint: '#6B7491',

  income: '#2BE0A8',
  incomeMuted: 'rgba(43, 224, 168, 0.16)',
  expense: '#FF7B93',
  expenseMuted: 'rgba(255, 123, 147, 0.16)',
  warning: '#FFC061',
  warningMuted: 'rgba(255, 192, 97, 0.16)',
  info: '#6BCCFA',
  infoMuted: 'rgba(107, 204, 250, 0.16)',

  heroGradient: ['#4A3FCB', '#6C5CE7', '#2E6BE6'] as readonly string[],
  shadow: '#000000',
  overlay: 'rgba(3, 6, 15, 0.6)',
  skeleton: 'rgba(255, 255, 255, 0.06)',

  grid: 'rgba(255, 255, 255, 0.09)',
  chartPalette: chartPaletteDark as readonly string[],
};

export type AppColors = typeof lightColors;

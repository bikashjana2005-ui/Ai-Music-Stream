export interface AccentPreset {
  id: string;
  name: string;
  primary: string;
  primaryHover: string;
  secondary: string;
  description: string;
  // Material You Light & Dark tonal pairings
  lightPrimary: string;
  lightContainer: string;
  lightOnContainer: string;
  darkPrimary: string;
  darkContainer: string;
  darkOnContainer: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'rose',
    name: 'Crimson Berry',
    primary: '#d81b4a',
    primaryHover: '#be123c',
    secondary: '#f43f5e',
    description: 'Expressive crimson & rose tonal palette',
    lightPrimary: '#c81e4a',
    lightContainer: '#ffd9e1',
    lightOnContainer: '#3f0016',
    darkPrimary: '#ffb2c1',
    darkContainer: '#7c0f30',
    darkOnContainer: '#ffd9e1'
  },
  {
    id: 'amber',
    name: 'Tangerine Sun',
    primary: '#d97706',
    primaryHover: '#b45309',
    secondary: '#f97316',
    description: 'Warm amber & marigold expressive tones',
    lightPrimary: '#b45309',
    lightContainer: '#ffdfbe',
    lightOnContainer: '#341600',
    darkPrimary: '#ffb870',
    darkContainer: '#693400',
    darkOnContainer: '#ffdfbe'
  },
  {
    id: 'indigo',
    name: 'Periwinkle Iris',
    primary: '#4f46e5',
    primaryHover: '#4338ca',
    secondary: '#7c3aed',
    description: 'Deep periwinkle & vibrant iris tones',
    lightPrimary: '#4b44c9',
    lightContainer: '#e2e0ff',
    lightOnContainer: '#100462',
    darkPrimary: '#c1c1ff',
    darkContainer: '#322b9d',
    darkOnContainer: '#e2e0ff'
  },
  {
    id: 'emerald',
    name: 'Botanical Sage',
    primary: '#059669',
    primaryHover: '#047857',
    secondary: '#0d9488',
    description: 'Fresh botanical jade & mint container tones',
    lightPrimary: '#006c4c',
    lightContainer: '#b6f3d8',
    lightOnContainer: '#002115',
    darkPrimary: '#78dab4',
    darkContainer: '#005138',
    darkOnContainer: '#b6f3d8'
  },
  {
    id: 'cyan',
    name: 'Coastal Azure',
    primary: '#0284c7',
    primaryHover: '#0369a1',
    secondary: '#2563eb',
    description: 'Crisp coastal blue & sky tonal system',
    lightPrimary: '#006494',
    lightContainer: '#cde6ff',
    lightOnContainer: '#001e31',
    darkPrimary: '#94ccff',
    darkContainer: '#004b71',
    darkOnContainer: '#cde6ff'
  },
  {
    id: 'amethyst',
    name: 'Orchid Plum',
    primary: '#7c3aed',
    primaryHover: '#6d28d9',
    secondary: '#c026d3',
    description: 'Expressive orchid violet & lavender tones',
    lightPrimary: '#6f3bc7',
    lightContainer: '#ecddff',
    lightOnContainer: '#24005a',
    darkPrimary: '#d5baff',
    darkContainer: '#5621ad',
    darkOnContainer: '#ecddff'
  }
];

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleanHex = hex.replace('#', '').trim();
  if (cleanHex.length === 3) {
    const r = parseInt(cleanHex[0] + cleanHex[0], 16);
    const g = parseInt(cleanHex[1] + cleanHex[1], 16);
    const b = parseInt(cleanHex[2] + cleanHex[2], 16);
    return { r, g, b };
  } else if (cleanHex.length === 6) {
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);
    return { r, g, b };
  }
  return null;
}

function mixHex(hex1: string, hex2: string, weight: number): string {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  if (!c1 || !c2) return hex1;
  const w = Math.max(0, Math.min(1, weight));
  const r = Math.round(c1.r * (1 - w) + c2.r * w);
  const g = Math.round(c1.g * (1 - w) + c2.g * w);
  const b = Math.round(c1.b * (1 - w) + c2.b * w);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function applyAccentTheme(themeId: string, customHex?: string): void {
  if (typeof window === 'undefined') return;

  let primary = '#d81b4a';
  let primaryHover = '#be123c';
  let secondary = '#f43f5e';
  let lightPrimary = '#c81e4a';
  let lightContainer = '#ffd9e1';
  let lightOnContainer = '#3f0016';
  let darkPrimary = '#ffb2c1';
  let darkContainer = '#7c0f30';
  let darkOnContainer = '#ffd9e1';

  if (themeId === 'custom' && customHex && /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(customHex)) {
    primary = customHex;
    primaryHover = mixHex(customHex, '#000000', 0.18);
    secondary = mixHex(customHex, '#ffffff', 0.22);
    lightPrimary = mixHex(customHex, '#000000', 0.08);
    lightContainer = mixHex(customHex, '#ffffff', 0.84);
    lightOnContainer = mixHex(customHex, '#000000', 0.72);
    darkPrimary = mixHex(customHex, '#ffffff', 0.52);
    darkContainer = mixHex(customHex, '#000000', 0.56);
    darkOnContainer = mixHex(customHex, '#ffffff', 0.86);
  } else {
    const preset = ACCENT_PRESETS.find((p) => p.id === themeId) || ACCENT_PRESETS[0];
    primary = preset.primary;
    primaryHover = preset.primaryHover;
    secondary = preset.secondary;
    lightPrimary = preset.lightPrimary;
    lightContainer = preset.lightContainer;
    lightOnContainer = preset.lightOnContainer;
    darkPrimary = preset.darkPrimary;
    darkContainer = preset.darkContainer;
    darkOnContainer = preset.darkOnContainer;
  }

  const primaryRgb = hexToRgb(primary) || { r: 216, g: 27, b: 74 };
  const secondaryRgb = hexToRgb(secondary) || { r: 244, g: 63, b: 94 };

  const root = document.documentElement;

  root.style.setProperty('--accent-primary', primary);
  root.style.setProperty('--accent-primary-hover', primaryHover);
  root.style.setProperty('--accent-secondary', secondary);
  root.style.setProperty('--accent-glow', `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.30)`);
  root.style.setProperty('--accent-bg-alpha', `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.12)`);
  root.style.setProperty('--accent-bg-alpha-hover', `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.20)`);
  root.style.setProperty('--accent-border', `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.28)`);
  root.style.setProperty('--accent-orb-1', `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.16)`);
  root.style.setProperty('--accent-orb-2', `rgba(${secondaryRgb.r}, ${secondaryRgb.g}, ${secondaryRgb.b}, 0.12)`);

  // Material Design 3 Expressive dynamic tonal variables (light + dark pairs)
  root.style.setProperty('--m3-primary-rgb', `${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}`);
  root.style.setProperty('--m3-primary-light', lightPrimary);
  root.style.setProperty('--m3-primary-container-light', lightContainer);
  root.style.setProperty('--m3-on-primary-container-light', lightOnContainer);
  root.style.setProperty('--m3-primary-dark', darkPrimary);
  root.style.setProperty('--m3-primary-container-dark', darkContainer);
  root.style.setProperty('--m3-on-primary-container-dark', darkOnContainer);
}

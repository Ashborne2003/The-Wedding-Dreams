export type DecorPresetId =
  | 'arched-stage'
  | 'chandelier-darbar'
  | 'royal-mandap'
  | 'selfie-point';

export type LightingMode = 'day' | 'sunset' | 'night';

export type CameraAnglePreset = 'front' | 'left-45' | 'right-45' | 'wide-hall';

export type FlowerThemeId =
  | 'marigold-genda'
  | 'red-roses'
  | 'white-mogra'
  | 'pastel-peonies'
  | 'royal-mix';

export type AccentColorId =
  | 'ivory'
  | 'deep-maroon'
  | 'champagne-gold'
  | 'emerald'
  | 'charcoal';

export interface DecorStudioElementsState {
  chandeliers: {
    enabled: boolean;
    scale: number; // 0.75 to 1.35
  };
  floralUrns: {
    enabled: boolean;
    scale: number; // 0.75 to 1.35
  };
  floorCandles: {
    enabled: boolean;
  };
  fairyLights: {
    enabled: boolean;
  };
  walkwayCarpet: {
    enabled: boolean;
  };
}

export interface DecorStudioState {
  preset: DecorPresetId;
  drapeColor: string;
  flowerTheme: FlowerThemeId;
  accentColor: AccentColorId;
  lightingMode: LightingMode;
  elements: DecorStudioElementsState;
}

export interface DecorPresetMeta {
  id: DecorPresetId;
  name: string;
  subtitle: string;
  tag: string;
  defaultDrapeColor: string;
  defaultFlowerTheme: FlowerThemeId;
  defaultAccentColor: AccentColorId;
  defaultLightingMode: LightingMode;
}

export const DECOR_PRESETS: DecorPresetMeta[] = [
  {
    id: 'arched-stage',
    name: 'Arched Panels Stage',
    subtitle: 'Layered Mughal arches, gold trim riser & side floral frames',
    tag: 'Reception / Sangeet',
    defaultDrapeColor: '#F6EFE2',
    defaultFlowerTheme: 'pastel-peonies',
    defaultAccentColor: 'deep-maroon',
    defaultLightingMode: 'night',
  },
  {
    id: 'chandelier-darbar',
    name: 'Chandelier Darbar',
    subtitle: 'Grand draped canopy, fluted pillars & tiered crystal chandeliers',
    tag: 'Royal Darbar',
    defaultDrapeColor: '#7A1620',
    defaultFlowerTheme: 'red-roses',
    defaultAccentColor: 'champagne-gold',
    defaultLightingMode: 'night',
  },
  {
    id: 'royal-mandap',
    name: 'Royal 4-Pillar Mandap',
    subtitle: 'Domed chhatri canopy, floral pillar wraps & central havan kund',
    tag: 'Vedic Pheras',
    defaultDrapeColor: '#F4B89A',
    defaultFlowerTheme: 'marigold-genda',
    defaultAccentColor: 'ivory',
    defaultLightingMode: 'sunset',
  },
  {
    id: 'selfie-point',
    name: 'Floral Arch Selfie Point',
    subtitle: 'Circular floral frame, vintage couple swing & glowing backdrop plaque',
    tag: 'Photo Pavilion',
    defaultDrapeColor: '#E8A7B4',
    defaultFlowerTheme: 'white-mogra',
    defaultAccentColor: 'emerald',
    defaultLightingMode: 'sunset',
  },
];

export interface DrapeColorSwatch {
  id: string;
  name: string;
  hex: string;
}

export const DRAPE_COLOR_SWATCHES: DrapeColorSwatch[] = [
  { id: 'royal-ivory', name: 'Royal Ivory', hex: '#F6EFE2' },
  { id: 'deep-maroon', name: 'Deep Maroon', hex: '#7A1620' },
  { id: 'blush-pink', name: 'Blush Pink', hex: '#E8A7B4' },
  { id: 'emerald-green', name: 'Emerald Green', hex: '#14533C' },
  { id: 'antique-gold', name: 'Antique Gold', hex: '#C59B27' },
  { id: 'pastel-peach', name: 'Pastel Peach', hex: '#F4B89A' },
  { id: 'marigold-yellow', name: 'Marigold Yellow', hex: '#F59E0B' },
  { id: 'midnight-navy', name: 'Midnight Navy', hex: '#1B2A4A' },
];

export interface FlowerThemeSwatch {
  id: FlowerThemeId;
  name: string;
  primaryHex: string;
  secondaryHex: string;
  foliageHex: string;
}

export const FLOWER_THEME_SWATCHES: FlowerThemeSwatch[] = [
  {
    id: 'marigold-genda',
    name: 'Marigold / Genda',
    primaryHex: '#F59E0B',
    secondaryHex: '#EA580C',
    foliageHex: '#2F5E38',
  },
  {
    id: 'red-roses',
    name: 'Red Roses',
    primaryHex: '#9E1B24',
    secondaryHex: '#6F0F16',
    foliageHex: '#234B2C',
  },
  {
    id: 'white-mogra',
    name: 'White Mogra / Orchids',
    primaryHex: '#FAFAFA',
    secondaryHex: '#E8DFCF',
    foliageHex: '#2F623B',
  },
  {
    id: 'pastel-peonies',
    name: 'Pastel Peonies',
    primaryHex: '#F9A8D4',
    secondaryHex: '#FDE68A',
    foliageHex: '#436B49',
  },
  {
    id: 'royal-mix',
    name: 'Royal Mix',
    primaryHex: '#B91C1C',
    secondaryHex: '#F59E0B',
    foliageHex: '#264E2E',
  },
];

export interface AccentColorSwatch {
  id: AccentColorId;
  name: string;
  hex: string;
  carpetBorderHex: string;
}

export const ACCENT_COLOR_SWATCHES: AccentColorSwatch[] = [
  {
    id: 'ivory',
    name: 'Ivory',
    hex: '#F6EFE2',
    carpetBorderHex: '#C59B27',
  },
  {
    id: 'deep-maroon',
    name: 'Deep Maroon',
    hex: '#7A1620',
    carpetBorderHex: '#D4AF37',
  },
  {
    id: 'champagne-gold',
    name: 'Champagne Gold',
    hex: '#C59B27',
    carpetBorderHex: '#7A1620',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    hex: '#14533C',
    carpetBorderHex: '#D4AF37',
  },
  {
    id: 'charcoal',
    name: 'Charcoal',
    hex: '#2B2726',
    carpetBorderHex: '#C59B27',
  },
];

export const CAMERA_ANGLE_OPTIONS: {
  id: CameraAnglePreset;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}[] = [
  {
    id: 'front',
    label: 'Front',
    position: [0, 3.3, 11.2],
    target: [0, 2.0, -2.2],
  },
  {
    id: 'left-45',
    label: 'Left 45°',
    position: [-7.8, 3.8, 7.2],
    target: [0, 2.0, -2.2],
  },
  {
    id: 'right-45',
    label: 'Right 45°',
    position: [7.8, 3.8, 7.2],
    target: [0, 2.0, -2.2],
  },
  {
    id: 'wide-hall',
    label: 'Wide Hall',
    position: [0, 6.2, 16.5],
    target: [0, 1.8, -1.2],
  },
];

export const DEFAULT_DECOR_STUDIO_STATE: DecorStudioState = {
  preset: 'arched-stage',
  drapeColor: '#F6EFE2',
  flowerTheme: 'pastel-peonies',
  accentColor: 'deep-maroon',
  lightingMode: 'night',
  elements: {
    chandeliers: { enabled: true, scale: 1.0 },
    floralUrns: { enabled: true, scale: 1.0 },
    floorCandles: { enabled: true },
    fairyLights: { enabled: true },
    walkwayCarpet: { enabled: true },
  },
};

export function getFlowerThemeById(id: FlowerThemeId): FlowerThemeSwatch {
  return (
    FLOWER_THEME_SWATCHES.find((f) => f.id === id) ?? FLOWER_THEME_SWATCHES[0]
  );
}

export function getAccentSwatchById(id: AccentColorId): AccentColorSwatch {
  return (
    ACCENT_COLOR_SWATCHES.find((a) => a.id === id) ?? ACCENT_COLOR_SWATCHES[1]
  );
}

export function getPresetMetaById(id: DecorPresetId): DecorPresetMeta {
  return DECOR_PRESETS.find((p) => p.id === id) ?? DECOR_PRESETS[0];
}

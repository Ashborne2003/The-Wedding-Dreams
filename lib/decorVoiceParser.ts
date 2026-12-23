import {
  ACCENT_COLOR_SWATCHES,
  AccentColorId,
  DecorPresetId,
  DecorStudioState,
  DRAPE_COLOR_SWATCHES,
  FLOWER_THEME_SWATCHES,
  FlowerThemeId,
  getPresetMetaById,
  LightingMode,
} from './decorStudioTypes';

export interface VoiceCommandResult {
  matched: boolean;
  action: 'patch' | 'undo' | 'reset' | 'none';
  nextState: DecorStudioState;
  changes: string[];
  toastMessage: string;
}

export const SAMPLE_VOICE_COMMANDS: string[] = [
  'Parde maroon, genda phool, night mode',
  'Mandap dikhao, white flowers, sunset',
  'Darbar preset, blush drapes, chandelier bada karo',
  'Selfie booth, emerald parde, candles lagao',
];

function clampScale(val: number): number {
  return Math.round(Math.min(1.35, Math.max(0.75, val)) * 100) / 100;
}

function splitIntoClauses(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/['’"]/g, '')
    .split(/[,;.|&]+|\b(?:aur|and|with|also|bhi|then|phir|plus)\b/i)
    .map((c) => c.trim())
    .filter(Boolean);
}

function detectPreset(text: string): DecorPresetId | null {
  if (/\b(mandap|phera|pheras|vedi)\b/i.test(text)) {
    return 'royal-mandap';
  }
  if (/\b(darbar|durbar|chandelier\s+stage)\b/i.test(text)) {
    return 'chandelier-darbar';
  }
  if (
    /\b(selfie|photo\s*booth|photobooth|selfie\s*point|jhula|swing)\b/i.test(
      text
    )
  ) {
    return 'selfie-point';
  }
  if (
    /\b(arched|arch\s*stage|modern\s*stage|arched\s*panels?|reception\s*stage|stage)\b/i.test(
      text
    )
  ) {
    return 'arched-stage';
  }
  return null;
}

function detectLighting(text: string): LightingMode | null {
  if (/\b(raat|night|starry|midnight)\b/i.test(text)) {
    return 'night';
  }
  if (/\b(shaam|sham|sunset|evening|golden\s*hour|dusk)\b/i.test(text)) {
    return 'sunset';
  }
  if (/\b(din|day|subah|morning|sunlight|sunlit|afternoon)\b/i.test(text)) {
    return 'day';
  }
  return null;
}

function detectFlowerTheme(clause: string): FlowerThemeId | null {
  if (/\b(genda|marigold|yellow\s+flowers?|peela\s+phool)\b/i.test(clause)) {
    return 'marigold-genda';
  }
  if (
    /\b(gulab|roses?|red\s+flowers?|laal\s+phool|lal\s+phool)\b/i.test(clause)
  ) {
    return 'red-roses';
  }
  if (
    /\b(mogra|orchids?|white\s+flowers?|safed\s+phool|jasmine)\b/i.test(
      clause
    )
  ) {
    return 'white-mogra';
  }
  if (/\b(pastel|peon(?:y|ies)|pink\s+flowers?|gulabi\s+phool)\b/i.test(clause)) {
    return 'pastel-peonies';
  }
  if (/\b(royal\s*mix|mix(?:ed)?\s*flowers?|mix)\b/i.test(clause)) {
    if (
      /\b(phool|flower|flowers|floral|mix)\b/i.test(clause) &&
      !/\b(size|scale|mandap|darbar|stage|selfie)\b/i.test(clause)
    ) {
      return 'royal-mix';
    }
  }
  return null;
}

function detectAccentColor(clause: string): AccentColorId | null {
  const hasSurfaceContext =
    /\b(carpet|sofa|velvet|cushion|cushions|seat|seating|gaddi|kalin|aisle|runner)\b/i.test(
      clause
    );
  if (!hasSurfaceContext) return null;

  if (/\b(ivory|white|safed|off\s*white)\b/i.test(clause)) return 'ivory';
  if (/\b(maroon|laal|lal|red|crimson)\b/i.test(clause)) return 'deep-maroon';
  if (/\b(gold|golden|champagne)\b/i.test(clause)) return 'champagne-gold';
  if (/\b(emerald|hara|green)\b/i.test(clause)) return 'emerald';
  if (/\b(charcoal|black|grey|gray|kaala|kala)\b/i.test(clause))
    return 'charcoal';
  return null;
}

function detectDrapeColor(clause: string): { hex: string; name: string } | null {
  // Strip explicit flower/carpet phrases so "white flowers" or "red carpet" don't override drapes
  const cleaned = clause
    .replace(
      /\b(white\s+flowers?|safed\s+phool|red\s+flowers?|laal\s+phool|pink\s+flowers?|yellow\s+flowers?|peela\s+phool|pastel\s+peon(?:y|ies)|genda|marigold|gulab|roses?|mogra|orchids?)\b/gi,
      ' '
    )
    .replace(
      /\b(carpet|sofa|velvet|cushion|cushions|seat|gaddi|kalin|aisle|runner)\b/gi,
      ' '
    );

  // If the clause was purely about carpet/sofa/flowers without "parde/drape/curtain", skip drape match
  const hadFlowerOrSurfaceOnly =
    /\b(phool|flower|flowers|carpet|sofa|velvet|kalin|gaddi)\b/i.test(clause) &&
    !/\b(parde|parda|pardey|drape|drapes|curtain|curtains|cloth|fabric|kapda)\b/i.test(
      clause
    );
  if (hadFlowerOrSurfaceOnly) {
    return null;
  }

  const patterns: { regex: RegExp; hex: string }[] = [
    { regex: /\b(ivory|white|safed|cream)\b/i, hex: '#F6EFE2' },
    { regex: /\b(maroon|laal|lal|red|crimson)\b/i, hex: '#7A1620' },
    { regex: /\b(gulabi|pink|blush|rose\s*pink)\b/i, hex: '#E8A7B4' },
    { regex: /\b(hara|green|emerald)\b/i, hex: '#14533C' },
    { regex: /\b(gold|golden|antique\s*gold|sunehra)\b/i, hex: '#C59B27' },
    { regex: /\b(peach|pastel\s*peach)\b/i, hex: '#F4B89A' },
    { regex: /\b(peela|pila|yellow|haldi)\b/i, hex: '#F59E0B' },
    { regex: /\b(blue|navy|midnight|neela|nila)\b/i, hex: '#1B2A4A' },
  ];

  for (const p of patterns) {
    if (p.regex.test(cleaned)) {
      const swatch = DRAPE_COLOR_SWATCHES.find((s) => s.hex === p.hex);
      if (swatch) return { hex: swatch.hex, name: swatch.name };
    }
  }
  return null;
}

function detectElementIntent(clause: string): 'enable' | 'disable' | null {
  if (
    /\b(hatao|hata\s*do|hatado|remove|off|hide|band\s*karo|band|nikalo|disable|no|without|bina)\b/i.test(
      clause
    )
  ) {
    return 'disable';
  }
  if (
    /\b(lagao|laga\s*do|lagado|on|add|show|enable|chalu|jalao|on\s*karo)\b/i.test(
      clause
    )
  ) {
    return 'enable';
  }
  return null;
}

export function parseDecorVoiceCommand(
  rawTranscript: string,
  currentState: DecorStudioState
): VoiceCommandResult {
  const normalized = rawTranscript.trim().toLowerCase();
  if (!normalized) {
    return {
      matched: false,
      action: 'none',
      nextState: currentState,
      changes: [],
      toastMessage: 'No command detected. Try "Parde maroon, genda phool, night mode".',
    };
  }

  // Check Undo / Reset first
  if (/\b(undo|pehle\s*wala|pichla|wapas|revert)\b/i.test(normalized)) {
    return {
      matched: true,
      action: 'undo',
      nextState: currentState,
      changes: ['Reverted to previous look'],
      toastMessage: 'Undid last change.',
    };
  }

  if (/\b(reset|default|shuru\s*se|start\s*over)\b/i.test(normalized)) {
    return {
      matched: true,
      action: 'reset',
      nextState: currentState,
      changes: ['Reset preset to default look'],
      toastMessage: 'Reset current preset to signature defaults.',
    };
  }

  const nextState: DecorStudioState = {
    ...currentState,
    elements: {
      chandeliers: { ...currentState.elements.chandeliers },
      floralUrns: { ...currentState.elements.floralUrns },
      floorCandles: { ...currentState.elements.floorCandles },
      fairyLights: { ...currentState.elements.fairyLights },
      walkwayCarpet: { ...currentState.elements.walkwayCarpet },
    },
  };

  const changes: string[] = [];
  const clauses = splitIntoClauses(normalized);

  // 1. Check Preset across whole transcript first (and apply preset defaults ONLY if not overridden)
  const matchedPreset = detectPreset(normalized);
  if (matchedPreset && matchedPreset !== nextState.preset) {
    const meta = getPresetMetaById(matchedPreset);
    nextState.preset = matchedPreset;
    nextState.drapeColor = meta.defaultDrapeColor;
    nextState.flowerTheme = meta.defaultFlowerTheme;
    nextState.accentColor = meta.defaultAccentColor;
    nextState.lightingMode = meta.defaultLightingMode;
    changes.push(meta.name);
  }

  // 2. Process each clause for colors, flowers, lighting, elements, scale
  for (const clause of clauses) {
    // Flowers
    const flower = detectFlowerTheme(clause);
    if (flower) {
      nextState.flowerTheme = flower;
      const fMeta = FLOWER_THEME_SWATCHES.find((f) => f.id === flower);
      if (fMeta && !changes.includes(`${fMeta.name} flowers`)) {
        changes.push(`${fMeta.name} flowers`);
      }
    }

    // Carpet / Sofa accent color
    const accent = detectAccentColor(clause);
    if (accent) {
      nextState.accentColor = accent;
      const aMeta = ACCENT_COLOR_SWATCHES.find((a) => a.id === accent);
      if (aMeta) {
        changes.push(`${aMeta.name} carpet & sofa`);
      }
    }

    // Drapes color
    const drape = detectDrapeColor(clause);
    if (drape) {
      nextState.drapeColor = drape.hex;
      if (!changes.includes(`${drape.name} drapes`)) {
        changes.push(`${drape.name} drapes`);
      }
    }

    // Lighting mode
    const lighting = detectLighting(clause);
    if (lighting) {
      nextState.lightingMode = lighting;
      const label =
        lighting === 'day'
          ? 'Day lighting'
          : lighting === 'sunset'
            ? 'Sunset lighting'
            : 'Night lighting';
      if (!changes.includes(label)) {
        changes.push(label);
      }
    }

    // Elements ON/OFF
    const elementIntent = detectElementIntent(clause);
    if (elementIntent) {
      const enabled = elementIntent === 'enable';
      const verbLabel = enabled ? 'ON' : 'OFF';

      if (/\b(chandeliers?|jhoomar|jhumar)\b/i.test(clause)) {
        nextState.elements.chandeliers.enabled = enabled;
        changes.push(`Chandeliers ${verbLabel}`);
      }
      if (/\b(candles?|diya|diyas|mombatti)\b/i.test(clause)) {
        nextState.elements.floorCandles.enabled = enabled;
        changes.push(`Candles ${verbLabel}`);
      }
      if (
        /\b(fairy\s*lights?|string\s*lights?|jhalar|fairy|lights)\b/i.test(
          clause
        )
      ) {
        nextState.elements.fairyLights.enabled = enabled;
        changes.push(`Fairy Lights ${verbLabel}`);
      }
      if (/\b(urns?|pots?|gamla|gamle|vase|vases)\b/i.test(clause)) {
        nextState.elements.floralUrns.enabled = enabled;
        changes.push(`Floral Urns ${verbLabel}`);
      }
      if (/\b(carpet|kalin|aisle|runner)\b/i.test(clause)) {
        nextState.elements.walkwayCarpet.enabled = enabled;
        changes.push(`Walkway Carpet ${verbLabel}`);
      }
    }

    // Size / Scale
    const scaleUp =
      /\b(bada\s*karo|badha\s*do|bada|bigger|larger|increase|size\s*badhao|badhao)\b/i.test(
        clause
      );
    const scaleDown =
      /\b(chhota\s*karo|chota\s*karo|chhota|chota|smaller|decrease|size\s*kam\s*karo|kam\s*karo)\b/i.test(
        clause
      );

    if (scaleUp || scaleDown) {
      const delta = scaleUp ? 0.15 : -0.15;
      const targetsChandelier = /\b(chandeliers?|jhoomar|jhumar)\b/i.test(
        clause
      );
      const targetsUrn = /\b(urns?|pots?|gamla|gamle|floral)\b/i.test(clause);

      if (targetsChandelier || !targetsUrn) {
        nextState.elements.chandeliers.scale = clampScale(
          nextState.elements.chandeliers.scale + delta
        );
      }
      if (targetsUrn || !targetsChandelier) {
        nextState.elements.floralUrns.scale = clampScale(
          nextState.elements.floralUrns.scale + delta
        );
      }
      changes.push(scaleUp ? 'Scaled up decor' : 'Scaled down decor');
    }
  }

  if (changes.length === 0) {
    return {
      matched: false,
      action: 'none',
      nextState: currentState,
      changes: [],
      toastMessage: `Could not match "${rawTranscript.trim()}". Try "Parde maroon, genda phool, night mode".`,
    };
  }

  return {
    matched: true,
    action: 'patch',
    nextState,
    changes,
    toastMessage: `Updated: ${changes.join(', ')}`,
  };
}

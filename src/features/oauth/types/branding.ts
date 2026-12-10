export type HostedLoginLayout = 'CARD_CENTERED' | 'SPLIT_LEFT' | 'SPLIT_RIGHT' | 'MINIMAL';
export type HostedLoginTheme = 'DARK' | 'LIGHT' | 'MIDNIGHT' | 'EMERALD' | 'SUNSET' | 'CUSTOM';
export type BorderRadiusOption = 'none' | 'sm' | 'md' | 'lg' | 'full';

export interface ApplicationCustomColors {
  primaryColor?: string;
  backgroundColor?: string;
  cardBackgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  borderRadius?: BorderRadiusOption;
}

export interface CustomThemePreset {
  id: string;
  name: string;
  theme: HostedLoginTheme;
  customColors?: ApplicationCustomColors;
  isDefault?: boolean;
}

export interface ApplicationBranding {
  logoUrl?: string;
  tagline?: string;
  subtext?: string;
  bulletPoints?: string[];
  showcaseMarkdown?: string;
  layout: HostedLoginLayout;
  theme: HostedLoginTheme;
  customColors?: ApplicationCustomColors;
  defaultThemeId?: string;
  themes?: CustomThemePreset[];
}

export interface ThemePreset {
  id: HostedLoginTheme;
  name: string;
  description: string;
  primaryColor: string;
  backgroundColor: string;
  cardBackgroundColor: string;
  textColor: string;
  accentColor: string;
  borderColor: string;
  isDark: boolean;
}

export const THEME_PRESETS: Record<HostedLoginTheme, ThemePreset> = {
  DARK: {
    id: 'DARK',
    name: 'Modern Slate',
    description: 'Sophisticated deep dark interface with indigo highlights',
    primaryColor: '#6366f1',
    backgroundColor: '#020617',
    cardBackgroundColor: '#0f172a',
    textColor: '#f8fafc',
    accentColor: '#818cf8',
    borderColor: '#1e293b',
    isDark: true,
  },
  LIGHT: {
    id: 'LIGHT',
    name: 'Clean Light',
    description: 'Crisp, high-contrast light design with vibrant accents',
    primaryColor: '#4f46e5',
    backgroundColor: '#f8fafc',
    cardBackgroundColor: '#ffffff',
    textColor: '#0f172a',
    accentColor: '#6366f1',
    borderColor: '#e2e8f0',
    isDark: false,
  },
  MIDNIGHT: {
    id: 'MIDNIGHT',
    name: 'Midnight Violet',
    description: 'Deep cosmic dark theme with purple and violet tones',
    primaryColor: '#8b5cf6',
    backgroundColor: '#090514',
    cardBackgroundColor: '#130c24',
    textColor: '#f8fafc',
    accentColor: '#a78bfa',
    borderColor: '#2e1065',
    isDark: true,
  },
  EMERALD: {
    id: 'EMERALD',
    name: 'Emerald Forest',
    description: 'Natural deep forest dark palette with emerald accents',
    primaryColor: '#10b981',
    backgroundColor: '#021a14',
    cardBackgroundColor: '#062b22',
    textColor: '#f8fafc',
    accentColor: '#34d399',
    borderColor: '#064e3b',
    isDark: true,
  },
  SUNSET: {
    id: 'SUNSET',
    name: 'Sunset Crimson',
    description: 'Warm, elegant ruby and rose tones with soft glows',
    primaryColor: '#f43f5e',
    backgroundColor: '#180c0d',
    cardBackgroundColor: '#241215',
    textColor: '#f8fafc',
    accentColor: '#fb7185',
    borderColor: '#4c0519',
    isDark: true,
  },
  CUSTOM: {
    id: 'CUSTOM',
    name: 'Custom Theme',
    description: 'Fully personalized color palette and branding',
    primaryColor: '#6366f1',
    backgroundColor: '#020617',
    cardBackgroundColor: '#0f172a',
    textColor: '#f8fafc',
    accentColor: '#818cf8',
    borderColor: '#1e293b',
    isDark: true,
  },
};

export const LAYOUT_PRESETS: Array<{
  id: HostedLoginLayout;
  title: string;
  description: string;
}> = [
  {
    id: 'CARD_CENTERED',
    title: 'Centered Card',
    description: 'Classic focused modal centered on the screen with backdrop lighting.',
  },
  {
    id: 'SPLIT_LEFT',
    title: 'Split Screen (Left Brand)',
    description: 'Brand showcase with logo and tagline on the left, login form on the right.',
  },
  {
    id: 'SPLIT_RIGHT',
    title: 'Split Screen (Right Brand)',
    description: 'Login form on the left, rich brand showcase panel on the right.',
  },
  {
    id: 'MINIMAL',
    title: 'Modern Minimalist',
    description: 'Clean, frameless single-column layout focused entirely on the inputs.',
  },
];

export interface ResolvedThemeStyles {
  primaryColor: string;
  backgroundColor: string;
  cardBackgroundColor: string;
  textColor: string;
  accentColor: string;
  borderColor: string;
  borderRadius: string;
  isDark: boolean;
  styleObject: React.CSSProperties;
}

export function resolveThemeStyles(
  branding?: ApplicationBranding | null,
  themeParam?: string | null
): ResolvedThemeStyles {
  let selectedTheme: HostedLoginTheme = branding?.theme || 'DARK';
  let selectedCustomColors: ApplicationCustomColors | undefined = branding?.customColors;

  const themesList = branding?.themes;
  if (themesList && themesList.length > 0) {
    let matchedPreset: CustomThemePreset | undefined;

    if (themeParam && themeParam.trim().length > 0) {
      const normalizedParam = themeParam.trim().toLowerCase();
      matchedPreset = themesList.find(
        (t) =>
          t.id.toLowerCase() === normalizedParam ||
          t.name.toLowerCase() === normalizedParam
      );
    }

    if (matchedPreset) {
      selectedTheme = matchedPreset.theme;
      selectedCustomColors = matchedPreset.customColors;
    } else if (themeParam && themeParam.trim().length > 0) {
      // If not matched in custom presets, check if themeParam matches standard preset key
      const upper = themeParam.trim().toUpperCase() as HostedLoginTheme;
      if (THEME_PRESETS[upper]) {
        selectedTheme = upper;
        selectedCustomColors = undefined;
      } else {
        // Fallback to default preset
        const defaultPreset =
          themesList.find((t) => t.isDefault) ||
          (branding?.defaultThemeId
            ? themesList.find((t) => t.id === branding.defaultThemeId)
            : undefined) ||
          themesList[0];

        if (defaultPreset) {
          selectedTheme = defaultPreset.theme;
          selectedCustomColors = defaultPreset.customColors;
        }
      }
    } else {
      // No themeParam passed, use default preset
      const defaultPreset =
        themesList.find((t) => t.isDefault) ||
        (branding?.defaultThemeId
          ? themesList.find((t) => t.id === branding.defaultThemeId)
          : undefined) ||
        themesList[0];

      if (defaultPreset) {
        selectedTheme = defaultPreset.theme;
        selectedCustomColors = defaultPreset.customColors;
      }
    }
  } else if (themeParam && themeParam.trim().length > 0) {
    const upper = themeParam.trim().toUpperCase() as HostedLoginTheme;
    if (THEME_PRESETS[upper]) {
      selectedTheme = upper;
      selectedCustomColors = undefined;
    }
  }

  const preset = THEME_PRESETS[selectedTheme] || THEME_PRESETS.DARK;
  const custom = selectedCustomColors;

  const primaryColor = custom?.primaryColor?.trim() || preset.primaryColor;
  const backgroundColor = custom?.backgroundColor?.trim() || preset.backgroundColor;
  const cardBackgroundColor = custom?.cardBackgroundColor?.trim() || preset.cardBackgroundColor;
  const textColor = custom?.textColor?.trim() || preset.textColor;
  const accentColor = custom?.accentColor?.trim() || preset.accentColor;
  const borderColor = preset.borderColor;

  const radiusMap: Record<BorderRadiusOption, string> = {
    none: '0px',
    sm: '0.375rem',
    md: '0.5rem',
    lg: '1rem',
    full: '9999px',
  };
  const borderRadius = radiusMap[custom?.borderRadius || 'lg'];

  // Detect if background is light or dark (simple luminance check)
  const isDark = (() => {
    if (custom?.backgroundColor) {
      const hex = custom.backgroundColor.replace('#', '');
      if (hex.length === 6) {
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance < 0.5;
      }
    }
    return preset.isDark;
  })();

  const styleObject: React.CSSProperties = {
    '--hl-primary': primaryColor,
    '--hl-bg': backgroundColor,
    '--hl-surface': cardBackgroundColor,
    '--hl-text': textColor,
    '--hl-accent': accentColor,
    '--hl-border': borderColor,
    '--hl-radius': borderRadius,
  } as React.CSSProperties;

  return {
    primaryColor,
    backgroundColor,
    cardBackgroundColor,
    textColor,
    accentColor,
    borderColor,
    borderRadius,
    isDark,
    styleObject,
  };
}


import { describe, it, expect } from 'vitest';
import { resolveThemeStyles, ApplicationBranding } from '../../src/features/oauth/types/branding';

describe('Theme Presets & URL Parameter Resolution', () => {
  const brandingWithPresets: ApplicationBranding = {
    layout: 'SPLIT_LEFT',
    theme: 'DARK',
    defaultThemeId: 'violet-theme',
    themes: [
      {
        id: 'dark-default',
        name: 'Dark Default',
        theme: 'DARK',
        customColors: {
          primaryColor: '#6366f1',
          backgroundColor: '#020617',
        },
        isDefault: false,
      },
      {
        id: 'violet-theme',
        name: 'Violet Theme',
        theme: 'MIDNIGHT',
        customColors: {
          primaryColor: '#8b5cf6',
          backgroundColor: '#130c24',
        },
        isDefault: true,
      },
      {
        id: 'emerald-eco',
        name: 'Emerald Eco',
        theme: 'EMERALD',
        customColors: {
          primaryColor: '#10b981',
          backgroundColor: '#021a14',
        },
        isDefault: false,
      },
    ],
  };

  it('selects the default theme preset when no theme URL param is provided', () => {
    const resolved = resolveThemeStyles(brandingWithPresets, null);
    expect(resolved.primaryColor).toBe('#8b5cf6');
    expect(resolved.backgroundColor).toBe('#130c24');
    expect(resolved.isDark).toBe(true);
  });

  it('selects theme preset dynamically based on URL parameter (?theme=emerald-eco)', () => {
    const resolved = resolveThemeStyles(brandingWithPresets, 'emerald-eco');
    expect(resolved.primaryColor).toBe('#10b981');
    expect(resolved.backgroundColor).toBe('#021a14');
  });

  it('matches theme preset case-insensitively (?theme=DARK-DEFAULT)', () => {
    const resolved = resolveThemeStyles(brandingWithPresets, 'DARK-DEFAULT');
    expect(resolved.primaryColor).toBe('#6366f1');
    expect(resolved.backgroundColor).toBe('#020617');
  });

  it('falls back to default preset when unknown theme param is passed', () => {
    const resolved = resolveThemeStyles(brandingWithPresets, 'non-existent-theme');
    // Falls back to violet-theme (the default)
    expect(resolved.primaryColor).toBe('#8b5cf6');
  });

  it('supports selecting standard built-in themes (?theme=light) even if not in custom list', () => {
    const resolved = resolveThemeStyles(brandingWithPresets, 'light');
    expect(resolved.primaryColor).toBe('#4f46e5');
    expect(resolved.isDark).toBe(false);
  });

  it('falls back to branding.theme when themes array is empty or undefined', () => {
    const legacyBranding: ApplicationBranding = {
      layout: 'CARD_CENTERED',
      theme: 'SUNSET',
      customColors: {
        primaryColor: '#f43f5e',
      },
    };

    const resolved = resolveThemeStyles(legacyBranding, null);
    expect(resolved.primaryColor).toBe('#f43f5e');
  });
});


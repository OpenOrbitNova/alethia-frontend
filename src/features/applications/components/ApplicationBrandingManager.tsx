import React, { useState } from 'react';
import {
  Palette,
  Layout,
  Image as ImageIcon,
  Save,
  RotateCcw,
  Check,
  AlertCircle,
  Eye,
  Sparkles,
  Smartphone,
  Monitor,
  FileText,
  AlignLeft,
  Plus,
  Trash2,
  Star,
} from 'lucide-react';
import { ApplicationDto, updateApplication } from '../services/applicationService';
import {
  ApplicationBranding,
  ApplicationCustomColors,
  HostedLoginLayout,
  HostedLoginTheme,
  BorderRadiusOption,
  THEME_PRESETS,
  LAYOUT_PRESETS,
  CustomThemePreset,
} from '../../oauth/types/branding';
import { BrandLogo } from '../../oauth/components/BrandLogo';
import { HostedLoginRenderer } from '../../oauth/components/HostedLoginRenderer';
import { HostedLoginConfig } from '../../oauth/services/hostedLoginService';
import { ApiClientError } from '../../../services/apiClient';

interface ApplicationBrandingManagerProps {
  application: ApplicationDto;
  onUpdate: () => void;
}

export const ApplicationBrandingManager: React.FC<ApplicationBrandingManagerProps> = ({
  application,
  onUpdate,
}) => {
  const currentBranding: ApplicationBranding = application.branding || {
    layout: 'CARD_CENTERED',
    theme: 'DARK',
  };

  // State
  const [layout, setLayout] = useState<HostedLoginLayout>(currentBranding.layout || 'CARD_CENTERED');
  const [logoUrl, setLogoUrl] = useState<string>(currentBranding.logoUrl || '');
  const [tagline, setTagline] = useState<string>(currentBranding.tagline || '');
  const [subtext, setSubtext] = useState<string>(currentBranding.subtext || '');
  const [bulletPointsText, setBulletPointsText] = useState<string>(
    currentBranding.bulletPoints && currentBranding.bulletPoints.length > 0
      ? currentBranding.bulletPoints.join('\n')
      : ''
  );
  const [showcaseMarkdown, setShowcaseMarkdown] = useState<string>(
    currentBranding.showcaseMarkdown || ''
  );
  const [contentMode, setContentMode] = useState<'structured' | 'markdown'>(
    currentBranding.showcaseMarkdown ? 'markdown' : 'structured'
  );

  // Theme Presets State
  const initialThemes: CustomThemePreset[] =
    currentBranding.themes && currentBranding.themes.length > 0
      ? currentBranding.themes
      : [
          {
            id: 'default',
            name: 'Default Theme',
            theme: currentBranding.theme || 'DARK',
            customColors: currentBranding.customColors || {
              primaryColor: THEME_PRESETS[currentBranding.theme || 'DARK']?.primaryColor || '#6366f1',
              backgroundColor: THEME_PRESETS[currentBranding.theme || 'DARK']?.backgroundColor || '#020617',
              cardBackgroundColor: THEME_PRESETS[currentBranding.theme || 'DARK']?.cardBackgroundColor || '#0f172a',
              textColor: THEME_PRESETS[currentBranding.theme || 'DARK']?.textColor || '#f8fafc',
              accentColor: THEME_PRESETS[currentBranding.theme || 'DARK']?.accentColor || '#818cf8',
              borderRadius: 'lg',
            },
            isDefault: true,
          },
        ];

  const [themesList, setThemesList] = useState<CustomThemePreset[]>(initialThemes);
  const [activeThemeId, setActiveThemeId] = useState<string>(
    currentBranding.defaultThemeId ||
      initialThemes.find((t) => t.isDefault)?.id ||
      initialThemes[0].id
  );
  const [defaultThemeId, setDefaultThemeId] = useState<string>(
    currentBranding.defaultThemeId ||
      initialThemes.find((t) => t.isDefault)?.id ||
      initialThemes[0].id
  );
  const [previewThemePresetId, setPreviewThemePresetId] = useState<string>(
    currentBranding.defaultThemeId ||
      initialThemes.find((t) => t.isDefault)?.id ||
      initialThemes[0].id
  );

  const activePreset =
    themesList.find((t) => t.id === activeThemeId) || themesList[0];

  const updateActivePreset = (updater: (prev: CustomThemePreset) => CustomThemePreset) => {
    setThemesList((prev) =>
      prev.map((t) => (t.id === activeThemeId ? updater(t) : t))
    );
  };

  const handleSelectTheme = (selectedTheme: HostedLoginTheme) => {
    const basePreset = THEME_PRESETS[selectedTheme];
    updateActivePreset((prev) => ({
      ...prev,
      theme: selectedTheme,
      customColors: {
        ...(prev.customColors || {}),
        primaryColor: basePreset.primaryColor,
        backgroundColor: basePreset.backgroundColor,
        cardBackgroundColor: basePreset.cardBackgroundColor,
        textColor: basePreset.textColor,
        accentColor: basePreset.accentColor,
      },
    }));
  };

  const handleResetColors = () => {
    const basePreset = THEME_PRESETS[activePreset.theme] || THEME_PRESETS.DARK;
    updateActivePreset((prev) => ({
      ...prev,
      customColors: {
        primaryColor: basePreset.primaryColor,
        backgroundColor: basePreset.backgroundColor,
        cardBackgroundColor: basePreset.cardBackgroundColor,
        textColor: basePreset.textColor,
        accentColor: basePreset.accentColor,
        borderRadius: 'lg',
      },
    }));
  };

  const handlePresetIdChange = (newId: string) => {
    const cleanId = newId.toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const oldId = activePreset.id;
    setThemesList((prev) =>
      prev.map((t) => (t.id === oldId ? { ...t, id: cleanId } : t))
    );
    setActiveThemeId(cleanId);
    if (defaultThemeId === oldId) {
      setDefaultThemeId(cleanId);
    }
    if (previewThemePresetId === oldId) {
      setPreviewThemePresetId(cleanId);
    }
  };

  const handleColorChange = (field: keyof ApplicationCustomColors, val: string) => {
    updateActivePreset((prev) => ({
      ...prev,
      customColors: {
        ...(prev.customColors || {}),
        [field]: val,
      },
    }));
  };

  const handleSetDefault = (id: string) => {
    setDefaultThemeId(id);
    setThemesList((prev) =>
      prev.map((t) => ({
        ...t,
        isDefault: t.id === id,
      }))
    );
  };

  const handleAddPreset = () => {
    const slug = `theme-${Date.now().toString(36).slice(-4)}`;
    const newPreset: CustomThemePreset = {
      id: slug,
      name: `Preset ${themesList.length + 1}`,
      theme: 'DARK',
      customColors: {
        primaryColor: '#6366f1',
        backgroundColor: '#020617',
        cardBackgroundColor: '#0f172a',
        textColor: '#f8fafc',
        accentColor: '#818cf8',
        borderRadius: 'lg',
      },
      isDefault: false,
    };
    setThemesList((prev) => [...prev, newPreset]);
    setActiveThemeId(slug);
    setPreviewThemePresetId(slug);
  };

  const handleDeletePreset = (id: string) => {
    if (themesList.length <= 1) return;
    const remaining = themesList.filter((t) => t.id !== id);
    if (defaultThemeId === id) {
      remaining[0].isDefault = true;
      setDefaultThemeId(remaining[0].id);
    }
    setThemesList(remaining);
    if (activeThemeId === id) {
      setActiveThemeId(remaining[0].id);
    }
    if (previewThemePresetId === id) {
      setPreviewThemePresetId(remaining[0].id);
    }
  };

  // Preview Mode
  const [previewAuthMode, setPreviewAuthMode] = useState<'signin' | 'signup'>('signin');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewFirstName, setPreviewFirstName] = useState('Alex');
  const [previewLastName, setPreviewLastName] = useState('Morgan');
  const [previewEmail, setPreviewEmail] = useState('alex.morgan@example.com');
  const [previewPassword, setPreviewPassword] = useState('SecurePass123!');
  const [previewConfirmPassword, setPreviewConfirmPassword] = useState('SecurePass123!');

  // Async States
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const parsedBulletPoints = bulletPointsText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const handleSwitchToMarkdown = () => {
    if (!showcaseMarkdown.trim()) {
      const lines: string[] = [];
      if (tagline.trim()) lines.push(`# ${tagline.trim()}`);
      if (subtext.trim()) lines.push(`\n${subtext.trim()}`);
      if (parsedBulletPoints.length > 0) {
        lines.push('');
        parsedBulletPoints.forEach((point) => lines.push(`- ${point}`));
      }
      setShowcaseMarkdown(lines.join('\n'));
    }
    setContentMode('markdown');
  };

  const handleGenerateMarkdown = () => {
    const lines: string[] = [];
    if (tagline.trim()) lines.push(`# ${tagline.trim()}`);
    if (subtext.trim()) lines.push(`\n${subtext.trim()}`);
    if (parsedBulletPoints.length > 0) {
      lines.push('');
      parsedBulletPoints.forEach((point) => lines.push(`- ${point}`));
    }
    setShowcaseMarkdown(lines.join('\n'));
  };

  // Compile active branding object for live preview
  const defaultPreset =
    themesList.find((t) => t.id === defaultThemeId) ||
    themesList.find((t) => t.isDefault) ||
    themesList[0];

  const liveBranding: ApplicationBranding = {
    layout,
    theme: defaultPreset?.theme || 'DARK',
    customColors: defaultPreset?.customColors,
    defaultThemeId,
    themes: themesList,
    logoUrl: logoUrl.trim() || undefined,
    tagline: tagline.trim() || undefined,
    subtext: contentMode === 'structured' ? (subtext.trim() || undefined) : undefined,
    bulletPoints:
      contentMode === 'structured' && parsedBulletPoints.length > 0
        ? parsedBulletPoints
        : undefined,
    showcaseMarkdown:
      contentMode === 'markdown' ? (showcaseMarkdown.trim() || undefined) : undefined,
  };

  // Simulated Config for Live Preview
  const mockConfig: HostedLoginConfig = {
    session: {
      id: 'demo_preview_session',
      redirectUri: 'https://example.com/callback',
      state: 'preview_state',
    },
    application: {
      id: application.id,
      name: application.name,
      slug: application.slug,
      description: application.description || 'Enterprise identity and single sign-on portal',
      clientId: application.clientId,
      branding: liveBranding,
    },
    organization: {
      name: 'Acme Corporation',
      slug: 'acme-corp',
    },
    authentication: {
      password: application.authMethods.includes('PASSWORD'),
      google: application.authMethods.includes('GOOGLE'),
      github: application.authMethods.includes('GITHUB'),
    },
    accessPolicy: {
      type: 'PUBLIC',
    },
  };

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    setSaveSuccess(false);

    try {
      await updateApplication(application.id, {
        branding: liveBranding,
      });

      setSaveSuccess(true);
      onUpdate();
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to update application branding');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8" data-testid="application-branding-manager">
      {/* Top Banner & Save Action */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1">
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
                <Palette className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-gray-900">Hosted Login Page Customization</h2>
            </div>
            <p className="text-sm text-gray-500 mt-1 max-w-2xl leading-relaxed">
              Choose from predefined layouts and personalize themes, colors, and your application logo.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            {saveSuccess && (
              <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-green-50 border border-green-200 text-green-700 text-xs font-medium">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Saved successfully</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm transition-all duration-150 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start space-x-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
          <span className="font-medium">{errorMessage}</span>
        </div>
      )}

      {/* Section 1: Predefined Layout Selector (Full Width) */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
              <Layout className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-gray-900">1. Select Predefined Layout</h3>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200 text-[10px] font-mono font-medium">
            Predefined
          </span>
        </div>
        <p className="text-xs text-gray-500 leading-relaxed">
          Select one of the carefully crafted layouts. Layout structures are predefined to guarantee security and mobile responsiveness.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {LAYOUT_PRESETS.map((p) => {
            const isSelected = layout === p.id;
            return (
              <div
                key={p.id}
                data-testid={`layout-option-${p.id}`}
                onClick={() => setLayout(p.id)}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-green-50/70 border-green-500 text-gray-900 shadow-sm ring-1 ring-green-500'
                    : 'bg-white border-gray-200 hover:border-gray-300 text-gray-700 hover:bg-gray-50/50'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-sm text-gray-900">{p.title}</span>
                  {isSelected && <Check className="w-4 h-4 text-green-600" />}
                </div>
                <p className={`text-xs ${isSelected ? 'text-gray-600' : 'text-gray-500'} line-clamp-2`}>{p.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 2: Themes & Color Overrides + Logo & Brand Identity (2-Column Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Section 2: Themes & Color Overrides */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
                <Palette className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-gray-900">2. Theme &amp; Color Palette</h3>
            </div>
            <button
              type="button"
              onClick={handleResetColors}
              className="text-xs text-gray-500 hover:text-gray-900 flex items-center space-x-1 cursor-pointer transition-colors font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Active Preset</span>
            </button>
          </div>

          <p className="text-xs text-gray-500 leading-relaxed">
            Create and customize multiple theme presets. Users can select a theme preset dynamically via URL query parameter (e.g.{' '}
            <code className="text-xs font-mono bg-green-50 text-green-700 px-1.5 py-0.5 rounded border border-green-200 font-semibold">?theme={activePreset.id}</code>). Set a default theme as the fallback.
          </p>

          {/* Theme Presets List / Tabs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500">
                Application Theme Presets ({themesList.length})
              </label>
              <button
                type="button"
                data-testid="add-theme-preset-btn"
                onClick={handleAddPreset}
                className="flex items-center space-x-1 text-xs text-green-600 hover:text-green-700 font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Preset</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {themesList.map((preset) => {
                const isActive = preset.id === activeThemeId;
                const isDefault = preset.id === defaultThemeId || preset.isDefault;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`preset-tab-${preset.id}`}
                    onClick={() => {
                      setActiveThemeId(preset.id);
                      setPreviewThemePresetId(preset.id);
                    }}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium border cursor-pointer transition-all ${
                      isActive
                        ? 'bg-green-50 border-green-500 text-gray-900 shadow-sm ring-1 ring-green-500'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:text-gray-900 hover:bg-gray-50/50'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-gray-300 shrink-0"
                      style={{
                        backgroundColor:
                          preset.customColors?.primaryColor ||
                          THEME_PRESETS[preset.theme]?.primaryColor ||
                          '#6366f1',
                      }}
                    />
                    <span>{preset.name}</span>
                    {isDefault && (
                      <span className="flex items-center text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full font-mono font-medium">
                        <Star className="w-2.5 h-2.5 mr-0.5 fill-amber-500 text-amber-500" />
                        Default
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Preset Configuration Box */}
          <div className="p-4 sm:p-5 rounded-xl bg-gray-50/80 border border-gray-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-gray-700">Configuring:</span>
                <span className="text-xs font-semibold text-green-700 font-mono">
                  {activePreset.name}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                {activePreset.id !== defaultThemeId && (
                  <button
                    type="button"
                    data-testid="set-default-preset-btn"
                    onClick={() => handleSetDefault(activePreset.id)}
                    className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 text-[11px] font-medium cursor-pointer transition-colors shadow-xs"
                  >
                    <Star className="w-3 h-3 text-amber-500" />
                    <span>Set as Default</span>
                  </button>
                )}

                {themesList.length > 1 && (
                  <button
                    type="button"
                    data-testid="delete-preset-btn"
                    onClick={() => handleDeletePreset(activePreset.id)}
                    className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-[11px] font-medium cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>

            {/* Preset Name & URL Slug */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-gray-600 mb-1 font-semibold">Preset Display Name</label>
                <input
                  type="text"
                  data-testid="preset-name-input"
                  value={activePreset.name}
                  onChange={(e) =>
                    updateActivePreset((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Dark Violet"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-gray-900 text-xs focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all placeholder:text-gray-400"
                />
              </div>

              <div>
                <label className="block text-[11px] text-gray-600 mb-1 font-semibold">
                  URL Param Slug (<span className="text-green-700 font-mono">?theme=...</span>)
                </label>
                <input
                  type="text"
                  data-testid="preset-id-input"
                  value={activePreset.id}
                  onChange={(e) => handlePresetIdChange(e.target.value)}
                  placeholder="e.g. dark-violet"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-gray-900 text-xs font-mono focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* URL Parameter Usage Callout */}
            <div className="p-2.5 rounded-lg bg-white border border-gray-200 text-[11px] text-gray-600 flex items-center justify-between">
              <div className="truncate">
                <span className="text-gray-500">Query Parameter: </span>
                <code className="text-green-700 font-mono bg-green-50 px-1.5 py-0.5 rounded border border-green-200 font-semibold">
                  ?theme={activePreset.id}
                </code>
              </div>
              <span className="text-[10px] text-gray-400 hidden sm:inline">Theme-only switch</span>
            </div>

            {/* Base Theme Preset */}
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-2">
                Base Theme Foundation
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.keys(THEME_PRESETS) as HostedLoginTheme[]).map((key) => {
                  const preset = THEME_PRESETS[key];
                  const isSelected = activePreset.theme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-testid={`theme-option-${key}`}
                      onClick={() => handleSelectTheme(key)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        isSelected
                          ? 'border-green-500 bg-white shadow-sm ring-1 ring-green-500'
                          : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5 mb-1">
                        <span
                          className="w-3 h-3 rounded-full border border-gray-300"
                          style={{ backgroundColor: preset.primaryColor }}
                        />
                        <span
                          className="w-3 h-3 rounded-full border border-gray-300"
                          style={{ backgroundColor: preset.backgroundColor }}
                        />
                        <span
                          className="w-3 h-3 rounded-full border border-gray-300"
                          style={{ backgroundColor: preset.cardBackgroundColor }}
                        />
                      </div>
                      <div className="text-[11px] font-semibold text-gray-900">{preset.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Tweaks */}
            <div className="pt-3 border-t border-gray-200 space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-green-600" />
                <span>Custom Color Tweaks for {activePreset.name}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Primary Color */}
                <div>
                  <label className="block text-[11px] text-gray-600 mb-1 font-medium">Primary Color (Buttons)</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={activePreset.customColors?.primaryColor || THEME_PRESETS[activePreset.theme]?.primaryColor || '#6366f1'}
                      onChange={(e) => handleColorChange('primaryColor', e.target.value)}
                      className="w-8 h-8 rounded-lg border border-gray-300 bg-white cursor-pointer p-0.5 shadow-xs"
                    />
                    <input
                      type="text"
                      value={activePreset.customColors?.primaryColor || THEME_PRESETS[activePreset.theme]?.primaryColor || '#6366f1'}
                      onChange={(e) => handleColorChange('primaryColor', e.target.value)}
                      placeholder="#6366f1"
                      className="w-full px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-gray-900 text-xs font-mono focus:ring-2 focus:ring-green-500 focus:border-transparent placeholder:text-gray-400"
                    />
                  </div>
                </div>

                {/* Background Color */}
                <div>
                  <label className="block text-[11px] text-gray-600 mb-1 font-medium">Page Background</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={activePreset.customColors?.backgroundColor || THEME_PRESETS[activePreset.theme]?.backgroundColor || '#020617'}
                      onChange={(e) => handleColorChange('backgroundColor', e.target.value)}
                      className="w-8 h-8 rounded-lg border border-gray-300 bg-white cursor-pointer p-0.5 shadow-xs"
                    />
                    <input
                      type="text"
                      value={activePreset.customColors?.backgroundColor || THEME_PRESETS[activePreset.theme]?.backgroundColor || '#020617'}
                      onChange={(e) => handleColorChange('backgroundColor', e.target.value)}
                      placeholder="#020617"
                      className="w-full px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-gray-900 text-xs font-mono focus:ring-2 focus:ring-green-500 focus:border-transparent placeholder:text-gray-400"
                    />
                  </div>
                </div>

                {/* Card Background Color */}
                <div>
                  <label className="block text-[11px] text-gray-600 mb-1 font-medium">Surface / Card Background</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={activePreset.customColors?.cardBackgroundColor || THEME_PRESETS[activePreset.theme]?.cardBackgroundColor || '#0f172a'}
                      onChange={(e) => handleColorChange('cardBackgroundColor', e.target.value)}
                      className="w-8 h-8 rounded-lg border border-gray-300 bg-white cursor-pointer p-0.5 shadow-xs"
                    />
                    <input
                      type="text"
                      value={activePreset.customColors?.cardBackgroundColor || THEME_PRESETS[activePreset.theme]?.cardBackgroundColor || '#0f172a'}
                      onChange={(e) => handleColorChange('cardBackgroundColor', e.target.value)}
                      placeholder="#0f172a"
                      className="w-full px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-gray-900 text-xs font-mono focus:ring-2 focus:ring-green-500 focus:border-transparent placeholder:text-gray-400"
                    />
                  </div>
                </div>

                {/* Text Color */}
                <div>
                  <label className="block text-[11px] text-gray-600 mb-1 font-medium">Primary Text Color</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={activePreset.customColors?.textColor || THEME_PRESETS[activePreset.theme]?.textColor || '#f8fafc'}
                      onChange={(e) => handleColorChange('textColor', e.target.value)}
                      className="w-8 h-8 rounded-lg border border-gray-300 bg-white cursor-pointer p-0.5 shadow-xs"
                    />
                    <input
                      type="text"
                      value={activePreset.customColors?.textColor || THEME_PRESETS[activePreset.theme]?.textColor || '#f8fafc'}
                      onChange={(e) => handleColorChange('textColor', e.target.value)}
                      placeholder="#f8fafc"
                      className="w-full px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-gray-900 text-xs font-mono focus:ring-2 focus:ring-green-500 focus:border-transparent placeholder:text-gray-400"
                    />
                  </div>
                </div>
              </div>

              {/* Border Radius */}
              <div>
                <label className="block text-[11px] text-gray-600 mb-1 font-medium">Border Roundness</label>
                <div className="flex space-x-2">
                  {(['none', 'sm', 'md', 'lg', 'full'] as BorderRadiusOption[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleColorChange('borderRadius', r)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium border cursor-pointer capitalize transition-all ${
                        (activePreset.customColors?.borderRadius || 'lg') === r
                          ? 'border-green-500 bg-green-50 text-green-800 font-semibold ring-1 ring-green-500'
                          : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Logo & Brand Identity */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
              <ImageIcon className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-gray-900">3. Logo & Brand Identity</h3>
          </div>

          {/* Logo URL */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500">
              Application Logo URL
            </label>
            <div className="flex items-center space-x-3">
              <div className="w-14 h-14 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                <BrandLogo logoUrl={logoUrl.trim() || undefined} name={application.name} size="sm" />
              </div>
              <div className="flex-1 space-y-1">
                <input
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://your-domain.com/assets/logo.png"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-gray-300 text-gray-900 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
                <p className="text-[11px] text-gray-500">
                  Direct HTTPS link or SVG/PNG data URI. Falls back to stylized initials if omitted.
                </p>
              </div>
            </div>
          </div>

          {/* Split Layout Showcase Panel Customization */}
          <div className="pt-3 border-t border-gray-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700">
                  Split Layout Showcase Content
                </label>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Applies to Split Left &amp; Split Right layouts below the app name and logo.
                </p>
              </div>

              {/* Mode Switcher */}
              <div className="flex rounded-lg bg-gray-100 p-0.5 border border-gray-200 text-xs">
                <button
                  type="button"
                  data-testid="branding-mode-structured"
                  onClick={() => setContentMode('structured')}
                  className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    contentMode === 'structured'
                      ? 'bg-white text-gray-900 font-semibold shadow-xs border border-gray-200/50'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <AlignLeft className="w-3 h-3" />
                  <span>Fields</span>
                </button>
                <button
                  type="button"
                  data-testid="branding-mode-markdown"
                  onClick={handleSwitchToMarkdown}
                  className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    contentMode === 'markdown'
                      ? 'bg-white text-gray-900 font-semibold shadow-xs border border-gray-200/50'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <FileText className="w-3 h-3" />
                  <span>Markdown</span>
                </button>
              </div>
            </div>

            {contentMode === 'structured' ? (
              <div className="space-y-3 pt-1">
                {/* Tagline */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-700 font-medium">Tagline / Headline</span>
                    <span className="text-[10px] text-gray-400">{tagline.length}/120</span>
                  </div>
                  <input
                    type="text"
                    maxLength={120}
                    data-testid="branding-tagline-input"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="e.g. Next-generation enterprise collaboration platform"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-gray-900 text-xs placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Subtext */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-700 font-medium">Subtext / Overview</span>
                    <span className="text-[10px] text-gray-400">{subtext.length}/1000</span>
                  </div>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    data-testid="branding-subtext-input"
                    value={subtext}
                    onChange={(e) => setSubtext(e.target.value)}
                    placeholder="e.g. Streamline authorization, automate role assignments, and safeguard mission-critical workflows with zero-trust access."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-gray-900 text-xs placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-y"
                  />
                </div>

                {/* Bullet Points */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-700 font-medium">Highlight Points (one per line)</span>
                    <span className="text-[10px] text-gray-400">
                      {parsedBulletPoints.length}/10 points
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    data-testid="branding-bullet-points-input"
                    value={bulletPointsText}
                    onChange={(e) => setBulletPointsText(e.target.value)}
                    placeholder={`Strict tenant isolation & token protection\nEnterprise single sign-on & multi-method auth\nAudited and encrypted session lifecycle`}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-gray-900 text-xs font-mono placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-y"
                  />
                  <p className="text-[10px] text-gray-500">
                    Each non-empty line becomes a bullet point with a brand-accented check icon.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-700 font-medium">
                    Showcase Markdown Content
                  </span>
                  <button
                    type="button"
                    onClick={handleGenerateMarkdown}
                    className="text-[10px] text-green-600 hover:text-green-700 font-semibold cursor-pointer"
                  >
                    Sync from Fields
                  </button>
                </div>
                <textarea
                  rows={6}
                  maxLength={5000}
                  data-testid="branding-markdown-input"
                  value={showcaseMarkdown}
                  onChange={(e) => setShowcaseMarkdown(e.target.value)}
                  placeholder={`# Your Custom Heading\n\nEnter custom description or subtext here.\n\n- Feature highlight 1\n- Feature highlight 2\n- Support for [Documentation](https://docs.example.com)`}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-gray-300 text-gray-900 text-xs font-mono placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-y"
                />
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-gray-500">
                  <span className="text-gray-600 font-medium">Supported:</span>
                  <code className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 text-gray-700"># Heading</code>
                  <code className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 text-gray-700">## Subheading</code>
                  <code className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 text-gray-700">- Bullet</code>
                  <code className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 text-gray-700">**Bold**</code>
                  <code className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 text-gray-700">[Link](url)</code>
                </div>
              </div>
            )}
          </div>

          {/* Architecture / Responsiveness Notice */}
          <div className="p-4 rounded-xl bg-green-50/50 border border-green-200/80 text-xs text-green-800 space-y-1">
            <p className="font-semibold text-green-900">Unified Authorization Architecture</p>
            <p className="leading-relaxed text-green-800">
              Every branding rule and theme configured here applies uniformly across OAuth 2.0 authorization, OpenID Connect flows, and hosted logins.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Section: Live Interactive Preview (Full Width with Laptop & Phone Aspect Ratio) */}
      <div className="space-y-4 pt-4 border-t border-gray-200">
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-green-500/10 text-green-600 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-gray-900 font-bold text-sm">Live Interactive Preview</span>
                <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200 text-[10px] font-mono">
                  {previewDevice === 'desktop' ? 'Laptop 16:10' : 'Phone 9:19.5'}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Preview your hosted login experience with responsive device viewports.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Theme Preset Switcher for live preview */}
            <div className="flex items-center space-x-1.5 bg-gray-50 p-1 border border-gray-200 rounded-lg text-xs">
              <span className="text-[11px] text-gray-500 pl-1 font-medium">Theme:</span>
              <select
                value={previewThemePresetId}
                onChange={(e) => setPreviewThemePresetId(e.target.value)}
                data-testid="preview-theme-selector"
                className="bg-white border border-gray-300 text-gray-900 text-xs px-2 py-1 rounded-md focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer shadow-xs"
              >
                {themesList.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.id === defaultThemeId ? '(Default)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Auth Mode switcher for preview */}
            <div className="flex rounded-lg bg-gray-100 p-1 border border-gray-200 text-xs">
              <button
                type="button"
                onClick={() => setPreviewAuthMode('signin')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  previewAuthMode === 'signin' ? 'bg-white text-gray-900 font-semibold shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setPreviewAuthMode('signup')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  previewAuthMode === 'signup' ? 'bg-white text-gray-900 font-semibold shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Device viewport toggle with Laptop (16:10) & Phone (9:19.5) */}
            <div className="flex rounded-lg bg-gray-100 p-1 border border-gray-200 text-xs">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  previewDevice === 'desktop' ? 'bg-white text-gray-900 font-semibold shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
                title="Laptop (16:10 Aspect Ratio)"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Laptop (16:10)</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  previewDevice === 'mobile' ? 'bg-white text-gray-900 font-semibold shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
                title="Phone (9:19.5 Aspect Ratio)"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Phone (9:19.5)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Device Viewport Preview Container */}
        <div className="p-4 sm:p-8 rounded-2xl bg-gray-100/70 border border-gray-200 overflow-hidden flex items-center justify-center shadow-inner">
          {previewDevice === 'desktop' ? (
            /* Laptop Frame with 16:10 Aspect Ratio */
            <div className="max-w-5xl mx-auto w-full transition-all duration-300">
              {/* Laptop Top Bezel / Window Header */}
              <div className="bg-gray-200/90 rounded-t-2xl border-t border-x border-gray-300 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-3 h-3 rounded-full bg-red-400 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" />
                  <span className="text-[11px] text-gray-500 font-mono ml-2 hidden sm:inline">
                    Laptop Display &bull; 16:10 Ratio
                  </span>
                </div>
                <div className="flex-1 max-w-md mx-4">
                  <div className="bg-white border border-gray-300 rounded-lg px-3 py-1 text-center text-xs font-mono text-gray-600 truncate shadow-xs">
                    https://auth.alethia.io/oauth/authorize?client_id={application.clientId}&theme={previewThemePresetId}
                  </div>
                </div>
                <div className="text-[11px] text-gray-500 font-medium">
                  16:10
                </div>
              </div>

              {/* Laptop Screen Body with 16:10 Aspect Ratio */}
              <div className="border-b border-x border-gray-300 bg-white overflow-hidden shadow-2xl rounded-b-2xl">
                <div className="w-full aspect-[16/10] overflow-y-auto">
                  <HostedLoginRenderer
                    config={mockConfig}
                    themeParam={previewThemePresetId}
                    previewBrandingOverride={liveBranding}
                    authMode={previewAuthMode}
                    setAuthMode={setPreviewAuthMode}
                    firstName={previewFirstName}
                    setFirstName={setPreviewFirstName}
                    lastName={previewLastName}
                    setLastName={setPreviewLastName}
                    email={previewEmail}
                    setEmail={setPreviewEmail}
                    password={previewPassword}
                    setPassword={setPreviewPassword}
                    confirmPassword={previewConfirmPassword}
                    setConfirmPassword={setPreviewConfirmPassword}
                    invitationToken=""
                    setInvitationToken={() => {}}
                    isAuthorizing={false}
                    errorMessage={null}
                    errorType="GENERIC"
                    handlePasswordSubmit={(e) => e.preventDefault()}
                    handleSocialLogin={() => {}}
                    onCancel={() => {}}
                    submitButtonText={previewAuthMode === 'signup' ? 'Create Account & Authorize' : 'Sign in & Authorize'}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Smartphone Frame with 9:19.5 Aspect Ratio */
            <div className="max-w-[360px] mx-auto w-full transition-all duration-300 py-4">
              <div className="relative rounded-[2.5rem] border-[8px] border-gray-900 bg-white shadow-2xl overflow-hidden ring-1 ring-gray-300">

                {/* Phone Screen Body with 9:19.5 Aspect Ratio */}
                <div className="w-full aspect-[9/19.5] overflow-y-auto">
                  <HostedLoginRenderer
                    config={mockConfig}
                    themeParam={previewThemePresetId}
                    previewBrandingOverride={liveBranding}
                    forceMobileLayout={true}
                    authMode={previewAuthMode}
                    setAuthMode={setPreviewAuthMode}
                    firstName={previewFirstName}
                    setFirstName={setPreviewFirstName}
                    lastName={previewLastName}
                    setLastName={setPreviewLastName}
                    email={previewEmail}
                    setEmail={setPreviewEmail}
                    password={previewPassword}
                    setPassword={setPreviewPassword}
                    confirmPassword={previewConfirmPassword}
                    setConfirmPassword={setPreviewConfirmPassword}
                    invitationToken=""
                    setInvitationToken={() => {}}
                    isAuthorizing={false}
                    errorMessage={null}
                    errorType="GENERIC"
                    handlePasswordSubmit={(e) => e.preventDefault()}
                    handleSocialLogin={() => {}}
                    onCancel={() => {}}
                    submitButtonText={previewAuthMode === 'signup' ? 'Create Account & Authorize' : 'Sign in & Authorize'}
                  />
                </div>
              </div>
              <p className="text-center text-xs text-gray-500 mt-2 font-mono">Smartphone Display &bull; 9:19.5 Ratio</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

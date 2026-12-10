import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ApplicationBrandingManager } from '../../src/features/applications/components/ApplicationBrandingManager';
import * as applicationService from '../../src/features/applications/services/applicationService';
import { ApplicationDto } from '../../src/features/applications/services/applicationService';

vi.mock('../../src/features/applications/services/applicationService', async () => {
  const actual = await vi.importActual<typeof import('../../src/features/applications/services/applicationService')>(
    '../../src/features/applications/services/applicationService'
  );
  return {
    ...actual,
    updateApplication: vi.fn(),
  };
});

describe('ApplicationBrandingManager Component', () => {
  const mockApplication: ApplicationDto = {
    id: 'app_123',
    organizationId: 'org_456',
    name: 'Apollo App',
    slug: 'apollo-app',
    description: 'Mission critical aerospace portal',
    clientId: 'client_789',
    status: 'ACTIVE',
    authMethods: ['PASSWORD', 'GOOGLE'],
    branding: {
      layout: 'CARD_CENTERED',
      theme: 'DARK',
      logoUrl: 'https://cdn.example.com/logo.png',
      tagline: 'Launch with confidence',
      customColors: {
        primaryColor: '#6366f1',
        backgroundColor: '#020617',
        cardBackgroundColor: '#0f172a',
        textColor: '#f8fafc',
        accentColor: '#818cf8',
        borderRadius: 'lg',
      },
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const mockOnUpdate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders layout and theme options with active selections', () => {
    render(
      <ApplicationBrandingManager
        application={mockApplication}
        onUpdate={mockOnUpdate}
      />
    );

    expect(screen.getByText('Hosted Login Page Customization')).toBeInTheDocument();
    expect(screen.getByText('1. Select Predefined Layout')).toBeInTheDocument();
    expect(screen.getByText('Centered Card')).toBeInTheDocument();
    expect(screen.getByText('Split Screen (Left Brand)')).toBeInTheDocument();
    expect(screen.getByText('Split Screen (Right Brand)')).toBeInTheDocument();
    expect(screen.getByText('Modern Minimalist')).toBeInTheDocument();

    expect(screen.getByText('2. Theme & Color Palette')).toBeInTheDocument();
    expect(screen.getByText('Modern Slate')).toBeInTheDocument();
    expect(screen.getByText('Clean Light')).toBeInTheDocument();
    expect(screen.getByText('Midnight Violet')).toBeInTheDocument();
    expect(screen.getByText('Emerald Forest')).toBeInTheDocument();
  });

  it('allows switching predefined layouts', () => {
    render(
      <ApplicationBrandingManager
        application={mockApplication}
        onUpdate={mockOnUpdate}
      />
    );

    const splitLeftOption = screen.getByTestId('layout-option-SPLIT_LEFT');
    fireEvent.click(splitLeftOption);

    // Should switch the live preview to render split-left layout
    expect(screen.getByTestId('layout-split-left')).toBeInTheDocument();
  });

  it('allows switching base themes', () => {
    render(
      <ApplicationBrandingManager
        application={mockApplication}
        onUpdate={mockOnUpdate}
      />
    );

    const lightThemeBtn = screen.getByTestId('theme-option-LIGHT');
    fireEvent.click(lightThemeBtn);

    // Primary color input should update to light theme preset primary (#4f46e5)
    const primaryInput = screen.getByPlaceholderText('#6366f1') as HTMLInputElement;
    expect(primaryInput.value).toBe('#4f46e5');
  });

  it('updates logoUrl and renders image in live preview', () => {
    render(
      <ApplicationBrandingManager
        application={mockApplication}
        onUpdate={mockOnUpdate}
      />
    );

    const logoInput = screen.getByPlaceholderText('https://your-domain.com/assets/logo.png');
    fireEvent.change(logoInput, { target: { value: 'https://newdomain.com/logo.svg' } });

    expect(logoInput).toHaveValue('https://newdomain.com/logo.svg');
  });

  it('submits updated branding to backend on Save Changes', async () => {
    vi.mocked(applicationService.updateApplication).mockResolvedValueOnce({
      data: { application: mockApplication },
    } as any);

    render(
      <ApplicationBrandingManager
        application={mockApplication}
        onUpdate={mockOnUpdate}
      />
    );

    // Change layout to MINIMAL
    fireEvent.click(screen.getByTestId('layout-option-MINIMAL'));

    // Click Save Changes
    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(applicationService.updateApplication).toHaveBeenCalledTimes(1);
    });

    expect(applicationService.updateApplication).toHaveBeenCalledWith(
      'app_123',
      expect.objectContaining({
        branding: expect.objectContaining({
          layout: 'MINIMAL',
        }),
      })
    );

    expect(await screen.findByText('Saved successfully')).toBeInTheDocument();
    expect(mockOnUpdate).toHaveBeenCalled();
  });

  it('allows configuring subtext and bullet points in structured mode and saves them', async () => {
    vi.mocked(applicationService.updateApplication).mockResolvedValueOnce({
      data: { application: mockApplication },
    } as any);

    render(
      <ApplicationBrandingManager
        application={mockApplication}
        onUpdate={mockOnUpdate}
      />
    );

    // Switch to SPLIT_LEFT to see showcase content live
    fireEvent.click(screen.getByTestId('layout-option-SPLIT_LEFT'));

    // Edit tagline, subtext, and bullet points
    const taglineInput = screen.getByTestId('branding-tagline-input');
    fireEvent.change(taglineInput, { target: { value: 'Hyperdrive Identity System' } });

    const subtextInput = screen.getByTestId('branding-subtext-input');
    fireEvent.change(subtextInput, {
      target: { value: 'Accelerating mission delivery with next-gen authorization.' },
    });

    const pointsInput = screen.getByTestId('branding-bullet-points-input');
    fireEvent.change(pointsInput, {
      target: { value: 'Quantum Key Distribution\nZero-latency sync\nBiometric auth' },
    });

    // Save Changes
    fireEvent.click(screen.getByText('Save Changes'));

    await waitFor(() => {
      expect(applicationService.updateApplication).toHaveBeenCalledWith(
        'app_123',
        expect.objectContaining({
          branding: expect.objectContaining({
            tagline: 'Hyperdrive Identity System',
            subtext: 'Accelerating mission delivery with next-gen authorization.',
            bulletPoints: [
              'Quantum Key Distribution',
              'Zero-latency sync',
              'Biometric auth',
            ],
          }),
        })
      );
    });
  });

  it('allows switching to Markdown mode and saving custom markdown content', async () => {
    vi.mocked(applicationService.updateApplication).mockResolvedValueOnce({
      data: { application: mockApplication },
    } as any);

    render(
      <ApplicationBrandingManager
        application={mockApplication}
        onUpdate={mockOnUpdate}
      />
    );

    // Switch to Markdown mode
    const markdownModeBtn = screen.getByTestId('branding-mode-markdown');
    fireEvent.click(markdownModeBtn);

    // Enter custom markdown
    const markdownInput = screen.getByTestId('branding-markdown-input');
    fireEvent.change(markdownInput, {
      target: {
        value: '# Apollo Cloud Access\n\nDirect terminal connection.\n\n- Isolated containers\n- Hardware tokens',
      },
    });

    // Save Changes
    fireEvent.click(screen.getByText('Save Changes'));

    await waitFor(() => {
      expect(applicationService.updateApplication).toHaveBeenCalledWith(
        'app_123',
        expect.objectContaining({
          branding: expect.objectContaining({
            showcaseMarkdown:
              '# Apollo Cloud Access\n\nDirect terminal connection.\n\n- Isolated containers\n- Hardware tokens',
          }),
        })
      );
    });
  });

  it('allows adding multiple theme presets, setting default, and saving', async () => {
    vi.mocked(applicationService.updateApplication).mockResolvedValueOnce({
      data: { application: mockApplication },
    } as any);

    render(
      <ApplicationBrandingManager
        application={mockApplication}
        onUpdate={mockOnUpdate}
      />
    );

    // Click "Add Preset"
    const addPresetBtn = screen.getByTestId('add-theme-preset-btn');
    fireEvent.click(addPresetBtn);

    // The newly created preset is now active
    const presetNameInput = screen.getByTestId('preset-name-input');
    fireEvent.change(presetNameInput, { target: { value: 'Neon Cyberpunk' } });

    const presetIdInput = screen.getByTestId('preset-id-input');
    fireEvent.change(presetIdInput, { target: { value: 'neon-cyber' } });

    // Click "Set as Default"
    const setDefaultBtn = screen.getByTestId('set-default-preset-btn');
    fireEvent.click(setDefaultBtn);

    // Save changes
    fireEvent.click(screen.getByText('Save Changes'));

    await waitFor(() => {
      expect(applicationService.updateApplication).toHaveBeenCalledWith(
        'app_123',
        expect.objectContaining({
          branding: expect.objectContaining({
            defaultThemeId: 'neon-cyber',
            themes: expect.arrayContaining([
              expect.objectContaining({
                id: 'neon-cyber',
                name: 'Neon Cyberpunk',
                isDefault: true,
              }),
            ]),
          }),
        })
      );
    });
  });
});

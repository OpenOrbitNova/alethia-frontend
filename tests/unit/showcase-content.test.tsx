import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ShowcaseContent } from '../../src/features/oauth/components/ShowcaseContent';

describe('ShowcaseContent Component', () => {
  it('renders structured tagline, subtext, and bullet points', () => {
    render(
      <ShowcaseContent
        tagline="Custom Split Tagline"
        subtext="Custom brand subtext description paragraph"
        bulletPoints={[
          'Fast single sign-on experience',
          'Strict cryptographic token validation',
          'Automated session revocation',
        ]}
        primaryColor="#6366f1"
        textColor="#ffffff"
        isDark={true}
      />
    );

    expect(screen.getByText('Custom Split Tagline')).toBeInTheDocument();
    expect(screen.getByText('Custom brand subtext description paragraph')).toBeInTheDocument();
    expect(screen.getByText('Fast single sign-on experience')).toBeInTheDocument();
    expect(screen.getByText('Strict cryptographic token validation')).toBeInTheDocument();
    expect(screen.getByText('Automated session revocation')).toBeInTheDocument();
  });

  it('renders rich markdown content when showcaseMarkdown is provided', () => {
    const markdown = `# Welcome to Apollo Portal

Enterprise-ready identity with **zero-trust** architecture.

- High availability distributed clusters
- Seamless federated [OAuth Docs](https://docs.example.com)
- Built-in audit logging

### Additional Compliance
SOC2 Type II certified.`;

    render(
      <ShowcaseContent
        showcaseMarkdown={markdown}
        primaryColor="#6366f1"
        textColor="#ffffff"
        isDark={true}
      />
    );

    // H1 Heading
    expect(screen.getByRole('heading', { level: 2, name: 'Welcome to Apollo Portal' })).toBeInTheDocument();

    // Bold text inside paragraph
    expect(screen.getByText('zero-trust')).toBeInTheDocument();

    // Bullet points
    expect(screen.getByText('High availability distributed clusters')).toBeInTheDocument();

    // Link
    const link = screen.getByRole('link', { name: 'OAuth Docs' });
    expect(link).toHaveAttribute('href', 'https://docs.example.com');

    // H3 Heading (rendered as h4 in ShowcaseContent)
    expect(screen.getByText('Additional Compliance')).toBeInTheDocument();
    expect(screen.getByText('SOC2 Type II certified.')).toBeInTheDocument();
  });

  it('falls back to default points and fallbackDescription when no custom content is provided', () => {
    render(
      <ShowcaseContent
        fallbackDescription="Default app description"
        primaryColor="#6366f1"
        textColor="#ffffff"
        isDark={true}
      />
    );

    expect(screen.getByText('Seamless identity & access orchestration')).toBeInTheDocument();
    expect(screen.getByText('Default app description')).toBeInTheDocument();
    expect(screen.getByText('Strict tenant isolation & token protection')).toBeInTheDocument();
  });
});


import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { CvPreview } = await import('./cv-preview');

const baseContent = {
  summary: 'Frontend engineer with 3y React experience',
  experience: [
    {
      company: 'Acme',
      title: 'Frontend Engineer',
      location: 'Jakarta',
      start: '2022-01',
      end: '2023-01',
      bullets: ['Built X', 'Improved Y'],
    },
  ],
  skills: ['React', 'TypeScript'],
};

const baseProfile = {
  userId: '11111111-1111-4111-8111-111111111111',
  fullName: 'Budi Santoso',
  headline: 'Frontend Engineer',
  summary: '',
  experience: [],
  education: [{ school: 'Universitas Indonesia', degree: 'BSc Computer Science', start: '2015', end: '2019' }],
  skills: [],
  contact: { email: 'budi@example.com', phone: '+62 812', location: 'Jakarta', links: [] },
  updatedAt: new Date(),
};

const renderPreview = (overrides: Record<string, unknown> = {}) =>
  render(
    <CvPreview
      profile={baseProfile as never}
      value={baseContent}
      onChange={vi.fn()}
      onProfileChange={vi.fn()}
      {...overrides}
    />
  );

describe('CvPreview', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders profile header, summary, experience, education, and skills', () => {
    renderPreview();

    expect(screen.getByLabelText(/nama lengkap/i)).toHaveValue('Budi Santoso');
    expect(screen.getByLabelText(/judul profesional/i)).toHaveValue('Frontend Engineer');
    expect(screen.getByLabelText(/^email$/i)).toHaveValue('budi@example.com');
    expect(screen.getByLabelText(/ringkasan/i)).toHaveValue(baseContent.summary);
    expect(screen.getByLabelText(/jabatan 1/i)).toHaveValue('Frontend Engineer');
    expect(screen.getByLabelText(/poin 1 pengalaman 1/i)).toHaveValue('Built X');
    expect(screen.getByLabelText(/poin 1 pengalaman 1/i).tagName).toBe('TEXTAREA');
    expect(screen.getByLabelText(/gelar 1/i)).toHaveValue('BSc Computer Science');
    expect(screen.getByLabelText('Skill 1')).toHaveValue('React');
  });

  it('adds a bullet to an experience entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    renderPreview({ onChange });

    await user.click(screen.getAllByRole('button', { name: /add bullet/i })[0]);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        experience: expect.arrayContaining([expect.objectContaining({ bullets: ['Built X', 'Improved Y', ''] })]),
      })
    );
  });

  it('removes a skill entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    renderPreview({ onChange });

    await user.click(screen.getByRole('button', { name: /hapus skill 1/i }));

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ skills: ['TypeScript'] }));
  });

  it('adds an experience entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    renderPreview({ onChange });

    await user.click(screen.getByRole('button', { name: /add experience/i }));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        experience: [...baseContent.experience, { company: '', title: '', location: '', start: '', bullets: [] }],
      })
    );
  });

  it('updates profile contact email', async () => {
    const user = userEvent.setup();
    const onProfileChange = vi.fn();

    renderPreview({ onProfileChange });

    const email = screen.getByLabelText(/^email$/i);

    await user.type(email, 'X');

    expect(onProfileChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ contact: expect.objectContaining({ email: 'budi@example.comX' }) })
    );
  });

  const withLinks = (links: unknown) => ({ ...baseProfile, contact: { ...baseProfile.contact, links } });

  it('renders link anchors in the print contact line', () => {
    renderPreview({
      profile: withLinks([
        { link: 'https://github.com/budi', label: 'GitHub' },
        { link: 'https://budi.dev', label: 'Portfolio' },
      ]),
    });

    const print = screen.getByTestId('cv-contact-print');
    const anchors = print.querySelectorAll('a');

    expect(anchors).toHaveLength(2);
    expect(anchors[0]).toHaveTextContent('GitHub');
    expect(anchors[0]).toHaveAttribute('href', 'https://github.com/budi');
    expect(anchors[0]).toHaveAttribute('target', '_blank');
    expect(anchors[0]).toHaveAttribute('rel', 'noopener noreferrer');
    expect(print).toHaveTextContent('budi@example.com');
  });

  it('omits unsafe-scheme and label-less links from the print line', () => {
    renderPreview({
      profile: withLinks([
        { link: 'javascript:alert(1)', label: 'Evil' },
        { link: 'https://budi.dev', label: '' },
      ]),
    });

    expect(screen.getByTestId('cv-contact-print').querySelectorAll('a')).toHaveLength(0);
  });

  it('renders no anchors and no empty print container when there is no contact', () => {
    renderPreview({ profile: { ...baseProfile, contact: {} } });

    expect(screen.queryByTestId('cv-contact-print')).toBeNull();
  });

  it('shows legacy string links as label + url inputs', () => {
    renderPreview({ profile: withLinks(['https://www.github.com/budi']) });

    expect(screen.getByLabelText(/label tautan 1/i)).toHaveValue('github.com');
    expect(screen.getByLabelText(/url tautan 1/i)).toHaveValue('https://www.github.com/budi');
  });

  it('edits link label and url', async () => {
    const user = userEvent.setup();
    const onProfileChange = vi.fn();

    renderPreview({ profile: withLinks([{ link: 'https://a.dev', label: 'A' }]), onProfileChange });

    await user.type(screen.getByLabelText(/label tautan 1/i), 'X');

    expect(onProfileChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        contact: expect.objectContaining({ links: [{ link: 'https://a.dev', label: 'AX' }] }),
      })
    );
  });

  it('adds up to 3 links and removes one', async () => {
    const user = userEvent.setup();
    const onProfileChange = vi.fn();

    renderPreview({
      profile: withLinks([
        { link: 'https://a.dev', label: 'A' },
        { link: 'https://b.dev', label: 'B' },
      ]),
      onProfileChange,
    });

    await user.click(screen.getByRole('button', { name: /^link$/i }));

    expect(onProfileChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        contact: expect.objectContaining({
          links: [
            { link: 'https://a.dev', label: 'A' },
            { link: 'https://b.dev', label: 'B' },
            { link: '', label: '' },
          ],
        }),
      })
    );

    await user.click(screen.getByRole('button', { name: /hapus tautan 1/i }));

    expect(onProfileChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        contact: expect.objectContaining({ links: [{ link: 'https://b.dev', label: 'B' }] }),
      })
    );
  });

  it('hides the add-link button at 3 links', () => {
    renderPreview({
      profile: withLinks([
        { link: 'https://a.dev', label: 'A' },
        { link: 'https://b.dev', label: 'B' },
        { link: 'https://c.dev', label: 'C' },
      ]),
    });

    expect(screen.queryByRole('button', { name: /^link$/i })).toBeNull();
  });
});

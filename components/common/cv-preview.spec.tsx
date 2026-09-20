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
});

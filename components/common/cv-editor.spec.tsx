import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { CvEditor } = await import('./cv-editor');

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

describe('CvEditor', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders summary, skills, and experience', () => {
    render(<CvEditor value={baseContent} onSave={vi.fn()} />);

    expect(screen.getByLabelText(/ringkasan/i)).toHaveValue(baseContent.summary);
    expect(screen.getByLabelText(/skills/i)).toHaveValue('React, TypeScript');
    expect(screen.getByDisplayValue('Acme')).toBeDefined();
    expect(screen.getByDisplayValue('Frontend Engineer')).toBeDefined();
    expect(screen.getByText(/built x/i)).toBeDefined();
  });

  it('calls onSave with updated content when save clicked', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(<CvEditor value={baseContent} onSave={onSave} />);

    const summary = screen.getByLabelText(/ringkasan/i);
    await user.clear(summary);
    await user.type(summary, 'Updated summary');

    await user.click(screen.getByRole('button', { name: /simpan/i }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ summary: 'Updated summary' }));
  });

  it('shows validation error when summary empty', async () => {
    const onSave = vi.fn();
    const user = userEvent.setup();

    render(<CvEditor value={baseContent} onSave={onSave} />);

    const summary = screen.getByLabelText(/ringkasan/i);
    await user.clear(summary);

    await user.click(screen.getByRole('button', { name: /simpan/i }));

    expect(await screen.findByText(/summary is required|ringkasan wajib/i)).toBeDefined();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('disables save button when isSaving', () => {
    render(<CvEditor value={baseContent} onSave={vi.fn()} isSaving />);

    expect((screen.getByRole('button', { name: /menyimpan|simp/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('handles skills as comma-separated input', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(<CvEditor value={baseContent} onSave={onSave} />);

    const skills = screen.getByLabelText(/skills/i);
    await user.clear(skills);
    await user.type(skills, 'React, Next.js, Tailwind');

    await user.click(screen.getByRole('button', { name: /simpan/i }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ skills: ['React', 'Next.js', 'Tailwind'] }));
  });

  it('renders empty state when no experience', () => {
    render(<CvEditor value={{ summary: 'Hi', experience: [], skills: [] }} onSave={vi.fn()} />);

    expect(screen.getByText(/belum ada pengalaman/i)).toBeDefined();
  });
});

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Input } from '~/components/ui/input';
import { buttonVariants } from '~/components/ui/button';
import { cn } from '~/utils/css';

export const LandingHero = () => {
  const [jobLink, setJobLink] = useState('');

  return (
    <section data-testid="landing-hero" className="mx-auto w-full max-w-6xl px-4 pt-16 pb-12 md:px-6 md:pt-24">
      <div className="flex flex-col items-center gap-6 text-center">
        <p
          data-testid="landing-hero-eyebrow"
          className="text-info text-sm font-medium tracking-[0.06px] uppercase"
        >
          Buat CV tailored per lowongan
        </p>

        <h1 className="max-w-3xl text-[clamp(54px,6vw,80px)] leading-none font-medium tracking-[-0.035em] text-balance">
          Bikin CV yang cocok sama lowongan{' '}
          <em className="from-info to-chart-4 bg-linear-to-br bg-clip-text text-transparent not-italic">
            tanpa nulis ulang
          </em>
        </h1>

        <p className="text-muted-foreground max-w-xl text-base leading-relaxed md:text-lg">
          Isi profil sekali, tempel link lowongan, langsung jadi CV yang match requirement. Download PDF gratis.
        </p>

        <div className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
          <Input
            value={jobLink}
            onChange={(event) => setJobLink(event.target.value)}
            placeholder="Tempel link lowongan di sini…"
            aria-label="Link lowongan"
            className="flex-1"
          />

          <Link
            href="/signin"
            data-testid="landing-hero-cta"
            className={cn(buttonVariants({ size: 'lg' }), 'bg-info text-info-foreground hover:bg-info/90')}
          >
            Buat CV Tailored
          </Link>
        </div>

        <p className="text-muted-foreground text-sm">
          1 profil jadi banyak versi CV • Download PDF gratis • Mulai dalam hitungan menit
        </p>
      </div>
    </section>
  );
};

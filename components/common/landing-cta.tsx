import Link from 'next/link';
import { buttonVariants } from '~/components/ui/button';
import { cn } from '~/utils/css';

export const LandingCta = () => {
  return (
    <section data-testid="landing-cta" className="mx-auto w-full max-w-6xl px-4 py-14 md:px-6 md:py-18">
      <div className="bg-primary flex flex-col items-center gap-5 rounded-4xl px-6 py-12 text-center md:py-16">
        <h2 className="text-primary-foreground font-heading max-w-xl text-2xl font-bold tracking-tight text-balance md:text-[44.15px] md:leading-[50.47px]">
          Lamar kerja berikutnya pakai CV yang beneran match
        </h2>

        <p className="text-primary-foreground/70 max-w-md text-sm leading-relaxed md:text-base">
          Daftar gratis pakai Google, isi profil sekali, generate CV tailored pertama kamu hari ini.
        </p>

        <Link
          href="/signin"
          data-testid="landing-cta-button"
          className={cn(
            buttonVariants({ size: 'lg' }),
            'bg-card text-foreground hover:bg-secondary hover:border-[#8fb8f6]'
          )}
        >
          Buat CV Tailored Gratis
        </Link>
      </div>
    </section>
  );
};

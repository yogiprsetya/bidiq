import Link from 'next/link';
import { Logo } from '~/components/common/logo';
import { buttonVariants } from '~/components/ui/button';

export const LandingCta = () => {
  return (
    <section data-testid="landing-cta" className="mx-auto w-full max-w-6xl px-4 py-14 md:px-9 md:py-18">
      <div className="bg-primary rounded-panel flex flex-col items-center gap-5 px-6 py-12 text-center md:py-16">
        <Logo variant="inverse" className="h-10" />

        <h2 className="text-primary-foreground max-w-xl text-2xl font-bold tracking-tight text-balance md:text-4xl">
          Lamar kerja berikutnya pakai CV yang{' '}
          <span className="underline decoration-2 underline-offset-4">beneran match</span>
        </h2>

        <p className="text-primary-foreground max-w-md text-sm leading-relaxed md:text-base">
          Daftar gratis pakai Google, isi profil sekali, generate CV tailored pertama kamu hari ini.
        </p>

        <Link
          href="/signin"
          data-testid="landing-cta-button"
          className={buttonVariants({ variant: 'secondary', size: 'lg' })}
        >
          Buat CV Tailored Gratis
        </Link>
      </div>
    </section>
  );
};

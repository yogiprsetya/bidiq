import Link from 'next/link';
import { buttonVariants } from '~/components/ui/button';

// The three steps the product actually performs, in order. Rendered as a plain
// line so the hero states the flow without pretending to be an input.
const FLOW = ['Isi profil', 'Tempel lowongan', 'Download PDF'] as const;

export const LandingHero = () => {
  return (
    <section data-testid="landing-hero" className="mx-auto w-full max-w-6xl px-4 pt-16 pb-12 md:px-9 md:pt-24">
      <div className="flex flex-col items-center gap-6 text-center">
        <h1 className="max-w-4xl text-[clamp(44px,6vw,81.92px)] leading-[1.05] font-bold tracking-normal text-balance">
          Bikin CV yang <span className="text-primary">cocok sama lowongan</span> tanpa nulis ulang
        </h1>

        <p className="text-muted-foreground max-w-xl text-base leading-relaxed md:text-lg">
          Isi profil sekali, tempel link lowongan, langsung jadi CV yang match requirement. Download PDF gratis.
        </p>

        <Link href="/signin" data-testid="landing-hero-cta" className={buttonVariants({ size: 'lg' })}>
          Buat CV Tailored
        </Link>

        <ol className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm">
          {FLOW.map((step, index) => (
            <li key={step} className="flex items-center gap-3">
              {index > 0 ? (
                <span aria-hidden="true" className="select-none">
                  ·
                </span>
              ) : null}

              {step}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

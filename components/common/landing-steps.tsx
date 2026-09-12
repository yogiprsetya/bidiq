const STEPS = [
  {
    index: '1',
    title: 'Isi profil sekali',
    description: 'Upload CV lama biar keisi otomatis, atau isi manual lewat form. Cukup sekali.',
  },
  {
    index: '2',
    title: 'Tempel lowongan',
    description: 'Masukin judul job, company, dan requirement. Sistem generate CV yang match.',
  },
  {
    index: '3',
    title: 'Download PDF gratis',
    description: 'Edit dulu kalau perlu, terus download PDF. Download ulang kapan aja, gratis.',
  },
] as const;

export const LandingSteps = () => {
  return (
    <section data-testid="landing-steps" className="bg-muted w-full">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 md:px-6 md:py-18">
        <div className="mb-8 flex flex-col items-start gap-3 text-left">
          <p className="text-primary text-sm font-bold tracking-[0.06px] uppercase">Cara kerja</p>

          <h2 className="font-heading max-w-xl text-2xl font-bold tracking-tight md:text-[44.15px] md:leading-[50.47px]">
            Dari profil ke CV siap lamar dalam 3 langkah
          </h2>
        </div>

        <ol className="divide-border divide-y">
          {STEPS.map((step) => (
            <li
              key={step.index}
              data-testid={`landing-step-${step.index}`}
              className="grid gap-2 py-6 md:grid-cols-[72px_240px_1fr] md:items-baseline md:gap-6"
            >
              <span
                aria-hidden="true"
                className="text-foreground/25 font-heading text-4xl font-bold tracking-tight"
              >
                {step.index.padStart(2, '0')}
              </span>

              <h3 className="font-heading text-2xl font-bold">{step.title}</h3>

              <p className="text-muted-foreground text-sm leading-relaxed md:text-base">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

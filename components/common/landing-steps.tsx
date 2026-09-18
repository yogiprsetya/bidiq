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
      {/* Two columns so this section reads differently from the centred hero:
          the claim holds the left edge, the sequence does the work on the right. */}
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-16 md:px-9 md:py-18">
        <h2 className="max-w-md text-2xl font-bold tracking-tight text-balance md:text-4xl">
          Dari profil ke CV siap lamar dalam 3 langkah
        </h2>

        <ol className="divide-border divide-y">
          {STEPS.map((step) => (
            <li
              key={step.index}
              data-testid={`landing-step-${step.index}`}
              className="grid gap-1 py-6 md:grid-cols-[64px_minmax(0,1fr)] md:gap-6"
            >
              <span aria-hidden="true" className="text-primary text-2xl font-bold tabular-nums">
                {step.index.padStart(2, '0')}
              </span>

              <div className="flex flex-col gap-1">
                <h3 className="text-xl font-bold">{step.title}</h3>

                <p className="text-muted-foreground text-sm leading-relaxed md:text-base">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

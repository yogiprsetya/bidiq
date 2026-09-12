import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { buttonVariants } from '~/components/ui/button';
import { cn } from '~/utils/css';

export const LandingPricing = () => {
  return (
    <section data-testid="landing-pricing" className="mx-auto w-full max-w-6xl px-4 py-12 md:px-6">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <p className="text-info text-sm font-medium tracking-[0.06px] uppercase">Harga</p>

        <h2 className="max-w-xl text-2xl font-normal tracking-tight text-balance md:text-4xl">
          Bayar cuma pas generate, download selalu gratis
        </h2>

        <p className="text-muted-foreground max-w-xl text-sm md:text-base">
          1 generate = 1 credit. Generate ulang kena 1 credit lagi. Download dan download ulang PDF nggak motong
          credit.
        </p>
      </div>

      <div className="mx-auto max-w-md">
        <Card data-testid="landing-pricing-card" className="gap-6 py-8">
          <CardHeader className="items-center text-center">
            <p className="text-info text-sm font-medium tracking-[0.06px] uppercase">Paket Hemat</p>

            <CardTitle className="text-5xl font-light tracking-tight">Rp25.000</CardTitle>

            <CardDescription>5 credit • bayar via QRIS</CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col items-center gap-6">
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-3">
                <span aria-hidden="true" className="bg-info size-1.5 shrink-0 rounded-full" />

                <span>5x generate CV tailored</span>
              </li>

              <li className="flex items-center gap-3">
                <span aria-hidden="true" className="bg-info size-1.5 shrink-0 rounded-full" />

                <span>Edit hasil generate sebelum download</span>
              </li>

              <li className="flex items-center gap-3">
                <span aria-hidden="true" className="bg-info size-1.5 shrink-0 rounded-full" />

                <span>Download PDF gratis, kapan aja</span>
              </li>

              <li className="flex items-center gap-3">
                <span aria-hidden="true" className="bg-info size-1.5 shrink-0 rounded-full" />

                <span>Track status lamaran per CV</span>
              </li>
            </ul>

            <Link
              href="/signin"
              data-testid="landing-pricing-cta"
              className={cn(buttonVariants({ size: 'lg' }), 'bg-info text-info-foreground hover:bg-info/90')}
            >
              Mulai Sekarang
            </Link>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

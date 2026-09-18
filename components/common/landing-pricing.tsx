import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { buttonVariants } from '~/components/ui/button';
import { TOPUP_PACKAGES } from '~/utils/payment/schema';
import { formatIdr, perCreditIdr } from '~/utils/currency';

// Read from the same source the billing page uses, so the landing can never
// quote a price the payment gateway would not charge.
const { amountIdr, credits, label } = TOPUP_PACKAGES.freshgrad;

const INCLUDED = [
  `${credits}x generate CV tailored`,
  'Edit hasil generate sebelum download',
  'Download PDF gratis, kapan aja',
  'Track status lamaran per CV',
] as const;

export const LandingPricing = () => {
  return (
    <section data-testid="landing-pricing" className="mx-auto w-full max-w-6xl px-4 py-14 md:px-9 md:py-18">
      {/* Claim on the left, the single real package on the right. One tier is
          what the product actually sells, so one card is what is shown. */}
      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,400px)] md:gap-16">
        <div className="flex flex-col gap-4">
          <h2 className="max-w-lg text-2xl font-bold tracking-tight text-balance md:text-4xl">
            Bayar cuma pas generate, download selalu gratis
          </h2>

          <p className="text-muted-foreground max-w-lg text-sm md:text-base">
            1 generate = 1 credit. Generate ulang kena 1 credit lagi. Download dan download ulang PDF nggak motong
            credit.
          </p>

          <Link href="/signin" data-testid="landing-pricing-cta" className={buttonVariants({ size: 'lg' })}>
            Mulai dari Rp{formatIdr(amountIdr)}
          </Link>
        </div>

        <Card data-testid="landing-pricing-card" className="gap-6 py-9">
          <CardHeader>
            <CardTitle className="text-lg">Paket {label}</CardTitle>

            <CardDescription>{credits} credit • bayar via QRIS</CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-6">
            <div>
              <p className="flex items-baseline gap-0.5">
                <span className="text-muted-foreground text-lg font-normal">Rp</span>

                <span className="text-5xl font-bold tracking-tight">{formatIdr(amountIdr)}</span>
              </p>

              <p className="text-muted-foreground mt-1 text-sm">
                ≈ Rp{formatIdr(perCreditIdr(amountIdr, credits))} per CV
              </p>
            </div>

            <ul className="flex flex-col gap-3 text-sm">
              {INCLUDED.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span aria-hidden="true" className="bg-primary size-1.5 shrink-0 rounded-full" />

                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

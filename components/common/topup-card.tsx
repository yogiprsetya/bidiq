'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink, QrCode } from 'lucide-react';
import { createTopup, type CreditPackage } from '~/hooks/use-credit';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '~/components/ui/alert-dialog';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { formatIdr, perCreditIdr } from '~/utils/currency';
import { cn } from '~/utils/css';

type TopupPayment = {
  invoiceId?: string;
  amountIdr?: number;
  credits?: number;
  method?: string;
  status?: string;
  paymentUrl?: string;
  qrPayload?: string;
  createdAt?: string;
};

type TopupCardProps = {
  pkg: CreditPackage;
  featured?: boolean;
  onSuccess?: (topup: unknown) => void;
};

export const TopupCard = ({ pkg, featured = false, onSuccess }: TopupCardProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<TopupPayment | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const perCredit = perCreditIdr(pkg.amountIdr, pkg.credits);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);

    const result = await createTopup({ packageId: pkg.id, method: 'qris' });

    setIsSubmitting(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    const topup = result.topup as TopupPayment | null;
    const nextPayment = topup && typeof topup === 'object' ? topup : null;
    setPayment(nextPayment);

    if (nextPayment?.paymentUrl || nextPayment?.qrPayload) {
      setIsDialogOpen(true);
    }

    onSuccess?.(result.topup);
  };

  return (
    <Card
      className={cn(
        featured
          ? 'border-highlight bg-premium-surface border-[3px]'
          : 'hover:border-highlight hover:shadow-floating',
        'relative'
      )}
    >
      {/* The "termurah per credit" badge stays out of `CardAction`: that slot
          forces a two-column header grid and the badge is wide enough to
          squeeze the package name into a sliver on a phone. */}
      <CardHeader>
        <CardTitle>{pkg.label}</CardTitle>

        <CardDescription>{pkg.credits} credit</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        {featured ? <Badge className="absolute top-0 left-1/2 -translate-x-1/2">Termurah per credit</Badge> : null}

        <div>
          <div>
            <p className="flex items-baseline gap-0.5">
              <span className="text-muted-foreground text-lg font-normal">Rp</span>

              <span className="text-4xl font-bold tracking-tight">{formatIdr(pkg.amountIdr)}</span>
            </p>

            <p className="text-muted-foreground mt-1 text-sm">≈ Rp{formatIdr(perCredit)} per CV</p>
          </div>
        </div>

        <p className="text-muted-foreground text-sm">Metode pembayaran: QRIS</p>

        {error ? <p className="text-destructive-ink text-sm">{error}</p> : null}

        <Button
          type="button"
          variant={featured ? 'default' : 'outline'}
          className="w-full"
          disabled={isSubmitting}
          onClick={handleSubmit}
        >
          {isSubmitting ? (
            'Memproses...'
          ) : (
            <>
              <QrCode /> Bayar
            </>
          )}
        </Button>

        {payment ? (
          <PaymentInstructions payment={payment} open={isDialogOpen} onOpenChange={setIsDialogOpen} />
        ) : null}
      </CardContent>
    </Card>
  );
};

type PaymentInstructionsProps = {
  payment: TopupPayment;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const PaymentInstructions = ({ payment, open, onOpenChange }: PaymentInstructionsProps) => {
  const [isCopied, setIsCopied] = useState(false);

  const paymentUrl = payment.paymentUrl ?? '';
  const qrPayload = payment.qrPayload ?? '';
  const paymentLink = paymentUrl || qrPayload;

  if (!paymentLink) return null;

  const statusLabel = payment.status || 'pending';

  const handleCopy = async () => {
    if (!paymentLink) return;

    try {
      await navigator.clipboard.writeText(paymentLink);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      setIsCopied(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="lg">
        <AlertDialogHeader>
          <AlertDialogTitle>Instruksi bayar</AlertDialogTitle>

          <AlertDialogDescription>Selesaikan pembayaran QRIS sebelum kedaluwarsa.</AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-muted-foreground text-xs">Status</p>

            <Badge variant="secondary" className="capitalize">
              {statusLabel}
            </Badge>
          </div>

          {payment.invoiceId ? (
            <div className="flex flex-col gap-0.5">
              <p className="text-muted-foreground text-xs">Invoice</p>

              <p className="font-mono text-xs break-all">{payment.invoiceId}</p>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
            {typeof payment.amountIdr === 'number' ? (
              <div className="flex flex-col gap-0.5">
                <p className="text-muted-foreground text-xs">Nominal</p>

                <p className="text-sm font-semibold">Rp{formatIdr(payment.amountIdr)}</p>
              </div>
            ) : null}

            {typeof payment.credits === 'number' ? (
              <div className="flex flex-col gap-0.5">
                <p className="text-muted-foreground text-xs">Credit</p>

                <p className="text-sm font-semibold">+{payment.credits}</p>
              </div>
            ) : null}

            <div className="flex flex-col gap-0.5">
              <p className="text-muted-foreground text-xs">Metode</p>

              <p className="text-sm font-semibold uppercase">{payment.method ?? 'QRIS'}</p>
            </div>
          </div>

          {paymentUrl ? (
            <div className="flex flex-col gap-0.5">
              <p className="text-muted-foreground text-xs">Link pembayaran</p>

              <p className="font-mono text-xs break-all">{paymentUrl}</p>
            </div>
          ) : null}

          {qrPayload && qrPayload !== paymentUrl ? (
            <div className="flex flex-col gap-0.5">
              <p className="text-muted-foreground text-xs">QR payload</p>

              <p className="font-mono text-xs break-all">{qrPayload}</p>
            </div>
          ) : null}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel size="sm" className="min-h-11">
            Tutup
          </AlertDialogCancel>

          <Button type="button" size="sm" variant="outline" className="min-h-11" onClick={handleCopy}>
            {isCopied ? <Check /> : <Copy />}
            {isCopied ? 'Tersalin' : 'Salin link'}
          </Button>

          <AlertDialogAction
            render={<a href={paymentLink} target="_blank" rel="noopener noreferrer" />}
            size="sm"
            className="min-h-11"
          >
            <ExternalLink />
            Buka pembayaran
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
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
  onSuccess?: (topup: unknown) => void;
};

const formatIdr = (amount: number) => new Intl.NumberFormat('id-ID').format(amount);

export const TopupCard = ({ pkg, onSuccess }: TopupCardProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<TopupPayment | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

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

  const handleOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{pkg.label}</CardTitle>

        <CardDescription>
          {pkg.credits} credit • Rp{formatIdr(pkg.amountIdr)}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-muted-foreground text-sm">Metode pembayaran: QRIS</p>

        {error ? <p className="text-destructive text-sm">{error}</p> : null}

        <Button type="button" disabled={isSubmitting} onClick={handleSubmit}>
          {isSubmitting ? 'Memproses...' : 'Bayar'}
        </Button>

        {payment ? (
          <PaymentInstructions payment={payment} open={isDialogOpen} onOpenChange={handleOpenChange} />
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

  const statusLabel = payment.status ? payment.status : 'pending';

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

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-muted-foreground text-xs">Status</p>

            <Badge variant="secondary" className="capitalize">
              {statusLabel}
            </Badge>
          </div>

          {payment.invoiceId ? (
            <div className="space-y-0.5">
              <p className="text-muted-foreground text-xs">Invoice</p>

              <p className="font-mono text-xs break-all">{payment.invoiceId}</p>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
            {typeof payment.amountIdr === 'number' ? (
              <div className="space-y-0.5">
                <p className="text-muted-foreground text-xs">Nominal</p>

                <p className="text-sm font-semibold">Rp{formatIdr(payment.amountIdr)}</p>
              </div>
            ) : null}

            {typeof payment.credits === 'number' ? (
              <div className="space-y-0.5">
                <p className="text-muted-foreground text-xs">Credit</p>

                <p className="text-sm font-semibold">+{payment.credits}</p>
              </div>
            ) : null}

            <div className="space-y-0.5">
              <p className="text-muted-foreground text-xs">Metode</p>

              <p className="text-sm font-semibold uppercase">{payment.method ?? 'QRIS'}</p>
            </div>
          </div>

          {paymentUrl ? (
            <div className="space-y-0.5">
              <p className="text-muted-foreground text-xs">Link pembayaran</p>

              <p className="font-mono text-xs break-all">{paymentUrl}</p>
            </div>
          ) : null}

          {qrPayload && qrPayload !== paymentUrl ? (
            <div className="space-y-0.5">
              <p className="text-muted-foreground text-xs">QR payload</p>

              <p className="font-mono text-xs break-all">{qrPayload}</p>
            </div>
          ) : null}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel size="sm">Tutup</AlertDialogCancel>

          <Button type="button" size="sm" variant="outline" onClick={handleCopy}>
            {isCopied ? <Check /> : <Copy />}
            {isCopied ? 'Tersalin' : 'Salin link'}
          </Button>

          <AlertDialogAction render={<a href={paymentLink} target="_blank" />} size="sm">
            <ExternalLink />
            Buka pembayaran
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

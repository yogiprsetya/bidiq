'use client';

import { useState } from 'react';
import { createTopup, type CreditPackage } from '~/hooks/use-credit';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';

type TopupPayment = {
  paymentUrl?: string;
  qrPayload?: string;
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
    setPayment(topup && typeof topup === 'object' ? topup : null);
    onSuccess?.(result.topup);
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

        {payment ? <PaymentInstructions payment={payment} /> : null}

        <Button type="button" disabled={isSubmitting} onClick={handleSubmit}>
          {isSubmitting ? 'Memproses...' : 'Bayar'}
        </Button>
      </CardContent>
    </Card>
  );
};

const PaymentInstructions = ({ payment }: { payment: TopupPayment }) => {
  const details = [payment.paymentUrl, payment.qrPayload].filter(Boolean);

  if (details.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Instruksi bayar</p>

      {details.map((detail) => (
        <p key={detail} className="text-muted-foreground text-sm break-all">
          {detail}
        </p>
      ))}
    </div>
  );
};

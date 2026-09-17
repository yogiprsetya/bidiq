'use client';

import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { Logo } from '~/components/common/logo';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '~/components/ui/card';
import { TOPUP_PACKAGES } from '~/utils/payment/schema';
import { formatIdr } from '~/utils/currency';

const { amountIdr, credits } = TOPUP_PACKAGES.freshgrad;

const SignInPage = () => {
  return (
    <main className="bg-muted flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center gap-4 text-center">
          <Logo className="mx-auto h-9" />

          <CardTitle>
            <h1 className="text-2xl font-bold tracking-tight">Masuk buat bikin CV tailored</h1>
          </CardTitle>

          <CardDescription>
            Lanjut pakai Google, isi profil sekali, langsung generate CV yang match lowongan.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
          >
            Masuk dengan Google
          </Button>
        </CardContent>

        <CardFooter className="justify-center">
          <p className="text-muted-foreground text-center text-sm">
            Rp{formatIdr(amountIdr)} untuk {credits} credit via QRIS. 1 generate = 1 credit.
          </p>
        </CardFooter>
      </Card>

      <p className="text-sm">
        <Link href="/" className="text-primary font-bold underline-offset-4 hover:underline">
          Kembali ke beranda
        </Link>
      </p>
    </main>
  );
};

export default SignInPage;

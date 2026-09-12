'use client';

import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '~/components/ui/button';

const SignInPage = () => {
  return (
    <main className="bg-background flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm space-y-8">
        <div className="space-y-2 text-center">
          <p className="font-heading text-sm font-bold tracking-tight">bidiq</p>

          <h1 className="font-heading text-[32.5px] leading-[41.37px] font-bold tracking-tight">
            Masuk buat bikin CV tailored
          </h1>

          <p className="text-muted-foreground text-sm">
            Lanjut pakai Google, isi profil sekali, langsung generate CV yang match lowongan.
          </p>
        </div>

        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
        >
          Masuk dengan Google
        </Button>

        <p className="text-muted-foreground text-center text-sm">
          <Link href="/" className="text-primary font-bold underline-offset-4 hover:underline">
            Kembali ke beranda
          </Link>
        </p>
      </div>
    </main>
  );
};

export default SignInPage;

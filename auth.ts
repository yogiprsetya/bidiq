import { DrizzleAdapter } from '@auth/drizzle-adapter';
import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { db } from './config/db';
import { accountsTable, sessionsTable, usersTable } from './db/schema';
import type { NextAuthOptions } from 'next-auth';
import type { GoogleProfile } from 'next-auth/providers/google';

export const authOptions: NextAuthOptions = {
  // DrizzleAdapter is typed for string user IDs; our schema uses integer
  // serial IDs (Task 1). Cast through the adapter's expected schema shape —
  // runtime column names match, only the TS-level ID types differ.
  adapter: DrizzleAdapter(db, {
    usersTable,
    accountsTable,
    sessionsTable,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      authorization: {
        params: {
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider === 'google') {
        return Boolean((profile as GoogleProfile | undefined)?.email_verified);
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        // Adapter user.id is a serial integer; keep it on the JWT as userId.
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.userId && session.user) {
        // NextAuth v4 types session.user.id as string; our userId is numeric.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session.user as any).id = token.userId;
      }
      return session;
    },
  },
};

export default NextAuth(authOptions);

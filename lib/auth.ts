import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      academyId: string;
    } & DefaultSession["user"];
  }
}

/**
 * JWT sessions (no DB adapter). Email + password via bcrypt. The role and
 * academyId are carried on the token so RBAC works without a DB round-trip on
 * every request; `getSessionUser` (lib/rbac) re-validates against the DB.
 */
export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  trustHost: true,
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "credentials",
      name: "Email & Password",
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").toLowerCase().trim();
        const password = String(credentials?.password ?? "");
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.passwordHash || user.status === "SUSPENDED") return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          academyId: user.academyId,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user && (user as { role?: string }).role) {
        token.id = (user as { id: string }).id;
        token.role = (user as { role: string }).role;
        token.academyId = (user as { academyId: string }).academyId;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.academyId = token.academyId as string;
      }
      return session;
    },
  },
});

import { PrismaAdapter } from "@auth/prisma-adapter";
import { type DefaultSession, type NextAuthConfig } from "next-auth";
import DiscordProvider from "next-auth/providers/discord";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

import { db } from "~/server/db";

const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();

/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      isAdmin: boolean;
      // ...other properties
      // role: UserRole;
    } & DefaultSession["user"];
  }

  // interface User {
  //   // ...other properties
  //   // role: UserRole;
  // }
}

/**
 * Options for NextAuth.js used to configure adapters, providers, callbacks, etc.
 *
 * @see https://next-auth.js.org/configuration/options
 */
export const authConfig = {
  providers: [
    Credentials({
      name: "email",
      credentials: {
        email: { label: "Email", type: "email" },
        name: { label: "Name", type: "text" },
        isSignUp: { label: "Sign Up", type: "text" },
      },
      async authorize(credentials) {
        const parsedCredentials = z
          .object({ 
            email: z.string().email(),
            name: z.string().optional(),
            isSignUp: z.string().optional(),
          })
          .safeParse(credentials);

        if (!parsedCredentials.success) {
          return null;
        }

        const { email, name, isSignUp } = parsedCredentials.data;

        // Check if user already exists
        let user = await db.user.findUnique({
          where: { email },
        });

        if (isSignUp === "true") {
          // Sign up - create new user if doesn't exist
          if (user) {
            throw new Error("User already exists");
          }
          
          user = await db.user.create({
            data: {
              email,
              name: name || null,
              isApproved: false,
            },
          });
        } else {
          // Sign in - user must exist
          if (!user) {
            throw new Error("User not found");
          }
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
        };
      },
    }),
    DiscordProvider,
    /**
     * ...add more providers here.
     *
     * Most other providers require a bit more work than the Discord provider. For example, the
     * GitHub provider requires you to add the `refresh_token_expires_in` field to the Account
     * model. Refer to the NextAuth.js docs for the provider you want to use. Example:
     *
     * @see https://next-auth.js.org/providers/github
     */
  ],
  adapter: PrismaAdapter(db),
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!user?.email) return false;
      
      // Check if user email domain is allowed
      if (!user.email.endsWith('@tokyo.kosen-ac.jp')) {
        return "/auth/domain-blocked";
      }
      
      // Check if user exists and is approved
      const existingUser = await db.user.findUnique({
        where: { email: user.email },
      });
      
      if (existingUser && !existingUser.isApproved) {
        // User exists but not approved - redirect to pending approval page
        return "/auth/pending-approval";
      }
      
      return true;
    },
    session: ({ session, user }) => ({
      ...session,
      user: {
        ...session.user,
        id: user.id,
        isAdmin: !!adminEmail && user.email?.toLowerCase() === adminEmail,
      },
    }),
  },
} satisfies NextAuthConfig;

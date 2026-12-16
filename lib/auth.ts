import { betterAuth } from "better-auth";
import { eq } from "drizzle-orm";
import { admin } from "better-auth/plugins";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import * as schema from "@/lib/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true },
  trustedOrigins: [
      "https://www.jacobvn.com",
      "https://jacobvn.com",
      "https://*-jacobwn.vercel.app",
    ],
  plugins: [
      admin({
        defaultRole: "user",
        adminRoles: ["admin"],
      }),
      nextCookies(),
    ],
  socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      },
    },
  user: {
    additionalFields: {
      invitedBy: {
        type: "string",
        required: false,
        input: false, // clients can't set this themselves
      },
    },
  },
  databaseHooks: {
      user: {
        create: {
          before: async (newUser, ctx) => {
            const inviterId = ctx?.getCookie("inviter_id");
            if (!inviterId) return; // no invite, sign up as normal

            const [inviter] = await db
              .select({ id: schema.user.id })
              .from(schema.user)
              .where(eq(schema.user.id, inviterId))
              .limit(1);
            if (!inviter) return;

            return { data: { ...newUser, invitedBy: inviter.id } };
          },
        },
      },
    },
});
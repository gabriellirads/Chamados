import { roles } from "./options";
import { PrismaClient } from "@prisma/client";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";


const cache = globalThis as typeof globalThis & { prisma?: PrismaClient };

export const db = cache.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") cache.prisma = db;
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      role: { type: "string", input: false, required: false },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          const profile = ctx?.body?.profile;
          const role = roles.includes(profile) ? profile : "Solicitante";
          return { data: { ...user, role } };
        },
      },
    },

    session: {
      create: {
        before: async (session) => {
          const user = await db.user.findUnique({
            where: { id: session.userId },
          });
          if (!user || user.blocked) return false;
        },
      },
      
    },

  },
});

// Authentication is Better Auth (https://better-auth.com): username and password, sessions in the
// database, and rate limiting on its endpoints in production. There is no sign-up. It reads
// BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
// Also used by scripts/user.ts, so nothing from Next in here.
import { db } from "@app/db";
import { betterAuth } from "better-auth";
import { createAuthMiddleware, isAPIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { username } from "better-auth/plugins/username";

const build = () =>
  betterAuth({
    database: prismaAdapter(db(), { provider: "postgresql" }),
    emailAndPassword: { enabled: true, disableSignUp: true },
    session: { expiresIn: 60 * 60 * 24 * 30 },
    // The username is the only name an account has: the `name` Better Auth insists on is the same column.
    user: {
      fields: { name: "username" },
      additionalFields: { mustChangePassword: { type: "boolean", required: true, defaultValue: false, input: false } },
    },
    hooks: {
      // A password the user has changed themselves is their own.
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/change-password" || isAPIError(ctx.context.returned)) return;
        await ctx.context.internalAdapter.updateUser(ctx.context.session!.user.id, { mustChangePassword: false });
      }),
    },
    plugins: [username({ displayUsername: false })],
    // Endpoints tn app has no use for.
    disabledPaths: ["/sign-up/email", "/sign-in/email", "/update-user", "/is-username-available"],
    telemetry: { enabled: false },
  });

let instance: ReturnType<typeof build> | undefined;

/** Made on first use: building the app must not need a database or a secret. */
export const getAuth = () => (instance ??= build());

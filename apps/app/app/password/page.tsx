import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@app/ui/components/logo";
import { copy } from "../../lib/copy.ts";
import { safeNext, withNext } from "../../lib/input.ts";
import { currentUser } from "../../lib/session.ts";
import { FirstPassword } from "../Account";

export const metadata: Metadata = { title: copy.account.password };

/** All there is for a user still on a password that was handed out. */
export default async function PasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { next } = await searchParams;
  const back = safeNext(next);
  const user = await currentUser().catch(() => null);
  if (!user) redirect(withNext("/login", back));
  if (!user.mustChangePassword) redirect(back);
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <Logo className="self-start" />
      <h1 className="font-bold">{copy.account.defaultWarning}</h1>
      <FirstPassword back={back} />
    </main>
  );
}

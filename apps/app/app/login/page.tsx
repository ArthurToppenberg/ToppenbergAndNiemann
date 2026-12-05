import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@app/ui/components/logo";
import { copy } from "../../lib/copy.ts";
import { safeNext } from "../../lib/input.ts";
import { currentUser } from "../../lib/session.ts";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: copy.login.title };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { next } = await searchParams;
  const back = safeNext(next);
  // A database that is down must not stop the page: logging in then says so.
  if (await currentUser().catch(() => null)) redirect(back);
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <Logo className="self-start" />
      <LoginForm back={back} />
    </main>
  );
}

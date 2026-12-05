"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@app/ui/components/button";
import { Input } from "@app/ui/components/input";
import { Label } from "@app/ui/components/label";
import { authClient } from "../../lib/auth-client.ts";
import { copy } from "../../lib/copy.ts";

const t = copy.login;

/** `back` is where to go once logged in: the design that was on screen. */
export function LoginForm({ back }: { back: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const result = await authClient.signIn
      .username({ username: String(data.get("username")).trim(), password: String(data.get("password")) })
      .catch(() => ({ error: { status: 0 } }));
    if (!result.error) {
      window.location.assign(back);
      return;
    }
    const { status } = result.error;
    setError(status === 429 ? t.tooMany : status === 401 || status === 422 ? t.wrong : t.failed);
    setBusy(false);
  };

  return (
    // method="post": should the form be sent before the script has loaded, the password stays out of the address.
    <form method="post" onSubmit={login} className="flex flex-col gap-3">
      <Label className="flex-col items-stretch">
        {t.username}
        <Input name="username" autoComplete="username" autoCapitalize="none" required />
      </Label>
      <Label className="flex-col items-stretch">
        {t.password}
        <Input type="password" name="password" autoComplete="current-password" required />
      </Label>
      {error && (
        <p role="alert" className="text-sm text-signal">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {t.submit}
      </Button>
    </form>
  );
}

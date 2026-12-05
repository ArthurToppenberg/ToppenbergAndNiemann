"use client";

import { useState, type ReactNode } from "react";
import { authClient } from "../lib/auth-client.ts";
import { copy } from "../lib/copy.ts";
import type { User } from "../lib/session.ts";
import { AccountMenu, NewAccountDialog, PasswordDialog, UsernameDialog } from "./Account";
import { ConfirmDialog } from "./dialogs";

/** The bar on top of every page: what the page puts in it, and the user's menu. */
export function TopBar({ user, unsaved = false, onLeave, children }: { user: User; unsaved?: boolean; onLeave?: () => void; children: ReactNode }) {
  const [asking, setAsking] = useState<"logout" | "username" | "password" | "create" | null>(null);
  const [failed, setFailed] = useState(false);
  const close = () => setAsking(null);

  const logout = async () => {
    setFailed(false);
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setFailed(true);
      return;
    }
    // Logging out already asked. The reload ends at the login page, which comes back here.
    onLeave?.();
    window.location.reload();
  };

  return (
    <>
      <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-card px-2">
        {children}
        <AccountMenu user={user} onUsername={() => setAsking("username")} onPassword={() => setAsking("password")} onCreate={() => setAsking("create")} onLogout={() => (unsaved ? setAsking("logout") : logout())} />
      </header>
      {failed && (
        <p role="alert" className="shrink-0 border-b bg-card px-3 py-2 text-signal">
          {copy.account.failed}
        </p>
      )}

      {asking === "logout" && <ConfirmDialog title={copy.account.logout} question={copy.account.confirmLogout} confirm={copy.account.logout} onConfirm={logout} onClose={close} />}
      {asking === "username" && (
        <UsernameDialog
          // Logged out by now, so the reload ends at the login page. With unsaved work the browser
          // asks first, and staying keeps it on screen.
          onChanged={() => {
            close();
            window.location.reload();
          }}
          onClose={close}
        />
      )}
      {asking === "password" && <PasswordDialog onClose={close} />}
      {asking === "create" && <NewAccountDialog onClose={close} />}
    </>
  );
}

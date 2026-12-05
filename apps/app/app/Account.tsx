"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, LogOut, UserRound } from "lucide-react";
import { Button } from "@app/ui/components/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@app/ui/components/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@app/ui/components/dropdown-menu";
import { Input } from "@app/ui/components/input";
import { Label } from "@app/ui/components/label";
import { authClient } from "../lib/auth-client.ts";
import { copy } from "../lib/copy.ts";
import { PASSWORD_MIN } from "../lib/input.ts";
import type { User } from "../lib/session.ts";

const t = copy.account;

/** Who is logged in, with changing the password and logging out. */
export function AccountMenu({ user, onPassword, onLogout }: { user: User; onPassword: () => void; onLogout: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="sm" variant="ghost" />}>
        <UserRound aria-hidden />
        <span className="max-w-32 truncate max-sm:sr-only">{user.name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">
            {t.loggedInAs} {user.name}
          </DropdownMenuLabel>
          <DropdownMenuItem onClick={onPassword}>
            <KeyRound aria-hidden />
            {t.password}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onLogout}>
            <LogOut aria-hidden />
            {t.logout}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Changing the password. Mounted only while open. */
export function PasswordDialog({ onChanged, onClose }: { onChanged: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);

  const change = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await authClient
      .changePassword({ currentPassword: String(data.get("current")), newPassword: String(data.get("next")), revokeOtherSessions: true })
      .catch(() => ({ error: { status: 0 } }));
    setBusy(false);
    if (error) {
      setMessage(error.status === 429 ? copy.login.tooMany : error.status === 400 ? t.wrong : t.failed);
      return;
    }
    setChanged(true);
    setMessage(t.changed);
    onChanged();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.password}</DialogTitle>
        </DialogHeader>
        <form method="post" onSubmit={change} className="flex flex-col gap-4">
          {!changed && (
            <>
              <Label className="flex-col items-stretch">
                {t.current}
                <Input type="password" name="current" autoComplete="current-password" required autoFocus />
              </Label>
              <Label className="flex-col items-stretch">
                {t.next}
                <Input type="password" name="next" autoComplete="new-password" minLength={PASSWORD_MIN} required />
              </Label>
            </>
          )}
          {message && (
            <p role="status" className="text-signal">
              {message}
            </p>
          )}
          {!changed && (
            <DialogFooter>
              <Button size="sm" type="submit" disabled={busy}>
                {t.save}
              </Button>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useState, type ElementType, type FormEvent } from "react";
import { KeyRound, LogOut, UserPen, UserPlus, UserRound } from "lucide-react";
import { Button } from "@app/ui/components/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@app/ui/components/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@app/ui/components/dropdown-menu";
import { Input } from "@app/ui/components/input";
import { Label } from "@app/ui/components/label";
import { authClient } from "../lib/auth-client.ts";
import { copy } from "../lib/copy.ts";
import { PASSWORD_MIN } from "../lib/input.ts";
import type { User } from "../lib/session.ts";
import { addAccount, renameUser, type NewAccountResult, type UsernameResult } from "./actions";

const t = copy.account;

/** The user's menu: changing the username or the password, making a new account, and logging out. */
export function AccountMenu({ user, onUsername, onPassword, onCreate, onLogout }: { user: User; onUsername: () => void; onPassword: () => void; onCreate: () => void; onLogout: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="sm" variant="ghost" />}>
        <UserRound aria-hidden />
        <span className="max-w-32 truncate max-sm:sr-only">{user.username}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onUsername}>
            <UserPen aria-hidden />
            {t.username}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onPassword}>
            <KeyRound aria-hidden />
            {t.password}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onCreate}>
            <UserPlus aria-hidden />
            {t.create}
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

/** Changing the username. `onChanged` runs once that has logged the user out. Mounted only while open. */
export function UsernameDialog({ onChanged, onClose }: { onChanged: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const change = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setMessage(null);
    const result = await renameUser(String(data.get("username"))).catch((): UsernameResult => ({ ok: false, error: "failed" }));
    if (result.ok) {
      onChanged();
      return;
    }
    setBusy(false);
    setMessage(t.usernameErrors[result.error]);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.username}</DialogTitle>
        </DialogHeader>
        <form method="post" onSubmit={change} className="flex flex-col gap-4">
          <Label className="flex-col items-stretch">
            {t.nextUsername}
            <Input name="username" autoComplete="username" autoCapitalize="none" minLength={3} maxLength={30} required autoFocus />
          </Label>
          {message && (
            <p role="status" className="text-signal">
              {message}
            </p>
          )}
          <DialogFooter>
            <Button size="sm" type="submit" disabled={busy}>
              {t.saveUsername}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Makes a new account and shows what to log into it with. Mounted only while open. */
export function NewAccountDialog({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<NewAccountResult | null>(null);

  const create = async () => {
    setBusy(true);
    setResult(null);
    setResult(await addAccount().catch((): NewAccountResult => ({ ok: false, error: "failed" })));
    setBusy(false);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.create}</DialogTitle>
        </DialogHeader>
        {result?.ok ? (
          <dl role="status" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt>{copy.login.username}</dt>
            <dd className="font-mono select-all">{result.username}</dd>
            <dt>{copy.login.password}</dt>
            <dd className="font-mono select-all">{result.password}</dd>
          </dl>
        ) : (
          <>
            {result && (
              <p role="alert" className="text-signal">
                {t.createErrors[result.error]}
              </p>
            )}
            <DialogFooter>
              <Button size="sm" disabled={busy} onClick={create}>
                {t.create}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The fields for a new password. `Footer` is what holds the button. */
function PasswordForm({ onChanged, Footer = "div" }: { onChanged?: () => void; Footer?: ElementType }) {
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
    onChanged?.();
  };

  return (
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
        <Footer className="flex flex-col">
          <Button size="sm" type="submit" disabled={busy}>
            {t.save}
          </Button>
        </Footer>
      )}
    </form>
  );
}

/** Changing the password. Mounted only while open. */
export function PasswordDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.password}</DialogTitle>
        </DialogHeader>
        <PasswordForm Footer={DialogFooter} />
      </DialogContent>
    </Dialog>
  );
}

/** Replacing a password that was handed out, before anything else. Goes to `back` once done. */
export function FirstPassword({ back }: { back: string }) {
  return <PasswordForm onChanged={() => window.location.assign(back)} />;
}

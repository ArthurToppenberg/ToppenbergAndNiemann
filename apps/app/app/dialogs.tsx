"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@app/ui/components/alert-dialog";
import { Button } from "@app/ui/components/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@app/ui/components/dialog";
import { Input } from "@app/ui/components/input";
import { Label } from "@app/ui/components/label";
import { copy } from "../lib/copy.ts";
import { NAME_MAX } from "../lib/input.ts";

const t = copy.designs;

/** Asks for a design's name, to save it as new or to rename it. Mounted only while asking. */
export function NameDialog({
  title,
  submit,
  initial = "",
  busy,
  error,
  onSubmit,
  onClose,
}: {
  title: string;
  submit: string;
  initial?: string;
  busy: boolean;
  error: ReactNode;
  onSubmit: (name: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial);
  const send = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(name);
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={send} className="flex flex-col gap-4">
          <Label className="flex-col items-stretch">
            {t.name}
            <Input placeholder={t.namePlaceholder} maxLength={NAME_MAX} required autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </Label>
          {error}
          <DialogFooter>
            <Button size="sm" type="submit" disabled={busy}>
              {submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Asks before something that can't be undone. Mounted only while asking. */
export function ConfirmDialog({ title, question, confirm, onConfirm, onClose }: { title: string; question: string; confirm: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{question}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="sm">{t.cancel}</AlertDialogCancel>
          <AlertDialogAction
            size="sm"
            onClick={() => {
              onClose();
              onConfirm();
            }}
          >
            {confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

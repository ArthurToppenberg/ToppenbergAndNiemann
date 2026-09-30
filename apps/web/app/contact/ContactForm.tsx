"use client";

import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { contact } from "../lib/contact";

const field =
  "h-12 w-full border bg-card px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-signal";

export function ContactForm() {
  const [opened, setOpened] = useState(false);

  // No server here: the form fills in an email draft and the visitor sends it.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const lines = [
      `Name: ${d.get("name")}`,
      `Phone: ${d.get("phone") || "-"}`,
      `Date: ${d.get("date") || "-"}`,
      `Venue: ${d.get("venue") || "-"}`,
      `Guests: ${d.get("guests") || "-"}`,
      "",
      `${d.get("notes") || ""}`,
    ];
    const subject = `Event enquiry${d.get("date") ? ` ${d.get("date")}` : ""}`;
    const link = document.createElement("a");
    link.href = `${contact.emailHref}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
    link.click();
    setOpened(true);
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
      <label className="flex flex-col gap-2 sm:col-span-2">
        <span className="eyebrow text-muted-foreground">Your name</span>
        <input id="name" name="name" required autoComplete="name" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow text-muted-foreground">Phone</span>
        <input id="phone" name="phone" type="tel" autoComplete="tel" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow text-muted-foreground">Date of the event</span>
        <input id="date" name="date" type="date" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow text-muted-foreground">Venue</span>
        <input id="venue" name="venue" placeholder="Tent, hall or field, and where" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow text-muted-foreground">Roughly how many guests</span>
        <input id="guests" name="guests" inputMode="numeric" className={field} />
      </label>
      <label className="flex flex-col gap-2 sm:col-span-2">
        <span className="eyebrow text-muted-foreground">Anything else</span>
        <textarea id="notes" name="notes" rows={4} className={`${field} h-auto py-3`} />
      </label>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <button
          type="submit"
          className="eyebrow inline-flex h-12 items-center gap-2 self-start bg-signal px-6 text-ink transition-opacity hover:opacity-90"
        >
          <Mail className="size-4" />
          Open email draft
        </button>
        <p className="max-w-xl text-sm text-muted-foreground" aria-live="polite">
          {opened
            ? `Your email app should now show a draft addressed to ${contact.email}. Press send there. If nothing opened, write to us directly.`
            : "This opens a draft in your email app. Nothing is sent until you press send."}
        </p>
      </div>
    </form>
  );
}

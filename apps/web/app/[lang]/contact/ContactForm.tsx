"use client";

import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { contact } from "../../lib/contact";
import { getDictionary } from "../../lib/dictionary";
import { track } from "../../lib/analytics";
import type { Lang } from "../../lib/i18n";

const field =
  "h-12 w-full border bg-card px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-signal";

export function ContactForm({ lang }: { lang: Lang }) {
  const t = getDictionary(lang).form;
  const [opened, setOpened] = useState(false);

  // No server here: the form fills in an email draft and the visitor sends it.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const lines = [
      `${t.lines.name}: ${d.get("name")}`,
      `${t.lines.phone}: ${d.get("phone") || "-"}`,
      `${t.lines.date}: ${d.get("date") || "-"}`,
      `${t.lines.venue}: ${d.get("venue") || "-"}`,
      `${t.lines.guests}: ${d.get("guests") || "-"}`,
      "",
      `${d.get("notes") || ""}`,
    ];
    const subject = `${t.subject}${d.get("date") ? ` ${d.get("date")}` : ""}`;
    const link = document.createElement("a");
    link.href = `${contact.emailHref}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
    link.click();
    track("contact-form-submit");
    setOpened(true);
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
      <label className="flex flex-col gap-2 sm:col-span-2">
        <span className="eyebrow text-muted-foreground">{t.name}</span>
        <input id="name" name="name" required autoComplete="name" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow text-muted-foreground">{t.phone}</span>
        <input id="phone" name="phone" type="tel" autoComplete="tel" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow text-muted-foreground">{t.date}</span>
        <input id="date" name="date" type="date" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow text-muted-foreground">{t.venue}</span>
        <input id="venue" name="venue" placeholder={t.venuePlaceholder} className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow text-muted-foreground">{t.guests}</span>
        <input id="guests" name="guests" inputMode="numeric" className={field} />
      </label>
      <label className="flex flex-col gap-2 sm:col-span-2">
        <span className="eyebrow text-muted-foreground">{t.notes}</span>
        <textarea id="notes" name="notes" rows={4} className={`${field} h-auto py-3`} />
      </label>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <button
          type="submit"
          className="eyebrow inline-flex h-12 items-center gap-2 self-start bg-signal px-6 text-ink transition-opacity hover:opacity-90"
        >
          <Mail className="size-4" />
          {t.submit}
        </button>
      </div>
    </form>
  );
}

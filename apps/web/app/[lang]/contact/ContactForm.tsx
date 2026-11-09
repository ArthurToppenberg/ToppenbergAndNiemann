"use client";

import { Mail } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { contact } from "../../lib/contact";
import { getDictionary } from "../../lib/dictionary";
import { daysUntil, guestBucket, track } from "../../lib/analytics";
import type { Lang } from "../../lib/i18n";
import { packages } from "../../lib/packages";

// Empty template slots (see app/lib/packages.ts) are not offered.
const realPackages = packages.filter((p) => !p.placeholder);

const field =
  "h-14 w-full bg-surface-2 px-4 text-lg text-foreground placeholder:text-muted-foreground focus-visible:bg-surface-3";

export function ContactForm({ lang }: { lang: Lang }) {
  const dict = getDictionary(lang);
  const t = dict.form;
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const started = useRef(false);
  const packageField = useRef<HTMLSelectElement>(null);

  // A package's "ask for a quote" button arrives as /kontakt?package=<slug>: preselect it. Read after
  // mount so the page itself stays static.
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("package");
    if (slug && packageField.current && realPackages.some((p) => p.slug === slug)) packageField.current.value = slug;
  }, []);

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
      `${t.lines.package}: ${packages.find((p) => p.slug === d.get("package"))?.name[lang] ?? "-"}`,
      "",
      `${d.get("notes") || ""}`,
    ];
    const subject = `${t.subject}${d.get("date") ? ` ${d.get("date")}` : ""}`;
    const link = document.createElement("a");
    link.href = `${contact.emailHref}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
    link.click();
    const days = daysUntil(d.get("date"));
    track("contact-form-submit", {
      guests: guestBucket(d.get("guests")),
      has_date: days !== null,
      ...(days !== null && { days_ahead: days }),
      has_phone: Boolean(d.get("phone")),
      has_venue: Boolean(d.get("venue")),
    });
    setCopied(false);
    setMessage(`${subject}\n\n${lines.join("\n")}`);
  }

  // Visitors without a mail app get the message to copy and send themselves.
  async function copyMessage() {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      track("contact-form-copy");
    } catch {
      // Clipboard blocked: the message stays visible below so it can be selected by hand.
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      onFocus={() => {
        if (started.current) return;
        started.current = true;
        track("contact-form-start");
      }}
      className="grid gap-7 sm:grid-cols-2">
      <label className="flex flex-col gap-2 sm:col-span-2">
        <span className="font-display text-base font-bold">{t.name}</span>
        <input id="name" name="name" required autoComplete="name" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-display text-base font-bold">{t.phone}</span>
        <input id="phone" name="phone" type="tel" autoComplete="tel" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-display text-base font-bold">{t.date}</span>
        <input id="date" name="date" type="date" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-display text-base font-bold">{t.venue}</span>
        <input id="venue" name="venue" placeholder={t.venuePlaceholder} className={field} />
      </label>
      <label className="flex flex-col gap-2 sm:col-span-2">
        <span className="font-display text-base font-bold">{t.package}</span>
        <select ref={packageField} id="package" name="package" defaultValue="" className={field}>
          <option value="">{t.packageNone}</option>
          {realPackages.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name[lang]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-display text-base font-bold">{t.guests}</span>
        <input id="guests" name="guests" inputMode="numeric" className={field} />
      </label>
      <label className="flex flex-col gap-2 sm:col-span-2">
        <span className="font-display text-base font-bold">{t.notes}</span>
        <textarea id="notes" name="notes" rows={4} className={`${field} h-auto py-3`} />
      </label>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <button
          type="submit"
          className="inline-flex h-14 items-center gap-3 self-start bg-signal px-6 font-display font-bold text-ink transition-transform active:scale-[0.98]"
        >
          <Mail className="size-4" />
          {t.submit}
        </button>
        <p className="text-muted-foreground">{dict.contactPage.response}</p>
        {message && (
          <div className="flex flex-col gap-3 bg-surface-2 p-4" role="status">
            <p>{t.opened}</p>
            <p className="text-muted-foreground">
              {t.noDraft}{" "}
              <a href={contact.emailHref} className="font-bold text-signal hover:underline">
                {contact.email}
              </a>
            </p>
            <pre className="whitespace-pre-wrap break-words bg-surface p-3 text-base">{message}</pre>
            <button
              type="button"
              onClick={copyMessage}
              className="h-11 self-start bg-surface-3 px-4 font-display font-bold transition-colors hover:bg-signal hover:text-ink"
            >
              {copied ? t.copied : t.copy}
            </button>
          </div>
        )}
      </div>
    </form>
  );
}

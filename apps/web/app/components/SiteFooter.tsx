import { contact } from "../lib/contact";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>&copy; {new Date().getFullYear()} Toppenberg &amp; Niemann</span>
        <span className="flex flex-wrap gap-x-4">
          <a href={contact.phoneHref} className="hover:text-foreground">{contact.phone}</a>
          <a href={contact.emailHref} className="hover:text-foreground">{contact.email}</a>
        </span>
      </div>
    </footer>
  );
}

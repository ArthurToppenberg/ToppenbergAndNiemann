export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-3xl flex-col gap-1 px-6 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>&copy; {new Date().getFullYear()} Toppenberg &amp; Niemann</span>
        <span>DJ &amp; event bookings</span>
      </div>
    </footer>
  );
}

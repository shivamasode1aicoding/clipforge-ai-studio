import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { AdSlot } from "./AdSlot";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1 text-sm sm:gap-4">
          <a href="/#how" className="hidden rounded-md px-2 py-1 text-muted-foreground hover:text-foreground sm:inline">How it works</a>
          <a href="/#faq" className="hidden rounded-md px-2 py-1 text-muted-foreground hover:text-foreground sm:inline">FAQ</a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const links = [
    { to: "/privacy", label: "Privacy Policy" },
    { to: "/terms", label: "Terms" },
    { to: "/contact", label: "Contact" },
    { to: "/copyright", label: "Copyright Policy" },
  ] as const;
  return (
    <footer className="mt-24 border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-2">
          <Logo />
          <p className="text-sm text-muted-foreground">Free, account-free AI video clipping.</p>
        </div>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="text-muted-foreground hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="pb-8 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} ClipForge AI</p>
    </footer>
  );
}

/** Page frame with desktop side ad rails (xl+) kept clear of the main controls. */
export function PageFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <SiteHeader />
      <div className="mx-auto flex max-w-[1600px] justify-center gap-8 px-0 xl:px-6">
        <div className="sticky top-24 hidden h-fit pt-10 2xl:block">
          <AdSlot variant="side" />
        </div>
        <main className="min-w-0 flex-1">{children}</main>
        <div className="sticky top-24 hidden h-fit pt-10 xl:block">
          <AdSlot variant="side" />
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-ad-border bg-ad px-3 py-1 text-xs font-semibold uppercase tracking-wider text-foreground">
      Demonstration only
    </span>
  );
}

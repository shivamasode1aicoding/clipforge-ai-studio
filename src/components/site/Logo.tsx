import { Link } from "@tanstack/react-router";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-primary" />
        <rect x="20" y="12" width="24" height="40" rx="6" fill="none" className="stroke-primary-foreground" strokeWidth="4" />
        <path d="M29 25l10 7-10 7z" className="fill-accent" />
      </svg>
      <span>
        ClipForge <span className="text-primary">AI</span>
      </span>
    </Link>
  );
}

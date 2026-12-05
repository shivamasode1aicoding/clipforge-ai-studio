import type { ReactNode } from "react";
import { PageFrame } from "./SiteChrome";
import { AdSlot } from "./AdSlot";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <PageFrame>
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="font-display text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Draft text — review with a legal professional before launch.</p>
        <div className="mt-8 space-y-4 leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground">
          {children}
        </div>
        <div className="mt-12 flex justify-center">
          <AdSlot variant="content" className="hidden md:flex" />
          <AdSlot variant="mobile" className="md:hidden" />
        </div>
      </article>
    </PageFrame>
  );
}

export function legalHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — ClipForge AI` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — ClipForge AI` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

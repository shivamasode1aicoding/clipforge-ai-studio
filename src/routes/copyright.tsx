import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/site/LegalPage";

export const Route = createFileRoute("/copyright")({
  head: () => legalHead("Copyright Policy", "How ClipForge AI handles copyright and takedown requests."),
  component: () => (
    <LegalPage title="Copyright Policy">
      <p>Only process videos you own or have the rights holder&apos;s permission to use. Some platforms forbid downloading their content; our server will reject sources we cannot lawfully process.</p>
      <h2>Takedown requests</h2>
      <p>If you believe your work was processed without permission, contact us with the details. Because files are deleted automatically, most content is gone within a short time.</p>
    </LegalPage>
  ),
});

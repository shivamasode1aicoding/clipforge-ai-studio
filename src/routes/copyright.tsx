import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/site/LegalPage";

export const Route = createFileRoute("/copyright")({
  head: () => legalHead("Copyright Policy", "How ClipForge AI handles copyright and takedown requests."),
  component: () => (
    <LegalPage title="Copyright Policy">
      <p>Only process videos you own or have the rights holder&apos;s permission to use. Some platforms forbid downloading their content; our server will reject sources we cannot lawfully process.</p>
      <h2>Takedown requests</h2>
      <p>If you believe your work was processed without permission, email <a href="mailto:clipforgeai.contact@gmail.com" className="break-all font-medium text-primary underline underline-offset-4">clipforgeai.contact@gmail.com</a> with the source link, a description of your work, and evidence that you own the rights or represent the rights holder. Files are intended to be deleted automatically after a short time.</p>
    </LegalPage>
  ),
});

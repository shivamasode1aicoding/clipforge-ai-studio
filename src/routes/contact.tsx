import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/site/LegalPage";

export const Route = createFileRoute("/contact")({
  head: () => legalHead("Contact", "How to contact the ClipForge AI team."),
  component: () => (
    <LegalPage title="Contact">
      <p>Questions, feedback or reports? Email <a href="mailto:clipforgeai.contact@gmail.com" className="break-all font-medium text-primary underline underline-offset-4">clipforgeai.contact@gmail.com</a>.</p>
      <p>We do not collect email addresses through this site, so there is no contact form.</p>
    </LegalPage>
  ),
});

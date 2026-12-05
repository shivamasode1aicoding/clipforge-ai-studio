import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/site/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () => legalHead("Terms", "Terms of use for ClipForge AI."),
  component: () => (
    <LegalPage title="Terms">
      <p>By using ClipForge AI you agree to only submit videos you own or have permission to use, and not to use the service for unlawful content.</p>
      <h2>Free service</h2>
      <p>The service is free and provided as is. Each job includes two free downloads. We may limit usage to keep the service available for everyone.</p>
      <h2>Your content</h2>
      <p>You keep all rights to your videos. You give us permission to process them only to create your clips.</p>
    </LegalPage>
  ),
});

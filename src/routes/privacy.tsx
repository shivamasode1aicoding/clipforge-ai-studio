import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/site/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => legalHead("Privacy Policy", "How ClipForge AI handles videos and technical data."),
  component: () => (
    <LegalPage title="Privacy Policy">
      <p>ClipForge AI has no accounts. We do not collect your name, email address or payment details, and we do not build user profiles.</p>
      <h2>What we process</h2>
      <p>To make clips we temporarily process the video you upload or link to. We also process a temporary job identifier and essential technical information, such as IP address, browser type and error logs, to operate the service, prevent abuse and fix problems.</p>
      <h2>Storage and deletion</h2>
      <p>Videos and generated clips are kept in private cloud storage only while needed and are deleted automatically after a short period. We do not keep a permanent video library.</p>
      <h2>Advertising</h2>
      <p>The site shows clearly marked ads. Ad providers may use cookies subject to your consent where required.</p>
    </LegalPage>
  ),
});

import { createFileRoute } from "@tanstack/react-router";
import { Captions, Clock, Download, Scissors, ShieldCheck, Smartphone, Sparkles, Trash2, UserX } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageFrame } from "@/components/site/SiteChrome";
import { ClipForm } from "@/components/site/ClipForm";
import { AdSlot } from "@/components/site/AdSlot";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ClipForge AI — Turn Long Videos Into Viral-Style Shorts" },
      { name: "description", content: "Paste a link or upload a video and get vertical, captioned short clips. Free, no account needed." },
      { property: "og:title", content: "ClipForge AI — Turn Long Videos Into Viral-Style Shorts" },
      { property: "og:description", content: "Free, account-free AI clipping for long videos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  { title: "Add your video", text: "Paste a supported link or upload an MP4, MOV or WEBM file." },
  { title: "AI finds the moments", text: "Our cloud pipeline transcribes the audio and picks the most engaging parts." },
  { title: "Download your shorts", text: "Get vertical, captioned clips ready for Reels, Shorts and TikTok." },
];

const features = [
  { icon: Sparkles, title: "AI highlight detection", text: "Moments are chosen from the transcript, not at random." },
  { icon: Smartphone, title: "Vertical 9:16 format", text: "Clips are reframed for phone screens." },
  { icon: Captions, title: "Automatic captions", text: "Readable subtitles burned into every clip." },
  { icon: UserX, title: "No account", text: "No sign-up, login, email or payment." },
  { icon: Trash2, title: "Auto-deleted", text: "Videos and clips are removed after a short time." },
  { icon: Download, title: "Free downloads", text: "Two free downloads per job." },
];

const faqs = [
  { q: "Is ClipForge AI really free?", a: "Yes. Each job includes two free clip downloads. There are no plans, subscriptions or payments. The site is supported by clearly marked ads." },
  { q: "Do I need an account?", a: "No. There is no sign-up, login, profile or email collection." },
  { q: "What happens to my video?", a: "Your video is stored temporarily in private storage only while it is processed. The source video and generated clips are deleted automatically after a short period. We keep a temporary job identifier and essential technical information (such as error logs) needed to run the service." },
  { q: "Which links are supported?", a: "You can paste a link, and our server decides whether that source can be processed. Some platforms restrict downloads; in that case, upload a file you own instead." },
  { q: "Which files can I upload?", a: "MP4, MOV and WEBM videos." },
  { q: "Can I clip someone else's video?", a: "Only if you own it or have permission from the rights holder. See our Copyright Policy." },
];

function Index() {
  return (
    <PageFrame>
      <section className="bg-hero px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div className="space-y-5 text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" /> Free · No account · Auto-deleted
            </span>
            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Turn Long Videos Into <span className="text-primary">Viral-Style</span> Shorts.
            </h1>
            <p className="mx-auto max-w-xl text-lg text-muted-foreground lg:mx-0">
              Paste a link or upload a video. ClipForge AI finds the best moments, reframes them vertically and adds captions, so you can post in minutes.
            </p>
          </div>
          <ClipForm />
        </div>
      </section>

      <div className="flex justify-center px-4 xl:hidden">
        <AdSlot variant="mobile" />
      </div>

      <section id="how" className="mx-auto max-w-5xl scroll-mt-20 px-4 pt-20 sm:px-6">
        <h2 className="text-center font-display text-3xl font-bold tracking-tight">How it works</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl border bg-card p-6 shadow-sm">
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent font-display font-bold text-accent-foreground">{i + 1}</span>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-20 sm:px-6">
        <h2 className="text-center font-display text-3xl font-bold tracking-tight">Features</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border bg-card p-6 shadow-sm">
              <f.icon className="size-6 text-primary" />
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-center px-4 pt-16">
        <AdSlot variant="content" />
      </div>

      <section className="mx-auto max-w-5xl px-4 pt-16 sm:px-6">
        <div className="grid gap-6 rounded-3xl border bg-card p-6 sm:p-10 md:grid-cols-[auto_1fr]">
          <Clock className="size-10 text-primary" />
          <div>
            <h2 className="font-display text-2xl font-bold">Temporary processing, automatic deletion</h2>
            <p className="mt-2 text-muted-foreground">
              Your video lives in private cloud storage only while clips are made, then it and the clips are deleted automatically. We don't build a video library or user profile. To run the service we do need a temporary job ID and essential technical information, such as request logs used to prevent abuse and fix errors.
            </p>
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pt-20 sm:px-6">
        <h2 className="text-center font-display text-3xl font-bold tracking-tight">FAQ</h2>
        <Accordion type="single" collapsible className="mt-8">
          {faqs.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <div className="flex justify-center px-4 pt-12">
        <Scissors className="sr-only" />
      </div>
    </PageFrame>
  );
}

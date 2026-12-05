# ClipForge AI Studio

Build the frontend for ClipForge AI, a simple, free, account-free AI video clipping website.

Product purpose

Visitors can paste a supported video URL OR upload their own video file. They click Generate Clips. The backend will later process the video with cloud AI and generate vertical short videos.

This is a simple website, not a SaaS dashboard.

Homepage

Create a clean, modern, responsive homepage with:

ClipForge AI logo.

Headline: "Turn Long Videos Into Viral-Style Shorts."

Short explanation of the service.

Two input modes: "Video URL" and "Upload Video".

URL input field.

File upload area with drag-and-drop.

Generate Clips button.

Supported format and source-permission information.

How it works section.

Features section.

FAQ section.

Footer with Privacy Policy, Terms, Contact and Copyright Policy.

Upload interface

Support these frontend file types initially:

MP4

MOV

WEBM

Show selected filename, file size, upload progress and remove-file control. Do not assume the upload is complete until the backend confirms it.

For URL input, validate basic URL formatting, but leave final source and permission validation to the backend.

Processing page

Create a processing screen with these stages:

Validating video

Uploading or fetching video

Transcribing audio

Finding interesting moments

Creating vertical clips

Adding captions

Rendering final videos

Use real backend job status once connected. Until then, clearly label any preview as a demonstration. Never pretend real AI processing has occurred.

Results page

Create attractive vertical video cards with:

Video preview area.

Clip title.

Clip duration.

Download button.

Download counter showing two free downloads remaining at the beginning.

Clear message when the two free downloads are used.

An optional "Watch an Ad to Unlock One More Download" button for future rewarded-ad integration.

Do not simulate successful downloads or rewarded ads.

Advertising layout

Add clearly marked banner-ad placeholders in suitable page areas:

Desktop side banner area.

Responsive mobile ad area.

Content-page advertising area.

Do not place ads over the URL input, upload button, Generate Clips button or download controls. Do not add forced ads or automatic refresh.

Create a separate rewarded-ad placeholder in the results experience. It must remain disabled until a real rewarded-ad provider is integrated and verified.

Privacy and account-free design

No sign-up.

No login.

No user profile.

No payment page.

No subscription.

No email collection.

No permanent video library.

Explain temporary video processing and automatic deletion.

Do not claim that absolutely no data is processed: temporary job identifiers and essential technical information may be needed to operate the service.

Visual design

Premium but simple SaaS appearance.

Dark and light themes.

Responsive on desktop, tablet and mobile.

Modern typography and clean spacing.

Rounded cards and subtle shadows.

Attractive vertical video previews.

Accessible buttons and forms.

Clear loading, success and error states.

Technical requirements

Build the frontend as a clean, maintainable project that can later connect to:

Supabase backend.

Cloudflare R2 private object storage.

Modal Python cloud worker.

A real AI transcription and highlight-detection pipeline.

A verified rewarded-ad provider.

Do not put API keys or secrets in frontend code.

Do not implement local video processing. Do not use browser-based FFmpeg. Do not run AI models on the visitor's device.

Do not build authentication, user accounts, pricing, subscriptions or unnecessary dashboards.

First complete the frontend, check all pages and responsive layouts, and explain which features are visual placeholders awaiting backend integration.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1a885e3d-e0cf-52db-89ce-dc2176774f07).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

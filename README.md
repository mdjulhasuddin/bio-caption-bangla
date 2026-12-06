# Bio Caption Bangla

Bio Caption Bangla is a Bangla-language web app for creating social media bios, captions, and status text. It helps Bangla-speaking users generate platform-ready text for Facebook, Instagram, TikTok, YouTube, WhatsApp, X, LinkedIn, Telegram, and other social platforms.

## Features

- Platform-specific Bangla bio generation
- Caption and status text generation for social media
- Public statuses with platform and mood badges
- Shareable image generation from bio, caption, or status text
- Blog, profile, dashboard, and admin pages
- Bangla-first interface using bn-BD language settings

## Tech Stack

- React 18
- TypeScript
- Vite
- React Router
- Tailwind CSS
- shadcn-ui and Radix UI components
- Supabase and Supabase Edge Functions
- React Query
- React Hook Form and Zod

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Scripts

- `npm run dev` starts the Vite development server.
- `npm run build` creates a production build.
- `npm run build:dev` creates a development-mode build.
- `npm run lint` runs ESLint.
- `npm run preview` previews the production build.

## Backend

The app uses Supabase for data and Edge Functions, including bio generation, bio image generation, public statuses, contact email, notifications, and sitemap-related functions. Configure your own Supabase project and environment variables before deploying a copy of this app.

## License

This project is licensed under the MIT License. See the LICENSE file for details.

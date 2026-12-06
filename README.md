<p align="center">
  <img src="teazo-site/public/TEAZO_logo.svg" alt="TEAZO logo" width="180">
</p>

<h1 align="center">TEAZO — Bubble Tea Business Platform</h1>

<p align="center">
  A website and administration platform built for TEAZO.
</p>

<p align="center">
  <a href="https://teazous.com">Visit the Website</a> ·
  <a href="docs/DEV-GUIDE.md">Developer Guide</a> ·
  <a href="docs/AUTOMATED-TESTING.md">Testing Guide</a>
</p>

---

## Overview

TEAZO is a full-stack website and administration platform developed for
TEAZO, a bubble tea business in San Francisco. The public website lets
customers explore the menu, learn about the business, view gallery media
and events, find delivery options, and place orders through Square. The
administration portal allows authorized staff to manage website content,
gallery media, menu-related settings, and other business information.

The application was created as a California State University, Sacramento
senior project to give the client a dedicated online presence that reflects
the TEAZO brand and gives staff more control over the information customers
see.

## Product Demonstrations

### Public Website

Explore the customer-facing pages, including the menu, gallery, events,
delivery information, and contact page.


https://github.com/user-attachments/assets/8ab1adff-e183-48c7-8b9c-20c29af83a9c


https://github.com/user-attachments/assets/5dc56d3a-814f-4f26-859d-8aac58987c5c


### Administration Portal

See the administrator login and navigation through the tools used to
manage the website.


https://github.com/user-attachments/assets/cfac9c42-2bf3-49f8-bbb8-93f82df48d58


## Features

### Public Website

- Responsive pages for desktop and mobile devices.
- Menu browsing with item details and customization.
- Shopping cart and Square-hosted checkout.
- A static PDF menu.
- Gallery images and videos.
- Event information and delivery links.
- Business information, hours, social links, and a contact form.

### Administration Portal

- Protected administrator pages with role-based access.
- Google sign-in and email/password authentication.
- Website content management for business information, hours, social
  links, and other public content.
- Gallery media management.
- Menu and event administration.
- Administrator account management for authorized users.

## Technologies

| Area | Technologies |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS |
| Backend | Next.js route handlers and Cloudflare Worker |
| Database | Cloudflare D1 |
| File storage | Cloudflare R2 |
| Authentication | NextAuth/Auth.js, Google OAuth, email and password |
| Ordering | Square API and Square-hosted checkout |
| Email | Brevo |
| Bot protection | Cloudflare Turnstile |
| Hosting | Vercel and Cloudflare |
| Testing | Vitest, React Testing Library, Playwright |

## Getting Started

The application consists of a Next.js website and a Cloudflare Worker
that provides access to the database and file storage. For complete
setup instructions, including authentication, Square, environment
variables, and troubleshooting, see the
[Developer Guide](docs/DEV-GUIDE.md).

### Prerequisites

- Node.js **22.13 or newer**
- npm
- Git
- Git Bash on Windows, as recommended by the Developer Guide

Some features require additional configuration, including Google OAuth
credentials or a Square sandbox token. You do not need production
credentials to set up the local database and storage.

### 1. Clone the repository

```bash
git clone https://github.com/W-Sammy/Teazo-Site.git
cd Teazo-Site
```

### 2. Set up the local database and storage

From the repository root:

```bash
cd teazo-d1-proxy
npm install
npm run db:migrate:local
```

Create a `.dev.vars` file in `teazo-d1-proxy/` containing:

```ini
PROXY_TOKEN=local-dev-token
```

Start the local Worker:

```bash
npm run dev
```

Leave this terminal running. The Worker normally runs at
`http://127.0.0.1:8787`.

### 3. Configure and start the website

Open a second terminal. Create `teazo-site/.env.local` with:

```ini
D1_PROXY_URL=http://127.0.0.1:8787
PROXY_TOKEN=local-dev-token
R2_PUBLIC_BASE=http://127.0.0.1:8787/media
```

The proxy token must match the value in `teazo-d1-proxy/.dev.vars`.

From the repository root, install the application dependencies and start
the development server:

```bash
cd teazo-site
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For local administrator access, Square integration, and additional
environment variables, follow the
[Developer Guide](docs/DEV-GUIDE.md). Keep credentials and local
environment files out of Git.

## Testing

Run the following commands from the `teazo-site/` directory.

### Vitest

Run the unit, component, API, and database tests:

```bash
npm test
```

For a full run with limited worker concurrency:

```bash
npm test -- --maxWorkers=2 --reporter=dot
```

### Playwright

Install Chromium and run the browser tests:

```bash
npx playwright install chromium
npx playwright test --project=chromium
```

Some browser tests require a local database, configured content, or an
authenticated administrator session. Playwright can start the local
Next.js server automatically when one is not already running.

Vitest and Playwright run separately. Automated tests cover selected
workflows and do not replace manual testing of browsers and live
integrations. See the [Automated Testing Guide](docs/AUTOMATED-TESTING.md)
for prerequisites, individual test commands, and coverage limitations.

## Building and Deployment

To check a production build locally, run the following from
`teazo-site/` after completing the required configuration:

```bash
npm run build
npm run start
```

The production website uses Vercel for the Next.js application and
Cloudflare for the Worker, D1 database, and R2 storage. Deploying a
separate instance requires configuring those services, their bindings,
environment variables, authentication, and any required integrations.

See the [Developer Guide](docs/DEV-GUIDE.md) for the application
configuration and the section on how changes reach production.

## Team

### Developers

- [Sammy Wong](https://github.com/W-Sammy)
- [Juan Campos Romero](https://github.com/Alexeitor292)
- [Binyi Chen](https://github.com/BCHEN99767)
- [Kaylina Kwong](https://github.com/mooneity)
- [Ben Paepke](https://github.com/Dfectv)
- [Steven Inouye](https://github.com/phtevesn)
- [West Mccabe](https://github.com/West04)

### Client

- Karen Ho — Founder and Owner of TEAZO

## Links

- **Website:** [teazous.com](https://teazous.com)
- **Repository:** [W-Sammy/Teazo-Site](https://github.com/W-Sammy/Teazo-Site)
- **Developer Guide:** [docs/DEV-GUIDE.md](docs/DEV-GUIDE.md)
- **Automated Testing Guide:** [docs/AUTOMATED-TESTING.md](docs/AUTOMATED-TESTING.md)

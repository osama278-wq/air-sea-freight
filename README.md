# FreightIQ Agent

Single-page procurement freight intelligence web application for teams in Muscat, Oman. Upload a supplier purchase order PDF to calculate cargo metrics, compare indicative sea and air freight options to Muscat, and prepare RFQ email drafts via an n8n webhook backend.

## Features

- **Purchase Order Upload**: Drag-and-drop single PDF upload (max 20 MB), fixed Muscat destination, optional overrides (origin, cargo ready date, Incoterm, preferred mode, notes), and a built-in Ningbo → Muscat **Demo** preview.
- **Progress Tracking**: Timed 4-step workflow view with 300-second request timeout and cancellation support.
- **Results Workspace**: Cargo summary stats, goods line items with Dangerous Goods flags, lane summary and recommendation, score-sorted provider comparison with Top 3 highlighting, RFQ email draft cards (Copy & Open Gmail drafts), sources, JSON export, and clean print/PDF layout.
- **Local History**: Saves the last 10 results in `localStorage` with a slide-over History drawer.

## Local Development

### Prerequisites

- Node.js 20+ and npm

### Setup & Run

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local environment file from `.env.example`:

   ```bash
   cp .env.example .env
   ```

   Set both variables in `.env`:

   ```env
   VITE_N8N_WEBHOOK_URL=https://your-n8n-instance.example.com/webhook/freightiq
   VITE_FREIGHTIQ_KEY=your-shared-freightiq-key
   ```

   *(Note: You can preview the app using the **Demo** button even before configuring `.env`.)*

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Build for production and preview locally:

   ```bash
   npm run build
   npm run preview
   ```

   The production bundle is output to the `dist` directory.

## Deploying as a Render Static Site

1. Push this repository to GitHub or GitLab.
2. In the [Render Dashboard](https://dashboard.render.com), click **New +** → **Static Site** and connect your repository.
3. Configure the build settings:
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Under **Environment**, add the following environment variables:
   - `VITE_N8N_WEBHOOK_URL` — Full HTTPS URL of your n8n webhook endpoint
   - `VITE_FREIGHTIQ_KEY` — Shared key expected by your n8n webhook
5. Under **Redirects/Rewrites**, add a SPA fallback rewrite rule:
   - **Source**: `/*`
   - **Destination**: `/index.html`
   - **Action**: `Rewrite`
6. Click **Create Static Site**. Render will install dependencies, build into `dist`, and serve the application.

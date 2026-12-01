# WhatsApp — Mobile-first UI Demo

A lightweight WhatsApp-inspired messaging interface built with semantic HTML, CSS, and vanilla JavaScript. The project is configured to publish through GitHub Pages.

> **Scope:** this repository reads WhatsApp contacts and messages from the configured Supabase project and listens for database changes through Supabase Realtime. Sending WhatsApp messages is not connected from the browser; outbound delivery remains a separate server-side workflow.

## Features

- Responsive WhatsApp-inspired chat layout
- Mobile conversation navigation and desktop two-panel layout
- Live contact and message data loaded from Supabase
- Search chats and filter by All, Unread, Favorites, and Groups
- Message composer UI (outbound sending not yet connected)
- New-chat contact picker
- Lightweight dialogs and toast feedback
- Supabase JavaScript client initialized in the browser with the project publishable key
- Reads `whatsapp_contact` and `whatsapp_messages` using Supabase JS SDK
- Subscribes to INSERT, UPDATE, and DELETE changes on both tables via Supabase Realtime
- GitHub Actions workflow for GitHub Pages

## Project structure

```text
.
├── .github/
│   └── workflows/
│       └── pages.yml
├── app.js
├── index.html
├── styles.css
└── README.md
```

## Run locally

No package manager or build step is required.

1. Clone the repository.
2. Open `index.html` in a browser, or serve the folder with any static HTTP server.
3. For example, with Python installed:

   ```bash
   python -m http.server 8000
   ```

4. Visit `http://localhost:8000`.

## GitHub Pages

The workflow at `.github/workflows/pages.yml` deploys the repository root whenever changes are pushed to `main`, and can also be started manually.

1. Open the repository **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions** if it is not already selected.
3. Open the **Actions** tab and check the **Deploy static site to GitHub Pages** workflow.
4. After a successful deployment, the workflow's deployment job exposes the published page URL.

The workflow uses the official GitHub Pages Actions:
- `actions/configure-pages@v5`
- `actions/upload-pages-artifact@v3`
- `actions/deploy-pages@v4`

## Supabase data access

The browser client reads:
- `public.whatsapp_contact`
- `public.whatsapp_messages`

Realtime subscriptions listen for all row changes on both tables and refresh the displayed conversation data. The client does not write to these tables or send WhatsApp messages.

**Database access note:** the current database has RLS enabled, but its existing policies for `anon` and `authenticated` are permissive `ALL` policies. This means the database currently allows more than the read-only operations performed by this UI. Review those policies before treating the public client as a production security boundary.

## Responsive behavior

- **Mobile (up to 600px):** chat list and conversation are separate full-screen views; opening a chat navigates into the conversation and the back control returns to the list.
- **Tablet and desktop:** chat list and active conversation are displayed side by side.
- The application shell uses a fixed-height viewport layout with internal scrolling for the chat list and message history.

## Customization

- Edit sample contacts and messages in `app.js`.
- Update colors, spacing, breakpoints, and component styles in `styles.css`.
- Update the document shell and accessible labels in `index.html`.

## Supabase client configuration

The browser client is initialized in `app.js` using the Supabase project URL and its **publishable** API key. The key is intended for public client-side use; never put a Supabase secret or legacy `service_role` key in browser code.

The initialized client is exposed as `window.supabaseClient`. The app loads contacts and messages from `public.whatsapp_contact` and `public.whatsapp_messages`, then refreshes the conversation list when Realtime reports database changes. The browser does not insert, update, or delete message rows.

## Future integration

A real messaging product still requires wiring the UI to the existing Supabase Edge Functions and data model, plus WhatsApp Cloud API credentials and webhook handling. Privileged WhatsApp tokens must remain server-side. Database access must continue to follow the project's existing server-mediated access model and policies.
# WhatsApp — Mobile-first UI Demo

A lightweight WhatsApp-inspired messaging interface built with semantic HTML, CSS, and vanilla JavaScript. The project is configured to publish through GitHub Pages.

> **Scope:** this repository currently contains a front-end interface demo. The Supabase browser client is initialized with the project's URL and publishable key, but the UI is not yet wired to database tables or WhatsApp Cloud API. Conversations and messages remain in browser memory only; it does not send real messages.

## Features

- Responsive WhatsApp-inspired chat layout
- Mobile conversation navigation and desktop two-panel layout
- Sample contact list and conversation history
- Search chats and filter by All, Unread, Favorites, and Groups
- Local demo message composer
- New-chat contact picker
- Lightweight dialogs and toast feedback
- Supabase JavaScript client initialized in the browser with the project publishable key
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

The initialized client is exposed as `window.supabaseClient` for subsequent frontend integration. This change only configures the client; it does not yet read or write application data.

## Future integration

A real messaging product still requires wiring the UI to the existing Supabase Edge Functions and data model, plus WhatsApp Cloud API credentials and webhook handling. Privileged WhatsApp tokens must remain server-side. Database access must continue to follow the project's existing server-mediated access model and policies.
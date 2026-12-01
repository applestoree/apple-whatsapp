# WhatsApp — Mobile-first UI Demo

A lightweight WhatsApp-inspired messaging interface built with semantic HTML, CSS, and vanilla JavaScript. The project is configured to publish through GitHub Pages.

> **Scope:** this repository currently contains a front-end interface demo. Conversations and messages are stored in browser memory only. It is not connected to WhatsApp Cloud API, Meta, or Supabase, and it does not send real messages.

## Features

- Responsive WhatsApp-inspired chat layout
- Mobile conversation navigation and desktop two-panel layout
- Sample contact list and conversation history
- Search chats and filter by All, Unread, Favorites, and Groups
- Local demo message composer
- New-chat contact picker
- Lightweight dialogs and toast feedback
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

## Future integration

A real messaging product requires a separately scoped backend integration, including WhatsApp Cloud API credentials and webhook handling, secure server-side token storage, message persistence, and the appropriate Supabase schema and access policies. None of those services or credentials are included in this static demo.
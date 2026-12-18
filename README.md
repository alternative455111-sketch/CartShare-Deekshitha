# CartShare

CartShare is a responsive, browser-based shared shopping cart for roommates, classmates, office teams, and travel groups. It keeps a room’s list, activity, and item attribution together and provides a print-friendly subtotal receipt.

## Run locally

No build step or package installation is required.

1. Download or clone this repository.
2. Open `index.html` in a modern browser, or serve this folder with any static file server.
3. Enter a display name and choose **Create a new room**. Copy the room code and open the same site in another tab to join it.

For GitHub Pages, Netlify, or Vercel, publish the repository as a static site with the project root as the site root.

## Features

- Create a unique six-character room code or join an existing room on the same browser/device.
- Add and remove cart items with quantity, unit price, and the name of the person who added them.
- Persist each room’s cart and activity log in `localStorage`.
- Synchronize changes between tabs on the same browser origin using the browser `storage` event.
- Show a live activity feed and a shopper list inferred from room activity.
- Track progress toward the $75 free-delivery goal.
- Print a clean receipt using the browser print dialog; print styles omit controls and collaboration panels.
- Responsive mobile/desktop layouts using CSS Flexbox/Grid, Bootstrap 5.3.3 utilities, accessible form labels, and status messages.

## Project structure

```text
CartShare/
├── assets/
│   └── cartshare-mark.svg
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── index.html
└── README.md
```

## Storage and collaboration notes

This version intentionally uses browser storage rather than a backend. Room data is shared across tabs that use the same browser profile and exact site origin. It is not synchronized between different devices, browser profiles, or users through a public deployment. Room data remains in that browser until its site data is cleared. A production multi-device version needs a hosted database and a real-time service with room access controls.

When testing a deployed copy, open two tabs at the same deployed URL and join with the displayed room code. A code created on a different device cannot be discovered by this local-storage-only prototype.

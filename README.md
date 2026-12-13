# Blink-Once__Quotation-Maker

## Shared bill storage

Saved quotations, wedding receipts, and proforma invoices are stored by the server in `Saved Quotations/<category>/quotations_data.json`. The browser only keeps a cache; it is not the source of truth. Existing browser-cached bills are merged into the server library when that browser next opens the app.

The API is provided by the Vite server, including production preview. For production, build the app and run the preview server (rather than serving `dist` as static files):

```sh
npm run build
npm run preview -- --host 0.0.0.0
```

The systemd service must run this Vite preview process, or another server implementing the same `/api/*` routes. Restarting a static-only web server will serve the UI but cannot make bills available across browsers.
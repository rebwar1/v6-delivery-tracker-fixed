# Route Ledger

A daily work, expense, and debt tracker built for delivery drivers. Log
each shift, track what you spend, watch debts shrink, and get automatic
weekly/monthly/yearly reports — all offline, all on your phone, in £.

## What it does

- **Daily work log** — record whether you worked, hours worked, and
  income earned (£) for any day.
- **Expense tracker** — log fuel, car repair, food, and other costs.
  Each expense has an **"Affects earnings?"** toggle:
  - **Yes** → subtracted from income in your profit figures
  - **No** → tracked as a "non-profit expense", only counted if you
    look at "full profit"
- **Monthly payments** — a separate section for recurring fixed costs
  (rent, car insurance, road tax, loan repayments). Each one repeats
  automatically every month, has a due day and a paid/unpaid toggle
  for the current month, and its own "affects profit" switch.
- **Debt / loan tracker** — track what you owe, log repayments, and
  watch the remaining balance count down.
- **Dashboard** — switchable **Week / Month / Year** view with
  previous/next navigation, showing:
  - **Basic profit** = income − expenses marked "affects earnings"
  - **Full profit** = basic profit − non-profit expenses − monthly
    payments (monthly payments are included for Month/Year views;
    Year multiplies them ×12)
  - hours worked, days worked, average hourly rate, and total debt
    remaining
- **History** — switchable **Daily / Weekly / Monthly / Yearly**
  views. Daily shows every entry with edit/delete; Weekly, Monthly,
  and Yearly show the same profit breakdown as the dashboard,
  aggregated per period.
- **Backup** — tap the gear icon to export all your data as a `.json`
  file, or import one to restore everything (entries, expenses,
  monthly payments, debts).
- **Receipt scanner** — on the Expenses tab, tap "Scan receipt" to take
  a photo. Claude reads the amount, date, category, and merchant name
  and pre-fills the form for you to check and save. The photo itself is
  also saved to Cloudinary, organized into folders by month (e.g.
  "receipts/March 2026"), with a link kept alongside the expense. This
  feature needs an internet connection and two small API keys (see
  [Receipt scanner setup](#receipt-scanner-setup) below) — everything
  else in the app works fully offline.

All data is stored locally in the browser (`localStorage`), so the app
works fully offline once installed. Nothing is sent to a server, except
the receipt photo when you use the scan feature (sent only to Claude's
API to read it, and to Cloudinary to store it, both via your own
Netlify Functions).

## Project structure

```
delivery-tracker/
├── index.html
├── vite.config.js          # build + PWA (manifest, service worker) config
├── netlify.toml             # Netlify build + functions config
├── netlify/
│   └── functions/
│       ├── scan-receipt.js   # serverless function: reads receipts via Claude vision
│       └── upload-receipt.js # serverless function: saves receipt photos to Cloudinary
├── public/
│   └── icons/               # app icons (home screen / splash)
└── src/
    ├── main.jsx              # React entry point
    ├── App.jsx                # tab navigation, header, settings sheet
    ├── index.css              # design tokens + all component styles
    ├── models/
    │   └── models.js          # data shapes (DayEntry, Expense, MonthlyPayment, Debt) + categories
    ├── storage/
    │   ├── db.js              # localStorage repositories (one per data type) + export/import
    │   └── useLedgerData.js   # React hook: load/save + CRUD operations
    ├── utils/
    │   ├── dateHelpers.js     # week/month/year range + period-grouping helpers
    │   ├── calculations.js    # income, expenses, basic/full profit, hours, debt math
    │   └── imageUtils.js      # resizes receipt photos before upload
    └── components/
        ├── Navigation.jsx        # bottom tab bar
        ├── Dashboard.jsx          # Week/Month/Year summary + profit breakdown
        ├── DailyEntryForm.jsx     # "Log" tab
        ├── ExpensesScreen.jsx     # "Expenses" tab — switches between sub-views below
        ├── ExpenseForm.jsx        #   one-off expenses (with affects-earnings toggle)
        ├── ReceiptScanner.jsx     #   "Scan receipt" camera button
        ├── MonthlyPayments.jsx    #   recurring monthly payments
        ├── DebtTracker.jsx        # "Debts" tab
        ├── HistoryView.jsx        # "History" tab — Daily/Weekly/Monthly/Yearly
        ├── SettingsSheet.jsx      # backup export/import
        └── Sheet.jsx              # shared bottom-sheet for edit/confirm dialogs
```

The **calculation logic** (`src/utils/calculations.js`) and **storage
layer** (`src/storage/db.js`) are completely separate from the UI
components, so either can be swapped out later without touching the
rest of the app — e.g. replacing `localStorage` with IndexedDB or a
cloud database like Supabase/Firebase.

## Running it locally

You'll need [Node.js](https://nodejs.org/) (v18 or newer).

```bash
npm install
npm run dev
```

This starts a local dev server (usually at `http://localhost:5173`).
Open that URL in your browser to use the app.

To create a production build:

```bash
npm run build
npm run preview   # serve the production build locally to test it
```

The production build is written to `dist/`.

## Installing on iPhone (PWA — no App Store needed)

This app is a **Progressive Web App**. Once it's running on a web
address (even a local network address), you can install it on your
iPhone home screen like a native app:

1. Build and deploy the `dist/` folder to any static host — e.g.
   [Vercel](https://vercel.com), [Netlify](https://netlify.com),
   [Cloudflare Pages](https://pages.dev), or even GitHub Pages. All of
   these have free tiers and a simple drag-and-drop or `git push`
   deploy flow.
2. Open the deployed URL in **Safari** on your iPhone.
3. Tap the **Share** button (square with an arrow).
4. Tap **Add to Home Screen**.
5. The app icon appears on your home screen and opens full-screen,
   with offline support, just like a native app.

> PWAs must be served over **HTTPS** (or `localhost`) for the service
> worker and "Add to Home Screen" install prompt to work — all the
> hosts listed above provide HTTPS automatically.

### Quick deploy options

- **Netlify Drop**: run `npm run build`, then drag the `dist/` folder
  onto [app.netlify.com/drop](https://app.netlify.com/drop) for an
  instant HTTPS URL. For repeat updates, claim/connect the site to your
  Netlify account so you can redeploy to the same URL from the Deploys
  tab.
- **Vercel**: `npx vercel --prod` from the project folder (after
  `npm run build`, or let Vercel run the build for you).
- **GitHub Pages**: push this repo to GitHub, enable Pages, and point
  it at the `dist/` output (or use a GitHub Action to build and
  deploy).

## Backing up your data

Your data lives only in this browser/app's local storage — nothing is
sent anywhere. To avoid losing it:

1. Open the app and tap the **gear icon** in the top right.
2. Tap **Export backup (.json)** to download a file with everything —
   day entries, expenses, monthly payments, and debts.
3. Save that file somewhere safe (Files app, iCloud, email to
   yourself).

To restore: open Settings → **Import backup (.json)** and pick a
previously exported file. This **replaces** all current data with the
contents of the backup.

## Receipt scanner setup

The "Scan receipt" button on the Expenses tab does two things:

1. **Reads the receipt** with Claude's vision API — pre-fills amount,
   date, category, and merchant name.
2. **Saves the photo** to Cloudinary, in a folder named after the
   receipt's month (e.g. `receipts/March 2026`), and stores the link
   with the expense.

Both steps need the internet and a small (pay-as-you-go) API key. Step
1 costs well under £1/month even with heavy daily use. Step 2 is free
for personal use — Cloudinary's free tier (25 GB storage/bandwidth) is
far more than years of receipt photos. Everything else in the app stays
free and fully offline. **If you skip step 2's setup, scanning still
works fine — you just won't get a saved photo.**

### 1. Get an Anthropic API key (for reading receipts)

1. Go to [console.anthropic.com](https://console.anthropic.com) and
   create a free account.
2. Under **Billing**, add a payment method (it's pay-as-you-go — no
   subscription, no minimum).
3. While you're there, set a **monthly spending limit** (e.g. £5 / $5)
   so you can never be charged more than that — see
   [docs.claude.com](https://docs.claude.com) for exactly where this
   lives in the console, as it can move around.
4. Go to **API Keys** and create a new key. Copy it — you'll only see
   it once.

### 2. Get Cloudinary credentials (for saving photos) — optional

1. Go to [cloudinary.com](https://cloudinary.com) and create a free
   account.
2. On your **Dashboard**, you'll see three values you need:
   - **Cloud name**
   - **API Key**
   - **API Secret** (click "reveal" to see it)

### 3. Add the keys to Netlify

1. In your Netlify dashboard, open your site → **Site configuration**
   → **Environment variables**.
2. Add these variables:
   - `ANTHROPIC_API_KEY` → your Anthropic key
   - `CLOUDINARY_CLOUD_NAME` → your Cloudinary cloud name
   - `CLOUDINARY_API_KEY` → your Cloudinary API key
   - `CLOUDINARY_API_SECRET` → your Cloudinary API secret
3. Save, then trigger a new deploy (drag the `dist` folder in again, or
   use **Deploys → Trigger deploy** if your site is connected to a
   repo).

These keys are only ever read by the functions in
`netlify/functions/` on Netlify's servers — never sent to the browser
or visible in the app's code. The Cloudinary upload is **signed**
server-side, so the API secret never leaves Netlify.

### 4. Try it

Open the app, go to **Expenses**, tap **Scan receipt**, and take a
photo. Within a few seconds the amount, date, category, and a note
should fill in, and a "Photo saved" badge should appear — review the
details and tap **Save expense**. The expense will then show a
"Receipt photo" link you can tap any time to view the original image,
and in Cloudinary's Media Library you'll see it filed under
`receipts/<Month Year>/`.

If reading the receipt fails, double-check `ANTHROPIC_API_KEY`. If the
data fills in but "Photo saved" never appears, double-check the three
`CLOUDINARY_*` variables — either way, saving the expense still works.

### Turning it off / cancelling

There's nothing to "cancel" — both services are pay-as-you-go with no
subscription. To stop using either at any point:

- **Stop tapping "Scan receipt"** — the rest of the app is unaffected.
- **Remove `ANTHROPIC_API_KEY`** in Netlify to disable receipt reading
  (the button will show a friendly "not configured" message).
- **Remove the `CLOUDINARY_*` variables** to stop saving photos (scans
  still work, just without a saved image).
- **Delete the keys/accounts** in either console at any time.

## Future upgrades (already designed for)

- **Cloud sync** — `src/storage/db.js` exposes a small repository API
  (`getAll`, `add`, `update`, `remove`, `replaceAll`) plus
  `exportAllData()` / `importAllData()`. Swap the localStorage calls
  inside for calls to Firebase/Supabase without changing any
  component.
- **Native iOS app** — the data models, calculations, and storage
  contract are framework-agnostic. Porting the UI to Expo / React
  Native means rebuilding the components in `src/components/` against
  the same `useLedgerData` hook and `src/utils/calculations.js`.

## Customizing

- **Currency**: the app is hardcoded to GBP (£) via `formatCurrency()`
  in `src/utils/calculations.js`. To support another currency, change
  the symbol and `toLocaleString` locale there.
- **Expense categories**: edit `EXPENSE_CATEGORIES` in
  `src/models/models.js`.
- **Monthly payment types**: edit `MONTHLY_PAYMENT_TYPES` in
  `src/models/models.js`.
- **Colors / fonts**: all design tokens live at the top of
  `src/index.css` as CSS variables (`--color-*`, `--font-*`).

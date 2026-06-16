---
name: gig-tracker
description: Voice-driven freelance time tracking and invoicing. Logs hours, generates invoice PDFs, emails clients, summarizes earnings, and calculates quarterly tax estimates.
version: 1.0.0
author: rabbit-r1-skillz
---

# GigTracker — OpenClaw Skill

GigTracker's R1 app handles all voice interaction and local data storage. The OpenClaw skill runs on your local machine and handles the parts that require disk access, PDF generation, and email delivery.

## What you need locally

### Required

- **Node.js 18+** — runtime for the OpenClaw skill server
- **OpenClaw** — the local bridge daemon that relays commands from R1 shared storage to your machine

### Optional but recommended

- **Puppeteer** (`npm install puppeteer`) — generates invoice PDFs from an HTML template
- **Nodemailer** or **Resend SDK** — sends invoices by email
- **SQLite** (`npm install better-sqlite3`) — persistent local database for all time entries and invoices

## Setup

### 1. Install OpenClaw

Follow the OpenClaw installation guide for your OS. Once installed, run:

```
openclaw start
```

OpenClaw polls R1 shared storage for commands and dispatches them to registered skills.

### 2. Register the gig-tracker skill

Copy `openclaw-skill.js` (see below) into your OpenClaw skills directory, typically `~/.openclaw/skills/gig-tracker.js`, then restart OpenClaw.

### 3. Configure environment variables

Create `~/.openclaw/skills/.env.gig-tracker` with:

```
# Email delivery (choose one)
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_USER=you@example.com
SMTP_PASS=yourpassword

# Or Resend (https://resend.com)
RESEND_API_KEY=re_xxxxxxxxxxxx

# From address shown on invoices
INVOICE_FROM=Your Name <you@example.com>

# Default hourly rate (used when no project rate is set)
DEFAULT_RATE=100

# Invoice PDF output directory
INVOICE_DIR=~/Documents/Invoices

# SQLite database path
DB_PATH=~/.openclaw/gig-tracker.db
```

### 4. Invoice template (optional)

Place a file at `~/.openclaw/skills/invoice-template.html`. The skill substitutes these tokens:

| Token | Value |
|-------|-------|
| `{{CLIENT_NAME}}` | Client full name |
| `{{INVOICE_NUMBER}}` | Auto-incremented invoice number |
| `{{INVOICE_DATE}}` | ISO date string |
| `{{DUE_DATE}}` | Due date (net-30 by default) |
| `{{ITEMS_HTML}}` | `<tr>` rows for each line item |
| `{{SUBTOTAL}}` | Subtotal before tax |
| `{{TOTAL}}` | Final amount |
| `{{YOUR_NAME}}` | From `INVOICE_FROM` env var |

If the template file is missing, the skill generates a plain-text invoice instead.

## Commands handled by this skill

The R1 app sends these commands via the OpenClaw bridge. All commands and responses flow through R1 shared storage — no direct network connection between the R1 device and your machine is required.

| Command | Params | Returns |
|---------|--------|---------|
| `sync` | `{}` | `{ projects, clients, invoices }` — merges remote state into device |
| `log-time` | `{ entry: { id, project, client, hours, date, note } }` | `{ ok: true }` |
| `create-invoice` | `{ invoice: { client, email, items, amount, dueDate, ... } }` | `{ pdfPath, emailed: bool }` |
| `mark-paid` | `{ invoiceId, client }` | `{ ok: true }` |
| `log-expense` | `{ expense: { desc, amount, date, category } }` | `{ ok: true }` |
| `quarterly-tax` | `{ ytdIncome, expenses }` | `{ estimate, ytdIncome, totalExpenses }` |

## Example openclaw-skill.js

```js
// ~/.openclaw/skills/gig-tracker.js
// Minimal reference implementation — extend as needed.

const path     = require('path');
const fs       = require('fs');
const Database = require('better-sqlite3');

const DB_PATH    = process.env.DB_PATH    || path.join(require('os').homedir(), '.openclaw', 'gig-tracker.db');
const INV_DIR    = process.env.INVOICE_DIR || path.join(require('os').homedir(), 'Documents', 'Invoices');
const DEF_RATE   = Number(process.env.DEFAULT_RATE) || 100;
const FROM_EMAIL = process.env.INVOICE_FROM || '';

const SE_RATE    = 0.153;
const INC_RATE   = 0.22;

let db;
function getDB() {
  if (db) return db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new Database(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS entries
      (id TEXT PRIMARY KEY, project TEXT, client TEXT, hours REAL, date TEXT, note TEXT);
    CREATE TABLE IF NOT EXISTS invoices
      (id TEXT PRIMARY KEY, client TEXT, email TEXT, project TEXT, amount REAL,
       status TEXT, dueDate TEXT, sentDate TEXT, paidDate TEXT, pdfPath TEXT, data TEXT);
    CREATE TABLE IF NOT EXISTS expenses
      (id TEXT PRIMARY KEY, desc TEXT, amount REAL, date TEXT, category TEXT);
  `);
  return db;
}

async function generatePDF(invoice) {
  try {
    const puppeteer = require('puppeteer');
    const tmplPath  = path.join(__dirname, 'invoice-template.html');
    let html = fs.existsSync(tmplPath)
      ? fs.readFileSync(tmplPath, 'utf8')
      : defaultInvoiceHTML(invoice);

    html = html
      .replace(/{{CLIENT_NAME}}/g,      invoice.client)
      .replace(/{{INVOICE_NUMBER}}/g,   invoice.id.slice(-6).toUpperCase())
      .replace(/{{INVOICE_DATE}}/g,     new Date().toLocaleDateString())
      .replace(/{{DUE_DATE}}/g,         new Date(invoice.dueDate).toLocaleDateString())
      .replace(/{{TOTAL}}/g,            '$' + Number(invoice.amount).toFixed(2))
      .replace(/{{ITEMS_HTML}}/g,       (invoice.items || []).map(it =>
        `<tr><td>${it.desc}</td><td>${it.hours}h</td><td>$${it.rate}/h</td><td>$${it.total.toFixed(2)}</td></tr>`
      ).join(''))
      .replace(/{{YOUR_NAME}}/g,        FROM_EMAIL);

    fs.mkdirSync(INV_DIR, { recursive: true });
    const outPath = path.join(INV_DIR, `invoice-${invoice.id.slice(-6)}-${invoice.client.replace(/\s+/g,'-')}.pdf`);

    const browser = await puppeteer.launch({ headless: 'new' });
    const page    = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    await page.pdf({ path: outPath, format: 'A4', printBackground: true });
    await browser.close();
    return outPath;
  } catch (_) {
    return null;
  }
}

function defaultInvoiceHTML(invoice) {
  return `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:40px">
    <h1>Invoice</h1>
    <p><strong>To:</strong> {{CLIENT_NAME}}</p>
    <p><strong>Date:</strong> {{INVOICE_DATE}} &nbsp; <strong>Due:</strong> {{DUE_DATE}}</p>
    <table border="1" cellpadding="6" style="border-collapse:collapse;width:100%">
      <thead><tr><th>Description</th><th>Hours</th><th>Rate</th><th>Total</th></tr></thead>
      <tbody>{{ITEMS_HTML}}</tbody>
    </table>
    <p style="text-align:right;margin-top:16px"><strong>Total: {{TOTAL}}</strong></p>
    <p style="margin-top:40px">{{YOUR_NAME}}</p>
  </body></html>`;
}

async function sendEmail(to, subject, body, pdfPath) {
  if (!to) return false;
  try {
    if (process.env.RESEND_API_KEY) {
      const { Resend } = require('resend');
      const resend     = new Resend(process.env.RESEND_API_KEY);
      const attachments = pdfPath
        ? [{ filename: path.basename(pdfPath), content: fs.readFileSync(pdfPath).toString('base64') }]
        : [];
      await resend.emails.send({ from: FROM_EMAIL, to, subject, text: body, attachments });
      return true;
    }
    if (process.env.SMTP_HOST) {
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      const opts = {
        from: FROM_EMAIL, to, subject, text: body,
        ...(pdfPath ? { attachments: [{ path: pdfPath }] } : {}),
      };
      await transporter.sendMail(opts);
      return true;
    }
    return false;
  } catch (err) {
    console.error('Email send failed:', err.message);
    return false;
  }
}

// Main skill handler — called by OpenClaw when a command arrives
module.exports = async function gigTracker(command, params) {
  const db = getDB();

  switch (command) {

    case 'sync': {
      const projects = [];
      const clients  = [];
      const invoices = db.prepare('SELECT * FROM invoices').all()
        .map(r => ({ ...JSON.parse(r.data || '{}'), status: r.status, pdfPath: r.pdfPath }));
      return { projects, clients, invoices };
    }

    case 'log-time': {
      const e = params.entry;
      db.prepare(
        'INSERT OR REPLACE INTO entries (id,project,client,hours,date,note) VALUES (?,?,?,?,?,?)'
      ).run(e.id, e.project, e.client, e.hours, e.date, e.note || '');
      return { ok: true };
    }

    case 'create-invoice': {
      const inv     = params.invoice;
      const pdfPath = await generatePDF(inv);
      const subject = `Invoice from ${FROM_EMAIL || 'your freelancer'} — $${Number(inv.amount).toFixed(2)}`;
      const body    = `Hi ${inv.client},\n\nPlease find attached your invoice for $${Number(inv.amount).toFixed(2)}, due ${new Date(inv.dueDate).toLocaleDateString()}.\n\nThank you for your business.\n\n${FROM_EMAIL}`;
      const emailed = await sendEmail(inv.email, subject, body, pdfPath);
      db.prepare(
        'INSERT OR REPLACE INTO invoices (id,client,email,project,amount,status,dueDate,sentDate,pdfPath,data) VALUES (?,?,?,?,?,?,?,?,?,?)'
      ).run(
        inv.id, inv.client, inv.email || '', inv.project,
        inv.amount, emailed ? 'sent' : 'draft',
        inv.dueDate, emailed ? new Date().toISOString() : null,
        pdfPath || '', JSON.stringify(inv)
      );
      return { pdfPath: pdfPath || null, emailed };
    }

    case 'mark-paid': {
      db.prepare('UPDATE invoices SET status=?, paidDate=? WHERE id=?')
        .run('paid', new Date().toISOString(), params.invoiceId);
      return { ok: true };
    }

    case 'log-expense': {
      const ex = params.expense;
      db.prepare(
        'INSERT OR REPLACE INTO expenses (id,desc,amount,date,category) VALUES (?,?,?,?,?)'
      ).run(ex.id, ex.desc, ex.amount, ex.date, ex.category || 'Other');
      return { ok: true };
    }

    case 'quarterly-tax': {
      const ytd  = Number(params.ytdIncome)  || 0;
      const exp  = Number(params.expenses)   || 0;
      const net  = Math.max(0, ytd - exp);
      const estimate = Math.round(net * (SE_RATE + INC_RATE) / 4);
      return { estimate, ytdIncome: ytd, totalExpenses: exp, netIncome: net };
    }

    default:
      throw new Error('Unknown command: ' + command);
  }
};
```

## Permissions required

OpenClaw will prompt for the following permissions when the skill first runs:

- **Read/write** `~/.openclaw/gig-tracker.db` — time entries, invoices, expenses
- **Read/write** `~/Documents/Invoices/` (or your `INVOICE_DIR`) — PDF files
- **Outbound SMTP/HTTPS** — email delivery
- **Launch Puppeteer/Chromium** — PDF rendering (optional)

## Tax calculation notes

Quarterly estimates use a simplified formula:

```
net_income = ytd_income - total_expenses
quarterly_estimate = net_income * (15.3% SE tax + 22% income tax) / 4
```

This is an approximation. Consult a tax professional for accurate quarterly payments. The skill does not file or pay taxes on your behalf.

## Data privacy

All your time entries, client names, invoice amounts, and expenses are stored:

1. On your R1 device in R1 shared storage (encrypted by the R1 OS)
2. Locally in `~/.openclaw/gig-tracker.db` (SQLite, not encrypted by default)
3. In PDF files at your `INVOICE_DIR`

No data is sent to any third-party service except your configured email provider when invoices are delivered.

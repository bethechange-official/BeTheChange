# Store emails (Gmail)

The same Gmail account sends every store email:

| Email | To | When |
|---|---|---|
| New order alert | Admin (`ADMIN_NOTIFY_EMAIL`) | Every order |
| Order confirmation | Customer | Every order |
| Shipped / Delivered / Cancelled / Refunded | Customer | When the admin changes the order status |
| Password reset link | Customer | "Forgot password?" on the sign-in page |

Customer emails are skipped silently while email isn't configured. Links in them use `PUBLIC_SITE_URL`
(defaults to the first `FRONTEND_URL`).

Every new order is emailed to the admin with the full details: order number, customer, phone and email,
delivery address, items, coupon, shipping, total and payment method. The email is sent from a Gmail
account using Gmail's SMTP server and a **Google App Password**.

Orders never depend on this: if email is off or sending fails, the order is still placed. Each order in
**Admin → Orders → (order)** shows whether its email was sent, with a **Resend / Retry** button.

## 1. Create a Google App Password

App Passwords require 2-Step Verification on the Gmail account.

1. Sign in to the Gmail account that should send the emails (a dedicated one such as
   `orders.yourbrand@gmail.com` is recommended).
2. Turn on **2-Step Verification**: Google Account → Security → 2-Step Verification.
3. Open **App passwords** (Google Account → Security → 2-Step Verification → App passwords, or search
   "App passwords" in the account settings).
4. Create one named e.g. `Be The Change website`. Google shows a 16-character password such as
   `abcd efgh ijkl mnop`. Copy it; it is shown only once.

Never use the account's normal Gmail password here. Google rejects it, and it must not be stored on the server.

## 2. Configure the backend

Add to `backend/.env` (or `.env.production` on the server):

```env
GMAIL_USER=orders.yourbrand@gmail.com
GMAIL_APP_PASSWORD=abcd efgh ijkl mnop
# Who receives the alerts (comma-separated). Leave empty to send to GMAIL_USER itself.
ADMIN_NOTIFY_EMAIL=owner@example.com, manager@example.com
EMAIL_FROM_NAME=Be The Change Orders
PUBLIC_SITE_URL=https://bethechangeorga.com
```

Restart the API. On startup it logs either `Order emails ON` or `Order emails OFF: <reason>`.
A mistake in these settings never stops the API: email simply stays off and the reason is shown on
each order in the admin panel.

## 3. Test it

Place a test order on the storefront (or open any order in admin and click **Send now / Resend**).
The admin inbox should receive "New order BTC-… · ₹… · Customer name" within a few seconds.

| Admin shows | Meaning / fix |
|---|---|
| Emailed to admin | Delivered to Gmail. Check Spam the first time and mark it "Not spam". |
| Not emailed: email not set up | `GMAIL_USER` / `GMAIL_APP_PASSWORD` missing or invalid. The message says which. |
| Order email failed: … 535 … | Gmail rejected the login. Use an App Password (not the account password) and check `GMAIL_USER`. |
| Order email failed: timeout | The server cannot reach `smtp.gmail.com` on port 465. Allow outbound SMTP on the VPS firewall/provider. |

Gmail allows roughly 500 emails per day from a regular account, far above one email per order.

# Stripe Payment Integration - Complete Documentation

Complete guide for the Stripe payment integration with email notifications using direct payment status checking.

## Table of Contents

1. [Overview](#overview)
2. [Current Solution](#current-solution)
3. [Setup Guide](#setup-guide)
4. [How It Works](#how-it-works)
5. [API Reference](#api-reference)
6. [Testing](#testing)
7. [Troubleshooting](#troubleshooting)
8. [Why Webhooks Didn't Work](#why-webhooks-didnt-work)
9. [Best Practices](#best-practices)

---

## Overview

This application integrates Stripe Checkout with automatic email notifications. When a customer completes a payment, an email is automatically sent to the owner (`service@bestitconsulting.ca` or `OWNER_EMAIL`) with payment details.

### Key Features

- ✅ Stripe Checkout integration for one-time payments
- ✅ Automatic email notifications to owner on successful payments
- ✅ Direct payment status checking (no webhooks required)
- ✅ Idempotent email sending (prevents duplicate emails on page reload)
- ✅ CAD currency support
- ✅ Production-ready error handling
- ✅ Works in all environments (local, staging, production)

### Architecture

**Payment Flow:**
```
User → Checkout → Payment Complete → Redirect to Success Page → Check Payment Status → Send Email
```

**Technology Stack:**
- Next.js 14+ (App Router)
- Stripe Checkout API
- Resend (Email service)
- TypeScript

---

## Current Solution

### Payment Check Approach (Current Implementation)

Instead of relying on webhooks, the application checks payment status directly after checkout completion. This approach is:

- ✅ **Reliable** - Direct API call, no network routing issues
- ✅ **Simple** - No webhook setup required
- ✅ **Immediate** - Synchronous flow, instant feedback
- ✅ **Works everywhere** - Same code for local and production

### How It Works

1. **Checkout Session Creation** - Creates Stripe checkout session with `session_id` in success URL
2. **Payment Completion** - User completes payment on Stripe checkout page
3. **Redirect** - Stripe redirects to `/?success=true&session_id=cs_test_...`
4. **Status Check** - `PaymentStatusChecker` component automatically checks payment status
5. **Email Notification** - If payment is successful, email is sent via Resend

---

## Setup Guide

### Step 1: Environment Variables

Create `.env.local` file in the root directory:

```env
# Stripe Configuration
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...

# Email Configuration
RESEND_API_KEY=re_...
OWNER_EMAIL=service@bestitconsulting.ca  # Optional, defaults to service@bestitconsulting.ca
```

**Note:** `STRIPE_WEBHOOK_SECRET` is **not required** for the current solution, but can be kept for optional webhook support.

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Set Up Stripe

1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Get your API keys from [Stripe Dashboard > API Keys](https://dashboard.stripe.com/apikeys)
3. Add keys to `.env.local`

### Step 4: Set Up Resend (Email Service)

1. Sign up at [Resend](https://resend.com)
2. Create an API key in the dashboard
3. Add `RESEND_API_KEY` to `.env.local`

**Optional for Production:** Verify your domain with Resend to send emails from your own domain instead of `onboarding@resend.dev`.

### Step 5: Run the Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## How It Works

### Payment Flow

1. **User clicks "Pay Now"**
   - Frontend calls `/api/checkout_sessions` (POST)
   - Server creates Stripe checkout session
   - Success URL includes `session_id`: `/?success=true&session_id={CHECKOUT_SESSION_ID}`
   - User is redirected to Stripe checkout page

2. **User completes payment**
   - User enters payment details on Stripe checkout page
   - Stripe processes payment
   - Stripe redirects back to success URL with actual `session_id`

3. **Success page loads**
   - `PaymentStatusChecker` component detects `session_id` in URL
   - Automatically calls `/api/check-payment?session_id=...`
   - Shows loading message: "Verifying payment and sending notification..."

4. **Payment status check**
   - Server retrieves checkout session from Stripe API
   - Checks if `payment_status === 'paid'`
   - If paid, sends email notification via Resend
   - Returns success/error status

5. **Email notification**
   - Email sent to `OWNER_EMAIL` (from `.env.local`)
   - Includes payment amount, transaction ID, customer email, timestamp
   - User sees success message: "✓ Email Sent!"

### Key Components

#### `/app/api/checkout_sessions/route.ts`
- Creates Stripe checkout session
- Includes `session_id` in success URL for payment verification

#### `/app/api/check-payment/route.ts`
- GET endpoint that checks payment status
- Retrieves session from Stripe API
- Checks payment intent metadata to prevent duplicate emails
- Sends email if payment is successful and not already sent
- Marks payment intent as emailed after successful send

#### `/components/PaymentStatusChecker.tsx`
- Client component that runs on success page
- Automatically checks payment status when `session_id` is present
- Shows loading/success/error messages

#### `/lib/email.ts`
- Email utility function
- Sends payment notification emails via Resend

---

## API Reference

### GET `/api/check-payment`

Checks payment status and sends email notification if payment is successful.

**Query Parameters:**
- `session_id` (required) - Stripe checkout session ID

**Response (Success - Email Sent):**
```json
{
  "success": true,
  "message": "Payment confirmed and email sent",
  "session": {
    "id": "cs_test_...",
    "payment_status": "paid",
    "amount_total": 1000,
    "currency": "cad"
  }
}
```

**Response (Success - Already Processed):**
```json
{
  "success": true,
  "message": "Payment already processed and email previously sent",
  "session": {
    "id": "cs_test_...",
    "payment_status": "paid",
    "amount_total": 1000,
    "currency": "cad"
  }
}
```

**Response (Not Paid):**
```json
{
  "success": false,
  "message": "Payment status is 'unpaid', not 'paid'",
  "session": {
    "id": "cs_test_...",
    "payment_status": "unpaid"
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Error message"
}
```

### POST `/api/checkout_sessions`

Creates a Stripe checkout session.

**Response:**
```json
{
  "url": "https://checkout.stripe.com/c/pay/cs_test_...",
  "session_id": "cs_test_..."
}
```

### POST `/api/webhooks/stripe` (Optional)

Webhook endpoint for Stripe events. Not required for current solution but available for optional webhook support.

**Events Handled:**
- `checkout.session.completed` - When checkout session completes
- `payment_intent.succeeded` - When payment intent succeeds (fallback)

---

## Testing

### Test Payment Flow

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **Make a test payment:**
   - Go to http://localhost:3000
   - Click "Pay Now"
   - Use Stripe test card: `4242 4242 4242 4242`
   - Expiry: Any future date (e.g., `12/34`)
   - CVC: Any 3 digits (e.g., `123`)
   - Complete payment

3. **Verify:**
   - You should see "Success!" message
   - Then "✓ Email Sent!" message
   - Check email inbox for notification

### Test Payment Check Endpoint

You can test the endpoint directly with a real session ID:

```bash
curl "http://localhost:3000/api/check-payment?session_id=cs_test_..."
```

Replace `cs_test_...` with an actual checkout session ID from Stripe Dashboard.

**Expected Response:**
- If payment is paid and email not sent: Returns success and sends email
- If payment is paid and email already sent: Returns "Payment already processed and email previously sent" (no duplicate email)
- If payment not paid: Returns error message

### Expected Payment Flow

1. ✅ Payment completes → Stripe redirects to `/?success=true&session_id=cs_test_...`
2. ✅ `PaymentStatusChecker` component renders
3. ✅ Component calls `/api/check-payment?session_id=...`
4. ✅ Endpoint retrieves session from Stripe
5. ✅ Checks if email already sent (via payment intent metadata)
6. ✅ If not sent, checks `payment_status === 'paid'`
7. ✅ Calls `sendPaymentNotificationEmail()`
8. ✅ Marks payment intent as emailed (prevents duplicates)
9. ✅ Email sent via Resend
10. ✅ User sees "✓ Email Sent!" message

If any step fails, check the logs for that step.

---

## Troubleshooting

### Quick Debug Checklist

When email is not received, check these in order:

1. **Browser Console** (F12 → Console tab)
   - Look for: `[PaymentStatusChecker] Payment verified and email sent:` ✅
   - Look for: `[PaymentStatusChecker] Payment verification failed:` ❌
   - Look for: `[PaymentStatusChecker] Error:` ❌

2. **Server Logs** (terminal where `npm run dev` is running)
   - Look for: `[Email] Email sent successfully to service@bestitconsulting.ca` ✅
   - Look for: `[CheckPayment] Error checking payment:` ❌
   - Look for: `[CheckPayment] Error sending email:` ❌
   - Look for: `[Email] Resend API error:` ❌

3. **URL Parameters**
   - After payment, URL should be: `/?success=true&session_id=cs_test_...`
   - If `session_id` is missing, email won't be sent

4. **Payment Status**
   - Endpoint only sends email if `payment_status === 'paid'`
   - Check Stripe Dashboard → Payments to verify payment completed

5. **Resend Dashboard**
   - Go to https://resend.com/emails
   - Check if email was sent
   - Check delivery status (delivered, bounced, failed)

6. **Spam Folder**
   - Emails from `onboarding@resend.dev` might go to spam
   - Check spam/junk folder

### Issue 1: Email Not Sending

**Symptom:** Payment succeeds but no email received.

**Possible Causes:**
1. `RESEND_API_KEY` not set or invalid
2. Email sending failed silently
3. Check Resend dashboard for delivery status
4. Email went to spam folder

**Solution:**
1. Check browser console for PaymentStatusChecker logs
2. Check server logs for email errors
3. Check Resend dashboard logs (https://resend.com/emails)
4. Verify `RESEND_API_KEY` is correct in `.env.local`
5. Verify payment was successful in Stripe Dashboard
6. Check spam folder

### Issue 2: Payment Status Check Fails

**Symptom:** "Payment verification failed" message or "Payment status is 'unpaid'".

**Possible Causes:**
1. Invalid `session_id`
2. Payment didn't actually complete
3. Stripe API error
4. Network issues

**Solution:**
1. Verify `session_id` is correct in URL
2. Check Stripe Dashboard → Payments for payment status
3. Verify payment was actually processed (should be "Succeeded")
4. Check dev server logs for errors
5. Verify `STRIPE_SECRET_KEY` is set correctly
6. Try completing payment again with a valid test card

### Issue 3: Environment Variables Not Loading

**Symptom:** Changes to `.env.local` not taking effect.

**Solution:**
1. Always restart dev server after changing `.env.local`
2. Use correct file name: `.env.local` (not `.env`)
3. Verify environment variables are set in `.env.local`

### Issue 4: Email Sending Failed

**Symptom:** Server logs show `[CheckPayment] Error sending email:` or `[Email] Resend API error:`

**Possible Causes:**
1. `RESEND_API_KEY` invalid or expired
2. Resend API rate limit
3. Email address invalid
4. Resend account issue

**Solution:**
1. Verify `RESEND_API_KEY` in `.env.local`
2. Check Resend dashboard for errors
3. Verify `OWNER_EMAIL` is correct
4. Check Resend account status
5. Restart dev server after updating `.env.local`

### Issue 5: Component Not Running

**Symptom:** No console logs at all, no "Processing..." message

**Cause:** `PaymentStatusChecker` component didn't render or run

**Check:**
1. Is `session_id` in URL?
2. Is component imported in `app/page.tsx`?
3. Check browser console for React errors

**Solution:** Make sure component is properly imported and `sessionId` is passed.

### Issue 6: Duplicate Emails on Page Reload

**Symptom:** Email sent multiple times when page is refreshed or dev server restarted

**Cause:** Component runs again when page loads with `session_id` in URL

**Solution:** 
- The app now uses idempotent email sending - emails are only sent once per payment
- Payment intent metadata tracks if email was already sent
- Page reloads won't trigger duplicate emails

### Issue 7: Wrong Currency

**Symptom:** Payments processed in wrong currency.

**Solution:**
- Currency is set to CAD in `/app/api/checkout_sessions/route.ts`
- Update `currency: 'cad'` if needed
- Update fallback currency in email function if needed

### Troubleshooting Checklist

When payments aren't working:

- [ ] Dev server is running: `npm run dev`
- [ ] `STRIPE_SECRET_KEY` is set and valid
- [ ] `RESEND_API_KEY` is set and valid
- [ ] Checkout session is created successfully
- [ ] Payment completes on Stripe checkout page
- [ ] Success page loads with `session_id` in URL
- [ ] Check dev server logs for errors

---

## Why Webhooks Didn't Work

### The Problem

Webhooks weren't working reliably because:

1. **Routing complexity** - Webhooks go to Dashboard-configured endpoint (production), not localhost
2. **Asynchronous delivery** - Webhooks arrive later, not immediately after payment
3. **Configuration complexity** - Need Stripe CLI forwarding, webhook secrets, Dashboard setup
4. **Network dependencies** - External delivery can fail silently

### Webhook Approach (Didn't Work Reliably)

```
Payment Complete → Stripe Server → Webhook Delivery → Your Server
                    (External)      (Network Routing)   (Localhost)
```

**Problems:**
- External dependency - Stripe must send webhook TO your server
- Routing complexity - Webhooks go to Dashboard endpoint (production), not localhost
- Network issues - Webhooks can be delayed, lost, or blocked
- Configuration required - Need Stripe CLI forwarding or production endpoint setup
- Asynchronous - Webhook arrives later, not immediately after payment

### Direct Check Approach (Works!)

```
Payment Complete → User Redirects → Your Server → Stripe API → Email Sent
                    (Same Browser)   (Localhost)   (Direct Call)
```

**Why it works:**
- No external dependency - Your server directly calls Stripe API
- Always localhost - User redirects to your localhost server
- Synchronous - Happens immediately when page loads
- No configuration - Works with just Stripe secret key
- Reliable - Direct API call, no network routing issues

### Detailed Comparison

#### Network Routing

**Webhooks:**
- Stripe sends webhook to URL configured in Dashboard
- If Dashboard has `https://bestitconsulting.ca/api/webhooks/stripe` → goes to production
- If no Dashboard endpoint → might go to Stripe CLI → might forward to localhost (unreliable)
- **Problem:** You can't control where Stripe sends the webhook

**Direct Check:**
- User's browser redirects to `http://localhost:3000/?success=true&session_id=...`
- Your server (localhost) makes API call to Stripe
- **Solution:** You control the flow completely

#### Timing

**Webhooks:**
- Stripe generates event asynchronously
- Webhook delivery can be delayed (seconds to minutes)
- May arrive before or after user sees success page
- **Problem:** Race condition - user might see success but email not sent yet

**Direct Check:**
- Happens immediately when success page loads
- User sees "Email Sent!" message right away
- **Solution:** Synchronous flow, immediate feedback

#### Configuration Complexity

**Webhooks:**
- Need Stripe CLI running: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
- Need `--load-from-webhooks-api` flag for real payments
- Need webhook secret matching between CLI and server
- Need Dashboard endpoint configured (or disabled)
- **Problem:** Many moving parts, easy to misconfigure

**Direct Check:**
- Just need Stripe secret key in `.env.local`
- No CLI required
- No webhook secrets needed
- No Dashboard configuration needed
- **Solution:** Simple, straightforward setup

### When to Use Each Approach

**Use Direct Check (Current Solution) When:**
- ✅ You want immediate feedback
- ✅ You want simple setup
- ✅ You're doing local development
- ✅ You want reliability over async processing
- ✅ Payment completion triggers immediate actions

**Use Webhooks When:**
- ✅ You need async processing (don't want to block user)
- ✅ You need to handle events that happen later (refunds, disputes)
- ✅ You have high-volume payments (webhooks are more scalable)
- ✅ You need to process events even if user closes browser
- ✅ You want to decouple payment processing from user flow

**Best Practice: Use Both!**

You can use **both approaches** for maximum reliability:

1. **Direct Check** - Immediate email notification (current solution)
2. **Webhooks** - Backup/verification for production (optional)

This gives you:
- Immediate feedback (direct check)
- Backup verification (webhooks)
- Redundancy (if one fails, other works)

---

## Best Practices

1. **Always restart dev server after environment variable changes** - Next.js caches env vars
2. **Handle errors gracefully** - Show user-friendly error messages
4. **Log important events** - Helps with debugging
5. **Use test mode for development** - Never use live keys in development
6. **Verify payment status** - Always check `payment_status === 'paid'` before sending email
7. **Keep error handling simple** - Don't spam logs with debug messages

---

## Additional Resources

- [Stripe Checkout Documentation](https://stripe.com/docs/payments/checkout)
- [Stripe API Reference](https://stripe.com/docs/api)
- [Resend Documentation](https://resend.com/docs)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)

---

## Summary

This integration successfully:
- ✅ Processes Stripe Checkout payments in CAD
- ✅ Sends email notifications on successful payments
- ✅ Uses direct payment status checking (reliable, simple)
- ✅ Includes proper error handling and fallback logic
- ✅ Works in both local development and production environments

The direct check approach is **simpler, more reliable, and easier to debug** than webhooks, which is why it's the preferred solution for this use case.

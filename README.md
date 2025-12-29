# Stripe Payment Integration

A Next.js application with Stripe Checkout integration that sends email notifications when payments are completed.

## Features

- ✅ Stripe Checkout integration for one-time payments
- ✅ Automatic email notifications to owner on successful payments
- ✅ Direct payment status checking (no webhooks required)
- ✅ Idempotent email sending (prevents duplicate emails)
- ✅ CAD currency support
- ✅ Production-ready error handling

## Prerequisites

Before running the app, configure your Stripe API keys and email service.

1. Create `.env.local` file in the root directory
2. Add your keys:

   ```env
   # Stripe Configuration
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   STRIPE_SECRET_KEY=sk_test_...

   # Email Configuration
   RESEND_API_KEY=re_...
   OWNER_EMAIL=service@bestitconsulting.ca  # Optional, defaults to service@bestitconsulting.ca
   ```

**Note:** `STRIPE_WEBHOOK_SECRET` is optional - only needed if you want to use webhooks as a backup. The app uses direct payment status checking by default.

### Setting Up Email Notifications

The app sends email notifications to `service@bestitconsulting.ca` (or `OWNER_EMAIL` if set) when payments are completed.

1. **Get Resend API Key:**
   - Sign up at [Resend](https://resend.com)
   - Create an API key in the dashboard
   - Add it to `.env.local` as `RESEND_API_KEY`

## Running the App

1. Start the development server:

   ```bash
   npm run dev
   stripe listen --forward-to localhost:3000/api/webhooks/stripe # checkout.session.completed and email sent
   ```

2. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Testing Payments

1. Click the **Pay Now** button on the homepage.
2. You will be redirected to a Stripe-hosted checkout page.
3. Use a Stripe Test Card (e.g., `4242 4242 4242 4242`) to complete the payment.
4. After payment, you will be redirected back to the homepage with a **Success** message.
5. The owner email (`service@bestitconsulting.ca`) will receive a payment notification email.
6. If you cancel, you will see a **Canceled** message.

**Note:** The app uses direct payment status checking, so no webhook setup is required. Emails are sent automatically when payment completes.

## Code Overview

- **`app/page.tsx`**: Homepage with the payment button and status messages.
- **`components/CheckoutButton.tsx`**: Client-side component that triggers the checkout session.
- **`components/PaymentStatusChecker.tsx`**: Automatically checks payment status and triggers email notification.
- **`app/api/checkout_sessions/route.ts`**: API route that creates the Stripe Checkout Session (CAD currency).
- **`app/api/check-payment/route.ts`**: API route that checks payment status and sends email notification.
- **`app/api/webhooks/stripe/route.ts`**: Optional webhook endpoint (backup method).
- **`lib/email.ts`**: Email utility function that sends payment notification emails to the owner.

## Currency

The application uses **CAD (Canadian Dollars)** as the default currency. All payments are processed in CAD.

## Documentation

For detailed webhook setup, troubleshooting, and lessons learned, see [DOCUMENTATION.md](./DOCUMENTATION.md).

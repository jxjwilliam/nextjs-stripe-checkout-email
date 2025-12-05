# Stripe Integration Walkthrough

I have successfully created a Next.js application with Stripe Checkout integration.

## Prerequisites

Before running the app, you must configure your Stripe API keys.

1. Rename `.env.example` to `.env.local` (or create it).
2. Add your keys from the Stripe Dashboard:

   ```env
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   STRIPE_SECRET_KEY=sk_test_...
   ```

## Running the App

1. Start the development server:

   ```bash
   npm run dev
   ```

2. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Testing Payments

1. Click the **Pay Now** button on the homepage.
2. You will be redirected to a Stripe-hosted checkout page.
3. Use a Stripe Test Card (e.g., `4242 4242 4242 4242`) to complete the payment.
4. After payment, you will be redirected back to the homepage with a **Success** message.
5. If you cancel, you will see a **Canceled** message.

## Code Overview

- **`app/page.tsx`**: Homepage with the payment button and status messages.
- **`components/CheckoutButton.tsx`**: Client-side component that triggers the checkout session.
- **`app/api/checkout_sessions/route.ts`**: API route that creates the Stripe Checkout Session.

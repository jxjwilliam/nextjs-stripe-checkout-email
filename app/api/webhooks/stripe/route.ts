import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { sendPaymentNotificationEmail } from '@/lib/email';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

/**
 * Handles Stripe webhook events (optional - app uses direct payment checking by default)
 * Specifically listens for checkout.session.completed and payment_intent.succeeded to send payment notifications
 */
export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    console.error('[Webhook] Missing stripe-signature header');
    return NextResponse.json(
      { error: 'Missing stripe-signature header' },
      { status: 400 }
    );
  }

  if (!webhookSecret) {
    console.error('[Webhook] STRIPE_WEBHOOK_SECRET is not set in environment variables');
    return NextResponse.json(
      { error: 'Webhook secret not configured' },
      { status: 500 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    const error = err as Error;
    console.error('[Webhook] Signature verification failed:', error.message);
    return NextResponse.json(
      { error: `Webhook Error: ${error.message}` },
      { status: 400 }
    );
  }

  // Handle checkout.session.completed event (primary event for Checkout)
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;

    if (session.payment_status === 'paid') {
      try {
        await sendPaymentNotificationEmail({
          amount: session.amount_total || 0,
          currency: session.currency || 'cad',
          customerEmail: session.customer_email || session.customer_details?.email || null,
          transactionId: session.id,
          timestamp: new Date(),
        });
      } catch (error) {
        const err = error as Error;
        console.error('[Webhook] Error sending email:', err.message);
        // Don't throw - webhook should still return 200 even if email fails
      }
    }
  } 
  // Handle payment_intent.succeeded as fallback
  else if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    
    try {
      let session: Stripe.Checkout.Session | null = null;
      
      // Try to find checkout session from metadata or list API
      if (paymentIntent.metadata?.checkout_session_id) {
        try {
          session = await stripe.checkout.sessions.retrieve(
            paymentIntent.metadata.checkout_session_id
          );
        } catch {
          // Continue to try list API
        }
      }
      
      if (!session) {
        try {
          const checkoutSessions = await stripe.checkout.sessions.list({
            payment_intent: paymentIntent.id,
            limit: 1,
          });
          if (checkoutSessions.data.length > 0) {
            session = checkoutSessions.data[0];
          }
        } catch {
          // Use payment intent directly
        }
      }
      
      // Send email using checkout session if found and paid, otherwise use payment intent
      if (session && session.payment_status === 'paid') {
        await sendPaymentNotificationEmail({
          amount: session.amount_total || paymentIntent.amount,
          currency: session.currency || paymentIntent.currency,
          customerEmail: session.customer_email || session.customer_details?.email || null,
          transactionId: session.id,
          timestamp: new Date(),
        });
      } else {
        await sendPaymentNotificationEmail({
          amount: paymentIntent.amount,
          currency: paymentIntent.currency,
          customerEmail: paymentIntent.receipt_email || null,
          transactionId: paymentIntent.id,
          timestamp: new Date(),
        });
      }
    } catch (error) {
      console.error('[Webhook] Error processing payment_intent.succeeded:', error);
    }
  }

  return NextResponse.json({ received: true });
}

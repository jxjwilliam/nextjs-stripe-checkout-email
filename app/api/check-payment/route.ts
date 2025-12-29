import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { sendPaymentNotificationEmail } from '@/lib/email';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Checks payment status and sends email notification if payment is successful
 * This endpoint can be called after payment completion instead of relying on webhooks
 * GET /api/check-payment?session_id=cs_test_...
 */
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const sessionId = searchParams.get('session_id');

    if (!sessionId) {
      return NextResponse.json(
        { error: 'session_id parameter is required' },
        { status: 400 }
      );
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

    // Retrieve the checkout session (including payment intent)
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent'],
    });

    const paymentIntent = session.payment_intent as Stripe.PaymentIntent | null;

    // If we've already marked this payment intent as emailed, don't send again
    if (paymentIntent && paymentIntent.metadata?.email_sent === 'true') {
      return NextResponse.json({
        success: true,
        message: 'Payment already processed and email previously sent',
        session: {
          id: session.id,
          payment_status: session.payment_status,
          amount_total: session.amount_total,
          currency: session.currency,
        },
      });
    }

    // Check if payment is successful
    if (session.payment_status === 'paid') {
      try {
        await sendPaymentNotificationEmail({
          amount: session.amount_total || 0,
          currency: session.currency || 'cad',
          customerEmail: session.customer_email || session.customer_details?.email || null,
          transactionId: session.id,
          timestamp: new Date(),
        });

        // Mark payment intent as emailed to make the operation idempotent across reloads
        if (paymentIntent) {
          await stripe.paymentIntents.update(paymentIntent.id, {
            metadata: {
              ...paymentIntent.metadata,
              email_sent: 'true',
            },
          });
        }

        return NextResponse.json({
          success: true,
          message: 'Payment confirmed and email sent',
          session: {
            id: session.id,
            payment_status: session.payment_status,
            amount_total: session.amount_total,
            currency: session.currency,
          },
        });
      } catch (emailError) {
        const err = emailError as Error;
        console.error('[CheckPayment] Error sending email:', err.message);
        // Still return success for payment, but note email failure
        return NextResponse.json({
          success: true,
          message: 'Payment confirmed but email failed to send',
          emailError: err.message,
          session: {
            id: session.id,
            payment_status: session.payment_status,
            amount_total: session.amount_total,
            currency: session.currency,
          },
        });
      }
    } else {
      return NextResponse.json({
        success: false,
        message: `Payment status is '${session.payment_status}', not 'paid'`,
        session: {
          id: session.id,
          payment_status: session.payment_status,
        },
      });
    }
  } catch (error) {
    const err = error as Error;
    console.error('[CheckPayment] Error checking payment:', err.message);
    return NextResponse.json(
      {
        success: false,
        error: err.message,
      },
      { status: 500 }
    );
  }
}


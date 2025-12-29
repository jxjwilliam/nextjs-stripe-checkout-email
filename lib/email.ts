import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

const OWNER_EMAIL = process.env.OWNER_EMAIL || 'service@bestitconsulting.ca';

/**
 * Sends a payment notification email to the owner when a payment is received
 * @param paymentDetails - Details about the completed payment
 */
export async function sendPaymentNotificationEmail(paymentDetails: {
  amount: number;
  currency: string;
  customerEmail: string | null;
  transactionId: string;
  timestamp: Date;
}) {
  if (!process.env.RESEND_API_KEY) {
    console.error('[Email] RESEND_API_KEY is not set');
    throw new Error('RESEND_API_KEY is not set in environment variables');
  }

  try {
    const amountFormatted = new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: paymentDetails.currency.toUpperCase(),
    }).format(paymentDetails.amount / 100);
    
    console.log(`[Email] Sending notification to ${OWNER_EMAIL} for transaction ${paymentDetails.transactionId}`);
    console.log(`[Email] Payment details:`, {
      amount: paymentDetails.amount,
      currency: paymentDetails.currency,
      amountFormatted,
      customerEmail: paymentDetails.customerEmail,
      transactionId: paymentDetails.transactionId,
    });

    const { data, error } = await resend.emails.send({
      from: 'Stripe Payment <onboarding@resend.dev>', // Update this with your verified domain
      to: OWNER_EMAIL,
      subject: `New Payment Received - ${amountFormatted}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">New Payment Received</h2>
          <p>A new payment has been successfully processed through your Stripe checkout.</p>
          
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #1f2937;">Payment Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Amount:</td>
                <td style="padding: 8px 0; color: #111827;">${amountFormatted}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Transaction ID:</td>
                <td style="padding: 8px 0; color: #111827; font-family: monospace;">${paymentDetails.transactionId}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Customer Email:</td>
                <td style="padding: 8px 0; color: #111827;">${paymentDetails.customerEmail || 'Not provided'}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Date & Time:</td>
                <td style="padding: 8px 0; color: #111827;">${paymentDetails.timestamp.toLocaleString()}</td>
              </tr>
            </table>
          </div>
          
          <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
            This is an automated notification from your Stripe payment system.
          </p>
        </div>
      `,
      text: `
New Payment Received

A new payment has been successfully processed through your Stripe checkout.

Payment Details:
- Amount: ${amountFormatted}
- Transaction ID: ${paymentDetails.transactionId}
- Customer Email: ${paymentDetails.customerEmail || 'Not provided'}
- Date & Time: ${paymentDetails.timestamp.toLocaleString()}

This is an automated notification from your Stripe payment system.
      `,
    });

    if (error) {
      console.error('[Email] Resend API error:', {
        error,
        message: typeof error === 'object' && error !== null ? JSON.stringify(error) : String(error),
      });
      throw error;
    }

    console.log(`[Email] Email sent successfully to ${OWNER_EMAIL}`, { data });
    return data;
  } catch (error) {
    const err = error as Error;
    console.error('[Email] Failed to send payment notification email:', err.message || error);
    throw error;
  }
}


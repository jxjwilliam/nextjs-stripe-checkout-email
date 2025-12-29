'use client';

import { useEffect, useState } from 'react';

interface PaymentStatusCheckerProps {
  sessionId: string | null;
}

/**
 * Client component that checks payment status and triggers email notification
 * This replaces webhook functionality by polling/checking payment status directly
 */
export default function PaymentStatusChecker({ sessionId }: PaymentStatusCheckerProps) {
  const [status, setStatus] = useState<'checking' | 'success' | 'error' | null>(null);
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    // Check if this session was already processed (prevent duplicate emails on page reload)
    const processedKey = `payment_processed_${sessionId}`;
    const alreadyProcessed = localStorage.getItem(processedKey);
    
    if (alreadyProcessed) {
      // Already processed, just show success message without calling API
      setStatus('success');
      setMessage('Payment confirmed and email notification sent!');
      return;
    }

    // Check payment status and send email
    const checkPayment = async () => {
      try {
        setStatus('checking');
        setMessage('Verifying payment and sending notification...');

        const response = await fetch(`/api/check-payment?session_id=${sessionId}`);
        const data = await response.json();

        if (data.success) {
          // Mark as processed to prevent duplicate emails on page reload
          localStorage.setItem(processedKey, 'true');
          setStatus('success');
          setMessage(data.message || 'Payment confirmed and email notification sent!');
          console.log('[PaymentStatusChecker] Payment verified and email sent:', data);
        } else {
          setStatus('error');
          setMessage(data.message || 'Payment verification failed');
          console.error('[PaymentStatusChecker] Payment verification failed:', data);
        }
      } catch (error) {
        setStatus('error');
        setMessage('Error checking payment status');
        console.error('[PaymentStatusChecker] Error:', error);
      }
    };

    // Small delay to ensure payment is processed
    const timer = setTimeout(() => {
      checkPayment();
    }, 1000);

    return () => clearTimeout(timer);
  }, [sessionId]);

  if (!sessionId || status === null) {
    return null;
  }

  return (
    <div className="mt-4">
      {status === 'checking' && (
        <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Processing...</strong>
          <span className="block sm:inline"> {message}</span>
        </div>
      )}
      {status === 'success' && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">✓ Email Sent!</strong>
          <span className="block sm:inline"> {message}</span>
        </div>
      )}
      {status === 'error' && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Warning:</strong>
          <span className="block sm:inline"> {message}</span>
        </div>
      )}
    </div>
  );
}


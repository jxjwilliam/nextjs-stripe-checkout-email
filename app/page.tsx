import CheckoutButton from '@/components/CheckoutButton';
import PaymentStatusChecker from '@/components/PaymentStatusChecker';

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const success = params.success;
  const canceled = params.canceled;
  const sessionId = typeof params.session_id === 'string' ? params.session_id : null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-50">
      <div className="z-10 max-w-5xl w-full items-center justify-center font-mono text-sm lg:flex flex-col gap-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">
          Company Payment Portal
        </h1>

        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4" role="alert">
            <strong className="font-bold">Success!</strong>
            <span className="block sm:inline"> Your payment has been received. Thank you!</span>
          </div>
        )}

        {canceled && (
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded relative mb-4" role="alert">
            <strong className="font-bold">Canceled.</strong>
            <span className="block sm:inline"> Payment was canceled. You can try again below.</span>
          </div>
        )}

        {/* Check payment status and send email notification */}
        {success && sessionId && (
          <PaymentStatusChecker sessionId={sessionId} />
        )}

        <div className="bg-white p-8 rounded-lg shadow-md text-center">
          <p className="text-lg text-gray-700 mb-6">
            Click the button below to make a payment of $10.00 CAD to the company account.
          </p>
          <CheckoutButton />
        </div>
      </div>
    </main>
  );
}

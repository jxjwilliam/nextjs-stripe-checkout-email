'use client';

export default function CheckoutButton() {
    const handleCheckout = async () => {
        try {
            const response = await fetch('/api/checkout_sessions', {
                method: 'POST',
                // Don't set Content-Type if we're not sending a body
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
                console.error('Stripe checkout error:', errorData.error || `HTTP ${response.status}`);
                alert(`Error: ${errorData.error || 'Failed to create checkout session'}`);
                return;
            }

            const data = await response.json();
            const { url, error } = data;

            if (error) {
                console.error('Stripe checkout error:', error);
                alert(`Error: ${error}`);
                return;
            }

            if (url) {
                window.location.href = url;
            } else {
                console.error('No checkout URL received');
                alert('Error: No checkout URL received');
            }
        } catch (err) {
            console.error('Error:', err);
            alert(`Error: ${err instanceof Error ? err.message : 'Failed to create checkout session'}`);
        }
    };

    return (
        <button
            onClick={handleCheckout}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition duration-300"
        >
            Pay Now
        </button>
    );
}

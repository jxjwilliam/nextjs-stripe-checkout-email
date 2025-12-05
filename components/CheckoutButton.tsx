'use client';

export default function CheckoutButton() {
    const handleCheckout = async () => {
        try {
            const response = await fetch('/api/checkout_sessions', {
                method: 'POST',
            });

            const { url, error } = await response.json();

            if (error) {
                console.error('Stripe checkout error:', error);
                return;
            }

            if (url) {
                window.location.href = url;
            }
        } catch (err) {
            console.error('Error:', err);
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

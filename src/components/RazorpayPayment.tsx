import React from 'react';
import api from '@/lib/api';

interface RazorpayPaymentProps {
  businessId: string;
  creditAmount: number;
  onSuccess: () => void;
  onError: (error: string) => void;
}

// Extend Window interface to include Razorpay
declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function RazorpayPayment({
  businessId,
  creditAmount,
  onSuccess,
  onError,
}: RazorpayPaymentProps) {
  const handlePayment = async () => {
    try {
      // Create order on backend
      const orderResponse = await api.post(
        `/api/payment/credits/create-order`,
        { businessId, creditAmount }
      );

      const { orderId, amount, currency, credits } = orderResponse.data;

      // Configure Razorpay options
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_YOUR_KEY_ID', // Use env variable
        amount: amount * 100, // Amount in paise
        currency: currency,
        name: 'FlowCart',
        description: `Purchase ${credits} Communication Credits`,
        order_id: orderId,
        image: '/logo.png', // Your logo
        handler: async function (response: any) {
          try {
            // Verify payment on backend
            const verifyResponse = await api.post(
              `/api/payment/credits/verify-payment`,
              {
                businessId: businessId,
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                creditAmount: credits,
              }
            );

            if (verifyResponse.status === 200) {
              onSuccess();
            } else {
              onError('Payment verification failed');
            }
          } catch (error) {
            console.error('Payment verification error:', error);
            onError('Payment verification failed');
          }
        },
        prefill: {
          name: 'Business Owner',
          email: 'owner@business.com',
          contact: '9999999999',
        },
        notes: {
          businessId: businessId,
          credits: credits.toString(),
        },
        theme: {
          color: '#667eea',
        },
        modal: {
          ondismiss: function () {
            onError('Payment cancelled by user');
          },
        },
      };

      // Open Razorpay checkout
      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error('Payment initiation error:', error);
      onError('Failed to initiate payment');
    }
  };

  return (
    <button
      onClick={handlePayment}
      className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
    >
      Pay with Razorpay
    </button>
  );
}


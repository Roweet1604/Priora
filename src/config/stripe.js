import { loadStripe } from '@stripe/stripe-js';

// Replace with your Stripe publishable key
const stripePromise = loadStripe('pk_test_your_stripe_publishable_key_here');

export const SUBSCRIPTION_PLANS = {
  free: {
    id: 'free',
    name: 'Free Plan',
    price: 0,
    currency: 'INR',
    employeeLimit: 2,
    features: ['Basic task management', 'File uploads', 'Email support']
  },
  starter: {
    id: 'price_starter_monthly', // Replace with actual Stripe price ID
    name: 'Starter Plan',
    price: 299,
    currency: 'INR',
    employeeLimit: 5,
    features: ['Up to 5 employees', 'Priority support', 'Advanced reporting']
  },
  professional: {
    id: 'price_professional_monthly', // Replace with actual Stripe price ID
    name: 'Professional Plan',
    price: 599,
    currency: 'INR',
    employeeLimit: 20,
    features: ['Up to 20 employees', 'Team collaboration', 'API access']
  },
  enterprise: {
    id: 'price_enterprise_monthly', // Replace with actual Stripe price ID
    name: 'Enterprise Plan',
    price: 999,
    currency: 'INR',
    employeeLimit: 50,
    features: ['Up to 50 employees', 'Custom integrations', 'Dedicated support']
  }
};

export default stripePromise;
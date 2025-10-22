import { Platform } from 'react-native';

// Initialize Stripe (lazy for native only)
export async function initializeStripe() {
  if (Platform.OS === 'web') {
    console.log('[Stripe] Skipping stripe initialization on web');
    return;
  }

  try {
    const stripe = await import('@stripe/stripe-react-native');
    await stripe.initStripe({
      publishableKey: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder',
      merchantIdentifier: 'merchant.com.armwrestling',
    });
    console.log('[Stripe] Initialized successfully');
  } catch (error) {
    console.error('[Stripe] Initialization failed:', error);
  }
}

export interface PremiumPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  billingPeriod: 'monthly' | 'yearly';
  features: string[];
}

export const PREMIUM_PLANS: PremiumPlan[] = [
  {
    id: 'premium_monthly',
    name: 'Premium Monthly',
    price: 999, // in cents ($9.99)
    currency: 'usd',
    billingPeriod: 'monthly',
    features: [
      'Endurance & Technique Graphs',
      'Advanced Analytics',
      'Priority Support',
      'Custom Reports',
      'Unlimited Exports',
    ],
  },
  {
    id: 'premium_yearly',
    name: 'Premium Yearly',
    price: 9999, // in cents ($99.99)
    currency: 'usd',
    billingPeriod: 'yearly',
    features: [
      'All Monthly features',
      'Save 16% vs monthly',
      'Lifetime Priority Support',
      'Advanced Analytics',
      'Custom Coaching Reports',
    ],
  },
];

export interface PaymentIntentSecret {
  clientSecret: string;
  intentId: string;
}

// Mock implementation for payment flow
export const stripePaymentManager = {
  async createPaymentIntent(planId: string, userId: string): Promise<PaymentIntentSecret> {
    try {
      console.log('[Stripe] Creating payment intent for plan:', planId);

      // In production, this would call your backend API
      // POST /api/create-payment-intent
      // with { planId, userId }

      // Mock response
      return {
        clientSecret: 'pi_test_secret_' + Date.now(),
        intentId: 'pi_test_' + Date.now(),
      };
    } catch (error) {
      console.error('[Stripe] Failed to create payment intent:', error);
      throw error;
    }
  },

  async presentPaymentFlow(clientSecret: string): Promise<boolean> {
    try {
      console.log('[Stripe] Presenting payment sheet (mock)');

      if (Platform.OS === 'web') {
        // Web: mock flow
        return new Promise((resolve) => setTimeout(() => resolve(true), 1000));
      }

      // Native: attempt to present native payment sheet if available
      try {
        const stripe = await import('@stripe/stripe-react-native');
        // In a real integration you would call stripe.initPaymentSheet and stripe.presentPaymentSheet
        // For now, return mock success
        return true;
      } catch (err) {
        console.warn('[Stripe] Native payment sheet not available, falling back to mock');
        return true;
      }
    } catch (error) {
      console.error('[Stripe] Payment flow failed:', error);
      throw error;
    }
  },

  async completePayment(intentId: string): Promise<boolean> {
    try {
      console.log('[Stripe] Completing payment for intent:', intentId);

      // In production, confirm payment on backend
      // POST /api/confirm-payment
      // with { intentId }

      return true;
    } catch (error) {
      console.error('[Stripe] Payment completion failed:', error);
      throw error;
    }
  },
};

export interface Subscription {
  id: string;
  userId: string;
  planId: string;
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
  currentPeriodStart: number;
  currentPeriodEnd: number;
  cancelAtPeriodEnd: boolean;
  created_at: number;
  updated_at: number;
}

// Subscription management (mock)
const subscriptions: Map<string, Subscription> = new Map();

export const subscriptionManager = {
  async createSubscription(userId: string, planId: string): Promise<Subscription> {
    const subscription: Subscription = {
      id: `sub_${Date.now()}`,
      userId,
      planId,
      status: 'active',
      currentPeriodStart: Date.now(),
      currentPeriodEnd:
        Date.now() +
        (planId === 'premium_yearly' ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000),
      cancelAtPeriodEnd: false,
      created_at: Date.now(),
      updated_at: Date.now(),
    };

    subscriptions.set(subscription.id, subscription);
    return subscription;
  },

  async getUserSubscription(userId: string): Promise<Subscription | null> {
    const subs = Array.from(subscriptions.values()).filter((s) => s.userId === userId);
    const active = subs.find((s) => s.status === 'active' || s.status === 'trialing');
    return active || null;
  },

  async cancelSubscription(subscriptionId: string): Promise<Subscription | null> {
    const subscription = subscriptions.get(subscriptionId);
    if (subscription) {
      subscription.status = 'canceled';
      subscription.cancelAtPeriodEnd = true;
      subscription.updated_at = Date.now();
    }
    return subscription || null;
  },

  async resumeSubscription(subscriptionId: string): Promise<Subscription | null> {
    const subscription = subscriptions.get(subscriptionId);
    if (subscription) {
      subscription.status = 'active';
      subscription.cancelAtPeriodEnd = false;
      subscription.updated_at = Date.now();
    }
    return subscription || null;
  },
};
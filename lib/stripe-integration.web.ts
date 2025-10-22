import { Platform } from 'react-native';

export async function initializeStripe() {
  console.log('[Stripe][web] Stripe initialization skipped on web');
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
    price: 999,
    currency: 'usd',
    billingPeriod: 'monthly',
    features: ['Endurance & Technique Graphs', 'Advanced Analytics', 'Priority Support'],
  },
  {
    id: 'premium_yearly',
    name: 'Premium Yearly',
    price: 9999,
    currency: 'usd',
    billingPeriod: 'yearly',
    features: ['All Monthly features', 'Save 16% vs monthly'],
  },
];

export interface PaymentIntentSecret {
  clientSecret: string;
  intentId: string;
}

export const stripePaymentManager = {
  async createPaymentIntent(planId: string, userId: string): Promise<PaymentIntentSecret> {
    console.log('[Stripe][web] createPaymentIntent mock', planId, userId);
    return { clientSecret: `pi_mock_${Date.now()}`, intentId: `pi_mock_${Date.now()}` };
  },

  async presentPaymentFlow(clientSecret: string): Promise<boolean> {
    console.log('[Stripe][web] presentPaymentFlow mock', clientSecret);
    return new Promise((resolve) => setTimeout(() => resolve(true), 1000));
  },

  async completePayment(intentId: string): Promise<boolean> {
    console.log('[Stripe][web] completePayment mock', intentId);
    return true;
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

const subscriptions: Map<string, Subscription> = new Map();

export const subscriptionManager = {
  async createSubscription(userId: string, planId: string): Promise<Subscription> {
    const subscription: Subscription = {
      id: `sub_${Date.now()}`,
      userId,
      planId,
      status: 'active',
      currentPeriodStart: Date.now(),
      currentPeriodEnd: Date.now() + (planId === 'premium_yearly' ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000),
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

import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../config/firebase";
import stripePromise, { SUBSCRIPTION_PLANS } from "../config/stripe";

export const createCheckoutSession = async (userId, priceId, planId) => {
  try {
    // In a real app, this would call your backend API
    // For now, we'll simulate the Stripe checkout process
    const stripe = await stripePromise;
    
    // This should be replaced with actual Stripe checkout session creation
    // via your backend API or Firebase Functions
    console.log('Creating checkout session for:', { userId, priceId, planId });
    
    // Simulate successful payment for demo purposes
    // In production, this would redirect to Stripe Checkout
    return {
      url: `${window.location.origin}/payment-success?plan=${planId}`
    };
  } catch (error) {
    throw new Error('Failed to create checkout session: ' + error.message);
  }
};

export const updateUserSubscription = async (userId, planId, subscriptionId = null) => {
  try {
    const plan = SUBSCRIPTION_PLANS[planId];
    if (!plan) {
      throw new Error('Invalid plan selected');
    }

    const subscriptionData = {
      plan: planId,
      status: 'active',
      employeeLimit: plan.employeeLimit,
      updatedAt: new Date().toISOString()
    };

    if (subscriptionId) {
      subscriptionData.stripeSubscriptionId = subscriptionId;
    }

    await updateDoc(doc(db, "users", userId), {
      subscription: subscriptionData
    });

    return subscriptionData;
  } catch (error) {
    throw new Error('Failed to update subscription: ' + error.message);
  }
};

export const getUserSubscription = async (userId) => {
  try {
    const userDoc = await getDoc(doc(db, "users", userId));
    if (userDoc.exists()) {
      const userData = userDoc.data();
      return userData.subscription || {
        plan: 'free',
        status: 'active',
        employeeLimit: 2,
        employeeCount: 0
      };
    }
    return null;
  } catch (error) {
    throw new Error('Failed to get subscription: ' + error.message);
  }
};

export const cancelSubscription = async (userId) => {
  try {
    // In production, this would call Stripe API to cancel subscription
    await updateDoc(doc(db, "users", userId), {
      'subscription.status': 'cancelled',
      'subscription.cancelledAt': new Date().toISOString()
    });
  } catch (error) {
    throw new Error('Failed to cancel subscription: ' + error.message);
  }
};

export const checkEmployeeLimit = async (userId) => {
  try {
    const subscription = await getUserSubscription(userId);
    if (!subscription) return { canAdd: false, limit: 0, current: 0 };

    // Get current employee count
    const userDoc = await getDoc(doc(db, "users", userId));
    const employeeCount = userDoc.data()?.subscription?.employeeCount || 0;

    return {
      canAdd: employeeCount < subscription.employeeLimit,
      limit: subscription.employeeLimit,
      current: employeeCount
    };
  } catch (error) {
    throw new Error('Failed to check employee limit: ' + error.message);
  }
};
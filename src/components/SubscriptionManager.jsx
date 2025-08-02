import { AlertTriangle, Calendar, CreditCard, Crown, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SUBSCRIPTION_PLANS } from '../config/stripe';
import { useAuth } from '../context/AuthContext';
import { cancelSubscription, createCheckoutSession, getUserSubscription } from '../services/subscriptionService';

const SubscriptionManager = () => {
  const { currentUser } = useAuth();
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    loadSubscription();
  }, [currentUser]);

  const loadSubscription = async () => {
    try {
      const sub = await getUserSubscription(currentUser.uid);
      setSubscription(sub);
    } catch (error) {
      console.error('Error loading subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (planId) => {
    setActionLoading(planId);
    try {
      const plan = SUBSCRIPTION_PLANS[planId];
      const session = await createCheckoutSession(currentUser.uid, plan.id, planId);
      
      // In production, redirect to Stripe Checkout
      // window.location.href = session.url;
      
      // For demo, simulate successful upgrade
      alert(`Upgraded to ${plan.name}! (Demo mode)`);
      loadSubscription();
    } catch (error) {
      alert('Error upgrading plan: ' + error.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your subscription?')) return;
    
    setActionLoading('cancel');
    try {
      await cancelSubscription(currentUser.uid);
      alert('Subscription cancelled successfully');
      loadSubscription();
    } catch (error) {
      alert('Error cancelling subscription: ' + error.message);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-8 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  const currentPlan = SUBSCRIPTION_PLANS[subscription?.plan] || SUBSCRIPTION_PLANS.free;
  const isFreePlan = subscription?.plan === 'free';
  const isCancelled = subscription?.status === 'cancelled';

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center">
          <Crown className="w-6 h-6 mr-2 text-yellow-500" />
          Subscription Management
        </h2>
      </div>

      {/* Current Plan */}
      <div className="bg-gray-50 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {currentPlan.name}
            </h3>
            <p className="text-gray-600">
              {isFreePlan ? 'Free forever' : `₹${currentPlan.price}/month`}
            </p>
          </div>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            isCancelled 
              ? 'bg-red-100 text-red-800'
              : 'bg-green-100 text-green-800'
          }`}>
            {isCancelled ? 'Cancelled' : 'Active'}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="flex items-center">
            <Users className="w-5 h-5 text-blue-500 mr-2" />
            <span className="text-sm text-gray-600">
              {subscription?.employeeCount || 0} / {currentPlan.employeeLimit} employees
            </span>
          </div>
          <div className="flex items-center">
            <Calendar className="w-5 h-5 text-green-500 mr-2" />
            <span className="text-sm text-gray-600">
              {subscription?.status === 'active' ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="flex items-center">
            <CreditCard className="w-5 h-5 text-purple-500 mr-2" />
            <span className="text-sm text-gray-600">
              {isFreePlan ? 'No billing' : 'Monthly billing'}
            </span>
          </div>
        </div>

        {isCancelled && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-red-500 mr-2" />
              <span className="text-red-700 text-sm">
                Your subscription has been cancelled. You can still use the service until the end of your billing period.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Available Plans */}
      {!isCancelled && (
        <div>
          <h4 className="text-lg font-semibold text-gray-900 mb-4">
            {isFreePlan ? 'Upgrade Your Plan' : 'Change Plan'}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(SUBSCRIPTION_PLANS).map(([planId, plan]) => {
              const isCurrent = subscription?.plan === planId;
              const isDowngrade = currentPlan.employeeLimit > plan.employeeLimit;
              
              if (isCurrent) return null;

              return (
                <div key={planId} className="border border-gray-200 rounded-lg p-4">
                  <h5 className="font-semibold text-gray-900 mb-2">{plan.name}</h5>
                  <p className="text-2xl font-bold text-gray-900 mb-2">
                    ₹{plan.price}
                    {plan.price > 0 && <span className="text-sm text-gray-600">/mo</span>}
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    Up to {plan.employeeLimit} employees
                  </p>
                  
                  <button
                    onClick={() => handleUpgrade(planId)}
                    disabled={actionLoading === planId}
                    className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                      isDowngrade
                        ? 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {actionLoading === planId ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                        Processing...
                      </div>
                    ) : (
                      isDowngrade ? 'Downgrade' : (planId === 'free' ? 'Downgrade to Free' : 'Upgrade')
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Cancel Subscription */}
      {!isFreePlan && !isCancelled && (
        <div className="mt-8 pt-6 border-t border-gray-200">
          <button
            onClick={handleCancel}
            disabled={actionLoading === 'cancel'}
            className="text-red-600 hover:text-red-700 font-medium disabled:opacity-50"
          >
            {actionLoading === 'cancel' ? 'Cancelling...' : 'Cancel Subscription'}
          </button>
        </div>
      )}
    </div>
  );
};

export default SubscriptionManager;
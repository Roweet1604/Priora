import { Building, Check, Crown, Sparkles, Zap } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SUBSCRIPTION_PLANS } from '../config/stripe';
import { useAuth } from '../context/AuthContext';
import { createCheckoutSession, updateUserSubscription } from '../services/subscriptionService';

const PricingPage = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(null);

  const handlePlanSelect = async (planId) => {
    if (planId === 'free') {
      // Update to free plan and redirect
      try {
        await updateUserSubscription(currentUser.uid, 'free');
        navigate('/client-dashboard');
      } catch (error) {
        alert('Error selecting free plan: ' + error.message);
      }
      return;
    }

    setLoading(planId);
    try {
      const plan = SUBSCRIPTION_PLANS[planId];
      const session = await createCheckoutSession(currentUser.uid, plan.id, planId);
      
      // In production, redirect to Stripe Checkout
      // window.location.href = session.url;
      
      // For demo, simulate successful payment
      await updateUserSubscription(currentUser.uid, planId);
      navigate('/client-dashboard');
    } catch (error) {
      alert('Error creating checkout session: ' + error.message);
    } finally {
      setLoading(null);
    }
  };

  const getPlanIcon = (planId) => {
    switch (planId) {
      case 'free': return <Zap className="w-8 h-8 text-green-500" />;
      case 'starter': return <Crown className="w-8 h-8 text-blue-500" />;
      case 'professional': return <Building className="w-8 h-8 text-purple-500" />;
      case 'enterprise': return <Sparkles className="w-8 h-8 text-orange-500" />;
      default: return <Zap className="w-8 h-8 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Select the perfect plan for your team size and workflow needs
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {Object.entries(SUBSCRIPTION_PLANS).map(([planId, plan]) => (
            <div
              key={planId}
              className={`bg-white rounded-2xl shadow-lg p-8 relative transition-transform hover:scale-105 ${
                planId === 'professional' ? 'ring-2 ring-purple-500 ring-opacity-50' : ''
              }`}
            >
              {planId === 'professional' && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-purple-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center mb-8">
                <div className="flex justify-center mb-4">
                  {getPlanIcon(planId)}
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {plan.name}
                </h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-gray-900">
                    ₹{plan.price}
                  </span>
                  {plan.price > 0 && (
                    <span className="text-gray-600">/month</span>
                  )}
                </div>
                <p className="text-gray-600">
                  Up to {plan.employeeLimit} employees
                </p>
              </div>

              <ul className="space-y-4 mb-8">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-center">
                    <Check className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" />
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handlePlanSelect(planId)}
                disabled={loading === planId}
                className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors ${
                  planId === 'free'
                    ? 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                    : planId === 'professional'
                    ? 'bg-purple-600 text-white hover:bg-purple-700'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {loading === planId ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                    Processing...
                  </div>
                ) : (
                  planId === 'free' ? 'Start Free' : 'Get Started'
                )}
              </button>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <p className="text-gray-600 mb-4">
            Need more than 50 employees? Contact us for custom pricing.
          </p>
          <button
            onClick={() => navigate('/client-dashboard')}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            Skip for now →
          </button>
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
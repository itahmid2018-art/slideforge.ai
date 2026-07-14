import React, { useState } from 'react';
import { CreditCard, ShieldCheck, Sparkles, Receipt, RefreshCw, XCircle, ArrowUpRight } from 'lucide-react';
import { Profile, SubscriptionTier } from '../types';

interface StripeSimulatorProps {
  user: Profile;
  onSubscriptionUpdated: (updatedUser: Profile) => void;
  onClose: () => void;
}

export default function StripeSimulator({ user, onSubscriptionUpdated, onClose }: StripeSimulatorProps) {
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTier>('premium');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('***');
  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [promoStatus, setPromoStatus] = useState('');

  const getPrice = () => {
    const base = selectedPlan === 'premium' ? 12 : selectedPlan === 'enterprise' ? 49 : 0;
    return Math.max(0, base - appliedDiscount);
  };

  const handleApplyPromo = () => {
    if (promoCode.trim().toUpperCase() === 'FORGE50') {
      setAppliedDiscount(selectedPlan === 'premium' ? 6 : 24.5);
      setPromoStatus('50% Discount Applied!');
    } else if (promoCode.trim().toUpperCase() === 'WELCOME10') {
      setAppliedDiscount(selectedPlan === 'premium' ? 3 : 10);
      setPromoStatus('Discount applied!');
    } else {
      setPromoStatus('Invalid Promo Code');
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/subscriptions/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id
        },
        body: JSON.stringify({ planTier: selectedPlan })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Simulated checkout failed');
      }

      setSuccess(true);
      setTimeout(() => {
        onSubscriptionUpdated(data.user);
        onClose();
      }, 1800);
    } catch (err) {
      console.error(err);
      alert("Simulated transaction failed. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSub = async () => {
    if (!window.confirm("Are you sure you want to cancel your subscription back to the Free plan?")) return;
    setLoading(true);

    try {
      const res = await fetch('/api/subscriptions/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id
        }
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      onSubscriptionUpdated(data.user);
      onClose();
    } catch (err) {
      console.error(err);
      alert("Cancellation failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden">
      {/* Stripe Branded Top Banner */}
      <div className="bg-indigo-600 px-6 py-5 text-white flex justify-between items-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-indigo-600" />
        <div className="relative z-10 flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-indigo-200" />
          <h3 className="font-bold tracking-wide text-sm uppercase">SlideForge Secure Stripe billing</h3>
        </div>
        <div className="relative z-10 text-[10px] font-mono bg-white/20 px-2 py-0.5 rounded uppercase">
          Sandbox Mode
        </div>
      </div>

      {/* Main Billing Simulator layout */}
      <div className="p-6">
        {success ? (
          <div className="py-12 text-center flex flex-col items-center justify-center space-y-4">
            <div className="h-16 w-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 animate-bounce">
              <ShieldCheck className="h-10 w-10" />
            </div>
            <h4 className="text-xl font-bold text-slate-800">Subscription Upgraded Successfully!</h4>
            <p className="text-slate-500 text-xs">Payment processed securely via simulated Stripe gateway.</p>
            <p className="text-[10px] text-indigo-500 font-mono">Updating subscription profile database state...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Active User Tier Status */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex justify-between items-center">
              <div>
                <p className="text-xs text-slate-400 font-medium">Your Current Tier Status</p>
                <p className="text-sm font-extrabold text-slate-700 uppercase tracking-wide mt-0.5">
                  {user.subscriptionTier} Plan
                </p>
              </div>
              {user.subscriptionTier !== 'free' ? (
                <button
                  onClick={handleCancelSub}
                  disabled={loading}
                  className="py-1.5 px-3 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" /> Downgrade to Free
                </button>
              ) : (
                <div className="flex gap-1 items-center px-2 py-1 bg-indigo-50 text-indigo-600 rounded text-[10px] font-bold">
                  <Sparkles className="h-3 w-3" /> Upgrade Available
                </div>
              )}
            </div>

            {/* Plan selector (if user is free or wants to change) */}
            {user.subscriptionTier === 'free' && (
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Select Subscription Plan
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => { setSelectedPlan('premium'); setAppliedDiscount(0); }}
                    className={`p-4 border rounded-xl text-left transition-all flex flex-col justify-between ${
                      selectedPlan === 'premium'
                        ? 'border-indigo-600 bg-indigo-50/10 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <span className="font-extrabold text-sm text-slate-800">Premium</span>
                      <p className="text-[10px] text-slate-400 mt-1">Unlimited edits, 100 AI visual generations.</p>
                    </div>
                    <span className="text-xl font-extrabold text-slate-800 mt-4">$12 <span className="text-[10px] font-normal text-slate-400">/mo</span></span>
                  </button>

                  <button
                    onClick={() => { setSelectedPlan('enterprise'); setAppliedDiscount(0); }}
                    className={`p-4 border rounded-xl text-left transition-all flex flex-col justify-between ${
                      selectedPlan === 'enterprise'
                        ? 'border-indigo-600 bg-indigo-50/10 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <span className="font-extrabold text-sm text-slate-800">Enterprise</span>
                      <p className="text-[10px] text-slate-400 mt-1">SSO setup, limitless AI visuals, priority servers.</p>
                    </div>
                    <span className="text-xl font-extrabold text-slate-800 mt-4">$49 <span className="text-[10px] font-normal text-slate-400">/mo</span></span>
                  </button>
                </div>
              </div>
            )}

            {user.subscriptionTier === 'free' && (
              <form onSubmit={handleCheckout} className="space-y-4">
                {/* Credit card inputs */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Secure Credit Card details
                  </label>
                  <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                    <div className="p-3 bg-slate-50/40 flex items-center justify-between">
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="text-sm text-slate-700 bg-transparent focus:outline-none w-full"
                        placeholder="Card Number"
                        required
                      />
                      <CreditCard className="h-4.5 w-4.5 text-slate-400 shrink-0" />
                    </div>
                    <div className="grid grid-cols-2">
                      <div className="p-3">
                        <input
                          type="text"
                          value={expiry}
                          onChange={(e) => setExpiry(e.target.value)}
                          className="text-sm text-slate-700 bg-transparent focus:outline-none w-full"
                          placeholder="MM/YY"
                          required
                        />
                      </div>
                      <div className="p-3 border-l border-slate-100">
                        <input
                          type="password"
                          value={cvv}
                          onChange={(e) => setCvv(e.target.value)}
                          className="text-sm text-slate-700 bg-transparent focus:outline-none w-full"
                          placeholder="CVV"
                          maxLength={3}
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Promo Code Input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 flex-1 uppercase"
                    placeholder="ENTER PROMO CODE (e.g. FORGE50)"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="py-1.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-all"
                  >
                    Apply
                  </button>
                </div>
                {promoStatus && (
                  <p className="text-[10px] text-indigo-600 font-bold tracking-wide text-left mt-0.5">{promoStatus}</p>
                )}

                {/* Simulated Invoice Summary */}
                <div className="bg-slate-50/60 rounded-xl p-4 border border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>{selectedPlan.toUpperCase()} Monthly Plan Price</span>
                    <span>${selectedPlan === 'premium' ? 12 : 49}.00</span>
                  </div>
                  {appliedDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>Applied Promo Discount</span>
                      <span>-${appliedDiscount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-500 border-b border-dashed border-slate-200 pb-2">
                    <span>Processing Fees / Sales Tax</span>
                    <span className="font-mono">$0.00</span>
                  </div>
                  <div className="flex justify-between text-slate-800 font-extrabold text-sm pt-1">
                    <span>Total Bill To Pay</span>
                    <span>${getPrice().toFixed(2)}</span>
                  </div>
                </div>

                {/* Action button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-sm tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Authorize Secure Payment of ${getPrice().toFixed(2)}
                    </>
                  )}
                </button>
              </form>
            )}

            {user.subscriptionTier !== 'free' && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-4">
                <div className="flex items-start gap-3">
                  <Receipt className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-xs text-slate-800">Active billing profile managed</h5>
                    <p className="text-slate-500 text-[10px] mt-0.5">
                      Your subscription is active and renews automatically every 30 days. Your simulated billing invoices are delivered directly to your profile.
                    </p>
                  </div>
                </div>

                <div className="border-t border-slate-200/60 pt-4 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Transaction log</p>
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span className="flex items-center gap-1"><ArrowUpRight className="h-3 w-3 text-emerald-500" /> Subscription Renewal</span>
                    <span className="font-mono font-medium">${user.subscriptionTier === 'premium' ? '12.00' : '49.00'}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-slate-400">
                    <span>Processed successfully</span>
                    <span>{new Date().toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

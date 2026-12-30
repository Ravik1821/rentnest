import React, { useState, useEffect } from 'react';
import { AlertCircle } from 'lucide-react';

export default function ForgotPasswordPage({ navigateTo, routeParams }) {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [otpSent, setOtpSent] = useState(routeParams?.otpSent || false);
  const email = routeParams?.email || '';

  useEffect(() => {
    if (routeParams?.otpSent) {
      setOtpSent(true);
    }
  }, [routeParams]);

  const sendOtp = async () => {
    if (!email) return;

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to send OTP');
      }

      setOtpSent(true);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/verify-reset-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Invalid OTP');
      }

      navigateTo('reset-password', { resetToken: data.resetToken, email: data.email });
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  if (!email) {
    return (
      <div className="flex-grow flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50" id="forgot-password-page">
        <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-3xl shadow-sm border border-slate-100/80">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Forgot <span className="text-orange-600">Password</span>
            </h2>
            <p className="mt-2 text-sm text-slate-500 font-medium">
              Please go back to the login page and enter your email address first.
            </p>
          </div>
          <div className="text-center">
            <button
              type="button"
              onClick={() => navigateTo('login')}
              className="text-orange-600 hover:text-orange-700 font-bold hover:underline focus:outline-none cursor-pointer"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!otpSent) {
    return (
      <div className="flex-grow flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50" id="forgot-password-page">
        <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-3xl shadow-sm border border-slate-100/80">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Forgot <span className="text-orange-600">Password</span>
            </h2>
            <p className="mt-2 text-sm text-slate-500 font-medium">
              We will send a verification code to your registered email.
            </p>
            <p className="text-sm font-bold text-slate-800">{email}</p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3.5 rounded-xl flex items-start space-x-2">
              <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={sendOtp}
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-3 px-4 rounded-xl shadow-md transition duration-200 cursor-pointer flex items-center justify-center space-x-2"
              id="forgot-resend-btn"
            >
              <span>{loading ? 'Sending...' : 'Send OTP'}</span>
            </button>
          </div>

          <div className="text-center mt-6">
            <p className="text-sm text-slate-500 font-medium">
              <button
                onClick={() => navigateTo('login')}
                className="text-orange-600 hover:text-orange-700 font-bold hover:underline focus:outline-none cursor-pointer"
              >
                Back to Login
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-grow flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50" id="forgot-password-page">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-3xl shadow-sm border border-slate-100/80">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Verify <span className="text-orange-600">OTP</span>
          </h2>
          <p className="mt-2 text-sm text-slate-500 font-medium">
            Enter the 6-digit OTP sent to your email.
          </p>
          <p className="text-sm font-bold text-slate-800">{email}</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3.5 rounded-xl flex items-start space-x-2">
            <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleVerifyOtp}>
          <div className="space-y-4">
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Enter OTP</label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="pl-10.5 w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition"
                id="forgot-otp-input"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-3 px-4 rounded-xl shadow-md transition duration-200 cursor-pointer flex items-center justify-center space-x-2"
              id="forgot-verify-btn"
            >
              <span>{loading ? 'Verifying...' : 'Verify OTP'}</span>
            </button>
          </div>
        </form>

        <div className="text-center mt-6">
          <p className="text-sm text-slate-500 font-medium">
            <button
              onClick={() => navigateTo('login')}
              className="text-orange-600 hover:text-orange-700 font-bold hover:underline focus:outline-none cursor-pointer"
            >
              Back to Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

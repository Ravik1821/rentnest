import React, { useState } from 'react';
import { User, Mail, Lock, Phone, UserCheck, AlertCircle, Home } from 'lucide-react';

export default function RegisterPage({ onRegisterSuccess, navigateTo, routeParams }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('Customer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password || !phone || !role) {
      setError('Please fill in all fields.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role, phone })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      // Success, login automatically with registered details
      const token = data.token;
      if (token) {
        localStorage.setItem('rentnest_token', token);
      }
      onRegisterSuccess({ ...data.user, token });
    } catch (err) {
      setError(err.message || 'Failed to register account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-grow flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50" id="register-page">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-3xl shadow-sm border border-slate-100/80">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Create <span className="text-orange-600">RentNest</span> Account
          </h2>
          <p className="mt-2 text-sm text-slate-500 font-medium">
            Sign up to rent properties, post listings, or audit users.
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3.5 rounded-xl flex items-start space-x-2">
            <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {/* Name Field */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Full Name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User className="h-4.5 w-4.5" />
              </div>
              <input
                type="text"
                required
                placeholder="e.g. John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="pl-10.5 w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition"
                id="reg-name-input"
              />
            </div>
          </div>

          {/* Email Field */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <input
                type="email"
                required
                placeholder="e.g. johndoe@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10.5 w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition"
                id="reg-email-input"
              />
            </div>
          </div>

          {/* Phone Field */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Mobile Number</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Phone className="h-4.5 w-4.5" />
              </div>
              <input
                type="tel"
                required
                placeholder="e.g. +91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="pl-10.5 w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition"
                id="reg-phone-input"
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="h-4.5 w-4.5" />
              </div>
              <input
                type="password"
                required
                placeholder="Create password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10.5 w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition"
                id="reg-password-input"
              />
            </div>
          </div>

          {/* Role Grid Selection */}
          <div className="flex flex-col space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Select Your Role</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { name: 'Customer', icon: UserCheck, desc: 'Find Rent' },
                { name: 'Owner', icon: Home, desc: 'List Rent' },
              ].map((roleOption) => {
                const IconComponent = roleOption.icon;
                const isSelected = role === roleOption.name;
                return (
                  <button
                    key={roleOption.name}
                    type="button"
                    onClick={() => setRole(roleOption.name)}
                    className={`p-3.5 border rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition ${
                      isSelected 
                        ? 'border-orange-500 bg-orange-50 text-orange-600 shadow-xs font-bold' 
                        : 'border-slate-200 hover:border-orange-200 hover:bg-slate-50 text-slate-500 font-medium'
                    }`}
                  >
                    <IconComponent className="h-5 w-5 mb-1 shrink-0" />
                    <span className="text-xs block">{roleOption.name}</span>
                    <span className="text-[9px] text-slate-400 mt-0.5">{roleOption.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-3 px-4 rounded-xl shadow-md transition duration-200 cursor-pointer flex items-center justify-center space-x-2 mt-2"
              id="reg-submit-btn"
            >
              <UserCheck className="h-5 w-5" />
              <span>{loading ? 'Creating Account...' : 'Register'}</span>
            </button>
          </div>
        </form>

        <div className="text-center mt-6">
          <p className="text-sm text-slate-500 font-medium">
            Already have an account?{' '}
            <button
              onClick={() => navigateTo('login', routeParams)}
              className="text-orange-600 hover:text-orange-700 font-bold hover:underline focus:outline-none cursor-pointer"
            >
              Sign In Here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

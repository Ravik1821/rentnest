import React, { useState, useEffect } from 'react';
import { ShieldAlert, Save, X, User, Phone, Mail, Hash, BadgeInfo } from 'lucide-react';

export default function ProfileForm({ user, onClose, onProfileUpdate }) {
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email] = useState(user?.email || '');

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const validateField = (field, value) => {
    const errors = { ...fieldErrors };
    switch (field) {
      case 'name':
        if (!value || !value.trim()) errors.name = 'Name is required.';
        else if (value.trim().length > 100) errors.name = 'Name is too long.';
        else delete errors.name;
        break;
      case 'phone':
        if (!value || !value.trim()) errors.phone = 'Phone number is required.';
        else delete errors.phone;
        break;
      default:
        break;
    }
    setFieldErrors(errors);
    return !errors[field];
  };

  const validateForm = () => {
    const errors = {};
    if (!name || !name.trim()) errors.name = 'Name is required.';
    else if (name.trim().length > 100) errors.name = 'Name is too long.';
    if (!phone || !phone.trim()) errors.phone = 'Phone number is required.';

    setFieldErrors(errors);
    setTouched({ name: true, phone: true });
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(user?.token ? { 'Authorization': `Bearer ${user.token}` } : {})
        },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update profile.');
      }

      setSuccess('Profile updated successfully!');
      onProfileUpdate?.(data.user);
      setTimeout(() => {
        onClose?.();
      }, 1200);
    } catch (err) {
      setError(err.message || 'An error occurred while updating profile.');
    } finally {
      setLoading(false);
    }
  };

  const getInputClassName = (fieldName) => {
    const base = "w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition";
    const isError = fieldErrors[fieldName] && touched[fieldName];
    return `${base} ${isError ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200'}`;
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-xl font-extrabold text-slate-800">Edit Profile</h2>
        <p className="text-slate-500 text-xs mt-1 font-medium">Update your personal information.</p>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl flex items-start space-x-2">
          <ShieldAlert className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-4 rounded-xl flex items-start space-x-2">
          <Save className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="flex flex-col space-y-1.5 sm:col-span-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
              <User className="h-3.5 w-3.5 text-orange-500" />
              <span>Full Name *</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                validateField('name', e.target.value);
              }}
              onBlur={(e) => {
                setTouched(prev => ({ ...prev, name: true }));
                validateField('name', e.target.value);
              }}
              className={getInputClassName('name')}
              id="profile-name-input"
            />
            {fieldErrors.name && touched.name && (
              <p className="mt-1 text-xs text-rose-600 font-medium flex items-center space-x-1">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.name}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              <span>Email Address</span>
            </label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
            />
            <p className="text-[10px] text-slate-400 font-medium">Email cannot be changed from this form.</p>
          </div>

          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
              <Phone className="h-3.5 w-3.5 text-orange-500" />
              <span>Phone Number *</span>
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                validateField('phone', e.target.value);
              }}
              onBlur={(e) => {
                setTouched(prev => ({ ...prev, phone: true }));
                validateField('phone', e.target.value);
              }}
              className={getInputClassName('phone')}
              id="profile-phone-input"
            />
            {fieldErrors.phone && touched.phone && (
              <p className="mt-1 text-xs text-rose-600 font-medium flex items-center space-x-1">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.phone}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
              <Hash className="h-3.5 w-3.5 text-slate-400" />
              <span>User ID</span>
            </label>
            <input
              type="text"
              value={user?.userId || ''}
              disabled
              className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-500 font-mono cursor-not-allowed"
            />
            <p className="text-[10px] text-slate-400 font-medium">User ID cannot be changed.</p>
          </div>

          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
              <BadgeInfo className="h-3.5 w-3.5 text-slate-400" />
              <span>Role</span>
            </label>
            <input
              type="text"
              value={user?.role || ''}
              disabled
              className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
            />
            <p className="text-[10px] text-slate-400 font-medium">Role cannot be changed from this form.</p>
          </div>
        </div>

        <div className="flex space-x-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="w-1/2 border border-slate-200 text-slate-600 font-bold py-2.5 rounded-xl hover:bg-slate-50 transition cursor-pointer text-sm text-center disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="w-1/2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-2.5 rounded-xl shadow-md transition cursor-pointer flex items-center justify-center space-x-2 text-sm"
            id="profile-save-btn"
          >
            <Save className="h-4 w-4" />
            <span>{loading ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

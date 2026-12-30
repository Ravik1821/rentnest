import React, { useState, useEffect } from 'react';
import { Shield, Users, Home, Calendar, Trash2, Mail, Phone, BadgeAlert, RefreshCw, AlertTriangle, Sparkles, Check, X, MessageSquare, Edit3, Unlock, Lock, Flag, Eye, Star, MessageCircle } from 'lucide-react';
import { getAuthHeaders } from '../utils/auth.js';
import ProfileForm from '../components/ProfileForm.jsx';

const REPORT_STATUS_STYLES = {
  'Pending': 'bg-amber-50 text-amber-700 border-amber-100',
  'Under Review': 'bg-blue-50 text-blue-700 border-blue-100',
  'Resolved': 'bg-emerald-50 text-emerald-700 border-emerald-100',
  'Dismissed': 'bg-slate-100 text-slate-600 border-slate-200'
};

export default function AdminDashboardPage({ user, navigateTo, onEditProperty, onProfileUpdate }) {
  const [activeTab, setActiveTab] = useState('users'); // users / properties / reviews / reports / profile
  const [stats, setStats] = useState({ usersCount: 0, propertiesCount: 0, bookingsCount: 0, reviewsCount: 0 });
  const [usersList, setUsersList] = useState([]);
  const [propertiesList, setPropertiesList] = useState([]);
  const [reportsList, setReportsList] = useState([]);
  // Review moderation
  const [reviewsList, setReviewsList] = useState([]);
  const [reviewReportsList, setReviewReportsList] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('all'); // all / flagged / reported
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectPropertyId, setRejectPropertyId] = useState('');
  const [rejectMessage, setRejectMessage] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);

  // Report moderation: report under inspection + its read-only conversation evidence
  const [activeReport, setActiveReport] = useState(null);
  const [reportEvidence, setReportEvidence] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportDetailError, setReportDetailError] = useState('');
  const [reportForm, setReportForm] = useState({ status: 'Pending', adminNote: '', resolutionMessage: '' });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      const authHeaders = getAuthHeaders();

      // Fetch stats
      const statsRes = await fetch('/api/admin/stats', {
        headers: authHeaders
      });
      const statsData = await statsRes.json();

      // Fetch users
      const usersRes = await fetch('/api/admin/users', {
        headers: authHeaders
      });
      const usersData = await usersRes.json();

      // Fetch properties
      const propsRes = await fetch('/api/admin/properties', {
        headers: authHeaders
      });
      const propsData = await propsRes.json();

      // Fetch chat moderation reports
      const reportsRes = await fetch('/api/admin/reports?targetType=Chat', {
        headers: authHeaders
      });
      const reportsData = await reportsRes.json();

      // Fetch reviews (moderation) and the reports raised against reviews
      const reviewsRes = await fetch('/api/admin/reviews', {
        headers: authHeaders
      });
      const reviewsData = await reviewsRes.json();

      const reviewReportsRes = await fetch('/api/admin/reports?targetType=Review', {
        headers: authHeaders
      });
      const reviewReportsData = await reviewReportsRes.json();

      if (!statsRes.ok || !usersRes.ok || !propsRes.ok || !reportsRes.ok || !reviewsRes.ok || !reviewReportsRes.ok) {
        throw new Error('Failed to fetch full administrative data streams.');
      }

      setStats(statsData);
      setUsersList(usersData);
      setPropertiesList(propsData);
      setReportsList(Array.isArray(reportsData) ? reportsData : []);
      setReviewsList(Array.isArray(reviewsData) ? reviewsData : []);
      setReviewReportsList(Array.isArray(reviewReportsData) ? reviewReportsData : []);
    } catch (err) {
      setError(err.message || 'Error loading administrator control data.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (userId === user.userId) {
      alert("Security constraint: You cannot delete your own active administrator profile.");
      return;
    }

    const confirmDelete = window.confirm(`Are you sure you want to delete the user account: "${userName}"? This will permanently delete all of their properties, bookings, and active favorites.`);
    if (!confirmDelete) return;

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/admin/user/${userId}`, { 
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete user.');
      }

      setSuccess(`User "${userName}" and associated metadata purged successfully.`);
      await fetchDashboardData();
    } catch (err) {
      setError(err.message || 'Could not delete user.');
    } finally {
      setActionLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleUnlockUser = async (userId, userName) => {
    const confirmUnlock = window.confirm(`Are you sure you want to unlock the account: "${userName}"?`);
    if (!confirmUnlock) return;

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/admin/user/${userId}/unlock`, {
        method: 'PATCH',
        headers: getAuthHeaders()
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to unlock user.');
      }

      setSuccess(`User "${userName}" has been unlocked successfully.`);
      await fetchDashboardData();
    } catch (err) {
      setError(err.message || 'Could not unlock user.');
    } finally {
      setActionLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleDeleteProperty = async (propertyId, propertyTitle) => {
    const confirmDelete = window.confirm(`Are you sure you want to delete listing: "${propertyTitle}"? This will clear all visit schedules linked to it.`);
    if (!confirmDelete) return;

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/admin/property/${propertyId}`, { 
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete property listing.');
      }

      setSuccess(`Listing "${propertyTitle}" purged successfully.`);
      await fetchDashboardData();
    } catch (err) {
      setError(err.message || 'Could not delete listing.');
    } finally {
      setActionLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleEditProperty = (propertyId) => {
    if (onEditProperty) {
      onEditProperty(propertyId);
    }
  };

  const handleApproveProperty = async (propertyId) => {
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/admin/properties/${propertyId}/approve`, {
        method: 'PATCH',
        headers: getAuthHeaders()
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to approve property.');
      }

      setSuccess('Property has been approved successfully!');
      await fetchDashboardData();
    } catch (err) {
      setError(err.message || 'Could not approve property.');
    } finally {
      setActionLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const openReportDetails = async (reportId) => {
    setReportDetailError('');
    setLoadingReport(true);
    setActiveReport(null);
    setReportEvidence(null);

    try {
      const response = await fetch(`/api/admin/reports/${reportId}`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load this report.');
      }

      setActiveReport(data.report);
      setReportEvidence(data.evidence);
      setReportForm({
        status: data.report.status,
        adminNote: data.report.adminNote || '',
        resolutionMessage: data.report.resolutionMessage || ''
      });
    } catch (err) {
      setReportDetailError(err.message || 'Could not load this report.');
    } finally {
      setLoadingReport(false);
    }
  };

  const closeReportDetails = () => {
    setActiveReport(null);
    setReportEvidence(null);
    setReportDetailError('');
  };

  // Review moderation. A flagged review is never removed automatically: the
  // flags are hints, the admin decides.
  const handleDeleteReview = async (review) => {
    const confirmDelete = window.confirm(
      `Remove the review by "${review.reviewer?.name || 'unknown user'}" (${review.rating}★)?\n\n` +
      'The review and any reports filed against it are permanently deleted.'
    );
    if (!confirmDelete) return;

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/admin/review/${review._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to remove review.');
      }

      setSuccess('Review removed.');
      await fetchDashboardData();
    } catch (err) {
      setError(err.message || 'Could not remove review.');
    } finally {
      setActionLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  // Saves status + the admin-only note + the reporter-facing resolution message.
  const handleSaveReport = async () => {
    if (!activeReport) return;

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/admin/reports/${activeReport._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          status: reportForm.status,
          adminNote: reportForm.adminNote,
          resolutionMessage: reportForm.resolutionMessage
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update the report.');
      }

      setActiveReport(data.data);
      setReportsList(prev => prev.map(item => (item._id === data.data._id ? { ...item, ...data.data } : item)));
      setReviewReportsList(prev => prev.map(item => (item._id === data.data._id ? { ...item, ...data.data } : item)));
      setSuccess('Report updated.');
      // Refresh the read-only evidence in case the thread changed meanwhile.
      await openReportDetails(data.data._id);
    } catch (err) {
      setError(err.message || 'Could not update the report.');
    } finally {
      setActionLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleRejectProperty = async () => {
    if (!rejectPropertyId) return;

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/admin/properties/${rejectPropertyId}/reject`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({ rejectionMessage: rejectMessage })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to reject property.');
      }

      setSuccess('Property has been rejected.');
      setShowRejectModal(false);
      setRejectMessage('');
      setRejectPropertyId('');
      await fetchDashboardData();
    } catch (err) {
      setError(err.message || 'Could not reject property.');
    } finally {
      setActionLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const openRejectModal = (propertyId) => {
    setRejectPropertyId(propertyId);
    setRejectMessage('');
    setShowRejectModal(true);
  };

  return (
    <div className="flex-grow bg-slate-50 py-8 px-4 sm:px-6 lg:px-8" id="admin-dashboard">
      <div className="max-w-6xl mx-auto">
        
        {/* Header Summary */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100/80 shadow-sm mb-8 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-3.5 rounded-2xl shadow-md">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">System Administration</h1>
              <p className="text-slate-500 text-sm font-medium">Site Moderator: {user.name} | Absolute Database Control Panel</p>
            </div>
          </div>
          <button
            onClick={fetchDashboardData}
            className="p-2.5 border border-slate-200 rounded-xl text-slate-600 hover:text-orange-500 hover:border-orange-200 transition cursor-pointer bg-white shadow-sm"
            title="Refresh statistics"
          >
            <RefreshCw className="h-5 w-5" />
          </button>
        </div>

        {/* Global Notifications */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl flex items-start space-x-2 mb-6">
            <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-4 rounded-xl flex items-start space-x-2 mb-6">
            <Sparkles className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {/* Admin KPI Metrics cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          
          {/* Card 1: Total Users */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100/80 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-2xl bg-orange-50 text-orange-600 shrink-0 border border-orange-100/30">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Registrations</p>
              <p className="text-3xl font-extrabold text-slate-800 mt-1">{stats.usersCount}</p>
            </div>
          </div>

          {/* Card 2: Total Listings */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100/80 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-2xl bg-sky-50 text-sky-600 shrink-0 border border-sky-100/30">
              <Home className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rental Listings</p>
              <p className="text-3xl font-extrabold text-slate-800 mt-1">{stats.propertiesCount}</p>
            </div>
          </div>

          {/* Card 3: Total Booked visits */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100/80 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-600 shrink-0 border border-emerald-100/30">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Scheduled Visits</p>
              <p className="text-3xl font-extrabold text-slate-800 mt-1">{stats.bookingsCount}</p>
            </div>
          </div>

          {/* Card 4: Reviews under moderation */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100/80 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-2xl bg-amber-50 text-amber-600 shrink-0 border border-amber-100/30">
              <Star className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Property Reviews</p>
              <p className="text-3xl font-extrabold text-slate-800 mt-1">{stats.reviewsCount || 0}</p>
            </div>
          </div>
        </div>

        {/* Tabs navigation & controls */}
        <div className="bg-white rounded-3xl border border-slate-100/80 shadow-sm overflow-hidden">
          
          {/* Tabs bar */}
          <div className="flex border-b border-slate-100 bg-slate-50/50">
            <button
              onClick={() => setActiveTab('users')}
              className={`flex-1 text-center py-4.5 font-bold text-sm transition cursor-pointer border-b-2 ${
                activeTab === 'users'
                  ? 'border-orange-500 text-orange-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-orange-500 hover:bg-slate-50/50'
              }`}
            >
              Manage Users Accounts ({usersList.length})
            </button>
            <button
              id="admin-properties-tab"
              onClick={() => setActiveTab('properties')}
              className={`flex-1 text-center py-4.5 font-bold text-sm transition cursor-pointer border-b-2 ${
                activeTab === 'properties'
                  ? 'border-orange-500 text-orange-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-orange-500 hover:bg-slate-50/50'
              }`}
            >
              Manage Property Listings ({propertiesList.length})
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`flex-1 text-center py-4.5 font-bold text-sm transition cursor-pointer border-b-2 ${
                activeTab === 'reviews'
                  ? 'border-orange-500 text-orange-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-orange-500 hover:bg-slate-50/50'
              }`}
              id="admin-reviews-tab"
            >
              Reviews ({reviewsList.length})
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`flex-1 text-center py-4.5 font-bold text-sm transition cursor-pointer border-b-2 ${
                activeTab === 'reports'
                  ? 'border-orange-500 text-orange-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-orange-500 hover:bg-slate-50/50'
              }`}
            >
              Chat Reports ({reportsList.length})
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex-1 text-center py-4.5 font-bold text-sm transition cursor-pointer border-b-2 ${
                activeTab === 'profile'
                  ? 'border-orange-500 text-orange-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-orange-500 hover:bg-slate-50/50'
              }`}
            >
              My Profile
            </button>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex justify-center py-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
              </div>
            ) : (
              <>
                {/* 1. Manage Users Table */}
                {activeTab === 'users' && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-sm text-left">
                      <thead>
                        <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                          <th className="px-4 py-3.5">Name / ID</th>
                          <th className="px-4 py-3.5">Role</th>
                          <th className="px-4 py-3.5">Email</th>
                          <th className="px-4 py-3.5">Phone</th>
                          <th className="px-4 py-3.5 text-center">Status</th>
                          <th className="px-4 py-3.5 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {usersList.map((usr) => (
                          <tr key={usr._id} className="hover:bg-slate-50/30 transition">
                            <td className="px-4 py-4 font-semibold text-slate-800">
                              <div>{usr.name}</div>
                              <span className="text-[10px] text-slate-400 font-mono font-normal">{usr._id}</span>
                            </td>
                            <td className="px-4 py-4">
                              <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                usr.role === 'Admin' ? 'bg-rose-50 text-rose-700 border-rose-100/50' :
                                usr.role === 'Owner' ? 'bg-sky-50 text-sky-700 border-sky-100/50' :
                                'bg-emerald-50 text-emerald-700 border-emerald-100/50'
                              }`}>
                                {usr.role}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-slate-600">
                              <div className="flex items-center space-x-1.5">
                                <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span>{usr.email}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-slate-600 font-mono">
                              <div className="flex items-center space-x-1.5">
                                <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span>{usr.phone}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center">
                              {usr.loginBlockedUntil && new Date(usr.loginBlockedUntil) > new Date() ? (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100/50">
                                  <Lock className="h-3 w-3 mr-1 shrink-0" />
                                  Locked
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100/50">
                                  Active
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-center">
                              {usr.userId === user.userId ? (
                                <span className="text-xs text-slate-400 italic">Self (Admin)</span>
                              ) : usr.loginBlockedUntil && new Date(usr.loginBlockedUntil) > new Date() ? (
                                <button
                                  onClick={() => handleUnlockUser(usr._id, usr.name)}
                                  disabled={actionLoading}
                                  className="p-1.5 text-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg transition disabled:opacity-50 cursor-pointer inline-flex items-center space-x-1 text-xs font-bold"
                                  title="Unlock user account"
                                >
                                  <Unlock className="h-4 w-4" />
                                  <span className="hidden sm:inline">Unlock</span>
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleDeleteUser(usr._id, usr.name)}
                                  disabled={actionLoading}
                                  className="p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 rounded-lg transition disabled:opacity-50 cursor-pointer inline-flex items-center space-x-1 text-xs font-bold"
                                  title="Delete User account"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  <span className="hidden sm:inline">Delete</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 2. Manage Properties Table */}
                {activeTab === 'properties' && (
                  <div className="overflow-x-auto">
                    {propertiesList.length > 0 ? (
                      <table className="min-w-full divide-y divide-slate-100 text-sm text-left">
                        <thead>
                          <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                            <th className="px-4 py-3.5">Thumbnail / Title</th>
                            <th className="px-4 py-3.5">Type / status</th>
                            <th className="px-4 py-3.5">Rent / Deposit</th>
                            <th className="px-4 py-3.5">City / Location</th>
                            <th className="px-4 py-3.5">Owner details</th>
                            <th className="px-4 py-3.5 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {propertiesList.map((prop) => (
                            <tr key={prop._id} className="hover:bg-slate-50/30 transition">
                              <td className="px-4 py-4 flex items-center space-x-3">
                                <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-100">
                                  <img
                                    src={prop.images?.[0] || "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80"}
                                    alt={prop.title}
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                                <span className="font-semibold text-slate-800 line-clamp-1 max-w-xs">{prop.title}</span>
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex flex-col space-y-1">
                                  <span className="text-xs font-bold text-slate-700">{prop.type}</span>
                                 <span className={`inline-flex px-1.5 py-0.5 rounded-full text-[9px] font-bold border w-fit ${
                                   prop.status === 'Available' ? 'bg-emerald-50 text-emerald-700 border-emerald-100/50' :
                                   prop.status === 'Rejected' ? 'bg-amber-50 text-amber-700 border-amber-100/50' :
                                   'bg-rose-50 text-rose-700 border-rose-100/50'
                                 }`}>
                                   {prop.status}
                                 </span>
                                </div>
                              </td>
                              <td className="px-4 py-4 text-slate-600 font-mono">
                                <div>Rent: <strong>₹{prop.rent.toLocaleString('en-IN')}</strong></div>
                                <div className="text-[10px] text-slate-400">Dep: ₹{prop.deposit.toLocaleString('en-IN')}</div>
                              </td>
                              <td className="px-4 py-4 text-slate-600">
                                <div>{prop.city}</div>
                                <span className="text-[10px] text-slate-400 line-clamp-1">{prop.address}</span>
                              </td>
                              <td className="px-4 py-4 text-xs">
                                <div className="font-semibold text-slate-800">{prop.ownerName}</div>
                                <span className="text-slate-400">{prop.ownerEmail}</span>
                              </td>
                              <td className="px-4 py-4 text-center">
                                <div className="flex items-center justify-center space-x-2">
                                  <button
                                    onClick={() => handleEditProperty(prop._id)}
                                    disabled={actionLoading}
                                    className="p-1.5 text-sky-500 hover:bg-sky-50 hover:text-sky-700 rounded-lg transition disabled:opacity-50 cursor-pointer inline-flex items-center space-x-1 text-xs font-bold"
                                    title="Edit property"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                    <span className="hidden sm:inline">Edit</span>
                                  </button>
                                  <button
                                    onClick={() => handleApproveProperty(prop._id)}
                                    disabled={actionLoading || prop.status === 'Available'}
                                    className="p-1.5 text-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg transition disabled:opacity-50 cursor-pointer inline-flex items-center space-x-1 text-xs font-bold"
                                    title="Approve property"
                                  >
                                    <Check className="h-4 w-4" />
                                    <span className="hidden sm:inline">Approve</span>
                                  </button>
                                  <button
                                    onClick={() => openRejectModal(prop._id)}
                                    disabled={actionLoading || prop.status === 'Rejected'}
                                    className="p-1.5 text-amber-500 hover:bg-amber-50 hover:text-amber-700 rounded-lg transition disabled:opacity-50 cursor-pointer inline-flex items-center space-x-1 text-xs font-bold"
                                    title="Reject property"
                                  >
                                    <X className="h-4 w-4" />
                                    <span className="hidden sm:inline">Reject</span>
                                  </button>
                                  <button
                                    onClick={() => handleDeleteProperty(prop._id, prop.title)}
                                    disabled={actionLoading}
                                    className="p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 rounded-lg transition disabled:opacity-50 cursor-pointer inline-flex items-center space-x-1 text-xs font-bold"
                                    title="Purge fake property listing"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    <span className="hidden sm:inline">Purge</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                  ) : (
                    <div className="text-center py-8">
                      <Home className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                      <h4 className="font-bold text-slate-700">No Listings in Database</h4>
                      <p className="text-xs text-slate-500 mt-1 font-medium">Currently there are zero listings in database.</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* 4. Review Moderation */}
          {activeTab === 'reviews' && (
            <div className="space-y-5">
              {/* Filters: every review, only suspicious ones, only reported ones */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: 'all', label: `All Reviews (${reviewsList.length})` },
                  { key: 'flagged', label: `Flagged (${reviewsList.filter(r => r.flagCount > 0).length})` },
                  { key: 'reported', label: `Reported Reviews (${reviewReportsList.length})` }
                ].map(filter => (
                  <button
                    key={filter.key}
                    onClick={() => setReviewFilter(filter.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      reviewFilter === filter.key
                        ? 'bg-orange-500 text-white border-orange-500'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                    id={`admin-review-filter-${filter.key}`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              {reviewFilter === 'reported' ? (
                reviewReportsList.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-sm text-left">
                      <thead>
                        <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                          <th className="px-4 py-3.5">Report</th>
                          <th className="px-4 py-3.5">Reported Review</th>
                          <th className="px-4 py-3.5">Reporter</th>
                          <th className="px-4 py-3.5">Reason</th>
                          <th className="px-4 py-3.5">Reported On</th>
                          <th className="px-4 py-3.5 text-center">Status</th>
                          <th className="px-4 py-3.5 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {reviewReportsList.map((report) => (
                          <tr key={report._id} className="hover:bg-slate-50/30 transition align-top">
                            <td className="px-4 py-4 text-slate-600 font-mono text-xs">{report._id}</td>
                            <td className="px-4 py-4 font-semibold text-slate-800">
                              <div className="flex items-center gap-1.5">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                <span>{report.review?.rating ?? '—'}</span>
                              </div>
                              <p className="text-xs text-slate-500 font-normal line-clamp-2 mt-0.5 max-w-[220px]">
                                {report.review?.comment || 'Review unavailable'}
                              </p>
                              <span className="text-[10px] text-slate-400 font-mono font-normal">{report.reviewId}</span>
                            </td>
                            <td className="px-4 py-4 font-semibold text-slate-800">
                              <div>{report.reporter?.name || 'Deleted User'}</div>
                              <span className="text-[10px] text-slate-400 font-mono font-normal">{report.reporterId}</span>
                            </td>
                            <td className="px-4 py-4 text-slate-700 font-semibold">
                              <div>{report.reason}</div>
                              {report.description && (
                                <p className="text-xs text-slate-500 font-normal line-clamp-2 mt-0.5 max-w-[220px]">{report.description}</p>
                              )}
                            </td>
                            <td className="px-4 py-4 text-slate-600 text-xs">{new Date(report.createdAt).toLocaleString()}</td>
                            <td className="px-4 py-4 text-center">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${REPORT_STATUS_STYLES[report.status] || REPORT_STATUS_STYLES.Pending}`}>
                                {report.status}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-center">
                              <button
                                onClick={() => openReportDetails(report._id)}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 border border-orange-100 bg-orange-50 px-3 py-1.5 rounded-lg transition cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View Report
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Flag className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                    <h4 className="font-bold text-slate-700">No Reported Reviews</h4>
                    <p className="text-xs text-slate-500 mt-1 font-medium">Reports filed by customers against a review appear here.</p>
                  </div>
                )
              ) : (
                <div className="overflow-x-auto">
                  {(() => {
                    const visible = reviewFilter === 'flagged' ? reviewsList.filter(r => r.flagCount > 0) : reviewsList;

                    if (!visible.length) {
                      return (
                        <div className="text-center py-8">
                          <Star className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                          <h4 className="font-bold text-slate-700">
                            {reviewFilter === 'flagged' ? 'No Flagged Reviews' : 'No Reviews Yet'}
                          </h4>
                          <p className="text-xs text-slate-500 mt-1 font-medium">
                            {reviewFilter === 'flagged'
                              ? 'Reviews with repeated reports, repeated text or bursts of submissions show up here.'
                              : 'Customer reviews of properties appear here.'}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <table className="min-w-full divide-y divide-slate-100 text-sm text-left">
                        <thead>
                          <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                            <th className="px-4 py-3.5">Reviewer</th>
                            <th className="px-4 py-3.5">Property</th>
                            <th className="px-4 py-3.5">Rating</th>
                            <th className="px-4 py-3.5">Review</th>
                            <th className="px-4 py-3.5">Signals</th>
                            <th className="px-4 py-3.5">Posted</th>
                            <th className="px-4 py-3.5 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {visible.map((review) => (
                            <tr key={review._id} className="hover:bg-slate-50/30 transition align-top">
                              <td className="px-4 py-4 font-semibold text-slate-800">
                                <div>{review.reviewer?.name || 'Deleted User'}</div>
                                <span className="text-[10px] text-slate-400 font-mono font-normal">{review.userId}</span>
                              </td>
                              <td className="px-4 py-4 text-slate-600">
                                <div className="font-semibold text-slate-800 line-clamp-1">{review.property?.title || 'Property unavailable'}</div>
                                <span className="text-[10px] text-slate-400 font-mono">{review.propertyId}</span>
                              </td>
                              <td className="px-4 py-4">
                                <span className="inline-flex items-center gap-1 text-slate-700 font-bold">
                                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                  {review.rating}
                                </span>
                              </td>
                              <td className="px-4 py-4 text-slate-700 max-w-[280px]">
                                <p className="text-xs leading-relaxed whitespace-pre-wrap break-words">{review.comment}</p>
                              </td>
                              <td className="px-4 py-4">
                                {review.flagCount > 0 ? (
                                  <div className="space-y-1">
                                    {review.flags.map((flag) => (
                                      <span key={flag} className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100">
                                        {flag}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-slate-400 font-medium">None</span>
                                )}
                                {review.reportCount > 0 && (
                                  <p className="text-[10px] text-rose-600 font-bold mt-1">{review.reportCount} report(s)</p>
                                )}
                              </td>
                              <td className="px-4 py-4 text-slate-600 text-xs whitespace-nowrap">
                                {new Date(review.createdAt).toLocaleDateString()}
                              </td>
                              <td className="px-4 py-4 text-center">
                                <button
                                  onClick={() => handleDeleteReview(review)}
                                  disabled={actionLoading}
                                  className="p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 rounded-lg transition disabled:opacity-50 cursor-pointer inline-flex items-center space-x-1 text-xs font-bold"
                                  title="Remove review"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  <span className="hidden sm:inline">Remove</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* 5. Chat Reports */}
          {activeTab === 'reports' && (
            <div className="overflow-x-auto">
              {reportsList.length > 0 ? (
                <table className="min-w-full divide-y divide-slate-100 text-sm text-left">
                  <thead>
                    <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                      <th className="px-4 py-3.5">Report</th>
                      <th className="px-4 py-3.5">Reporter</th>
                      <th className="px-4 py-3.5">Reported User</th>
                      <th className="px-4 py-3.5">Reason</th>
                      <th className="px-4 py-3.5">Reported On</th>
                      <th className="px-4 py-3.5 text-center">Status</th>
                      <th className="px-4 py-3.5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {reportsList.map((report) => (
                      <tr key={report._id} className="hover:bg-slate-50/30 transition align-top">
                        <td className="px-4 py-4 text-slate-600 font-mono text-xs">{report._id}</td>
                        <td className="px-4 py-4 font-semibold text-slate-800">
                          <div>{report.reporter?.name || 'Deleted User'}</div>
                          <span className="text-[10px] text-slate-400 font-mono font-normal">{report.reporterId}</span>
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-800">
                          <div>{report.reportedUser?.name || 'Deleted User'}</div>
                          <span className="text-[10px] text-slate-400 font-mono font-normal">{report.reportedId}</span>
                        </td>
                        <td className="px-4 py-4 text-slate-700 font-semibold">{report.reason}</td>
                        <td className="px-4 py-4 text-slate-600 text-xs">
                          {new Date(report.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${REPORT_STATUS_STYLES[report.status] || REPORT_STATUS_STYLES.Pending}`}>
                            {report.status}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <button
                            onClick={() => openReportDetails(report._id)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 border border-orange-100 bg-orange-50 px-3 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Report
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-8">
                  <Flag className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                  <h4 className="font-bold text-slate-700">No Reports Submitted</h4>
                  <p className="text-xs text-slate-500 mt-1 font-medium">Chat reports raised by customers and owners appear here.</p>
                </div>
              )}
            </div>
          )}

          {/* 3. Admin Profile Panel */}
          {activeTab === 'profile' && (
            <div className="p-6">
              {editingProfile ? (
                <ProfileForm
                  user={user}
                  onClose={() => setEditingProfile(false)}
                  onProfileUpdate={(updatedUser) => {
                    onProfileUpdate?.(updatedUser);
                  }}
                />
              ) : (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-800">Administrator Profile</h2>
                      <p className="text-slate-500 text-xs mt-1 font-medium">View and manage your administrator account details.</p>
                    </div>
                    <button
                      onClick={() => setEditingProfile(true)}
                      className="bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-2 px-4 rounded-xl text-xs transition cursor-pointer border border-orange-100/50"
                    >
                      Edit Profile
                    </button>
                  </div>

                  <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="flex flex-col space-y-1">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Administrator Name</span>
                        <span className="font-bold text-slate-800 text-base">{user.name}</span>
                      </div>

                      <div className="flex flex-col space-y-1">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</span>
                        <span className="font-medium text-slate-800 text-base">{user.email}</span>
                      </div>

                      <div className="flex flex-col space-y-1">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Mobile Number</span>
                        <span className="font-mono text-slate-800 text-base">{user.phone || 'N/A'}</span>
                      </div>

                      <div className="flex flex-col space-y-1">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Access Role</span>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100/50 w-fit">
                          {user.role}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Report Details + read-only conversation evidence */}
      {(loadingReport || reportDetailError || activeReport) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={closeReportDetails}
        >
          <div
            className="w-full max-w-3xl bg-white rounded-3xl shadow-xl border border-slate-100 my-auto"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Report details"
          >
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-4 flex items-center justify-between rounded-t-3xl">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Flag className="h-5 w-5" />
                <span>Report Details</span>
              </h3>
              <button
                onClick={closeReportDetails}
                className="text-white hover:text-orange-100 font-extrabold text-lg focus:outline-none cursor-pointer"
                aria-label="Close report details"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {loadingReport && (
                <div className="flex justify-center py-10">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                </div>
              )}

              {reportDetailError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
                  {reportDetailError}
                </div>
              )}

              {activeReport && (
                <>
                  {/* Report information */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Report ID</p>
                      <p className="font-mono text-xs text-slate-800 mt-0.5">{activeReport._id}</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</p>
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border mt-1 ${REPORT_STATUS_STYLES[activeReport.status] || REPORT_STATUS_STYLES.Pending}`}>
                        {activeReport.status}
                      </span>
                    </div>                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reporter</p>
                      <p className="font-semibold text-slate-800 mt-0.5">{activeReport.reporter?.name || 'Deleted User'}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{activeReport.reporterId}</p>
                      {activeReport.reporter?.email && <p className="text-[11px] text-slate-500">{activeReport.reporter.email}</p>}
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reported User</p>
                      <p className="font-semibold text-slate-800 mt-0.5">{activeReport.reportedUser?.name || 'Deleted User'}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{activeReport.reportedId}</p>
                      {activeReport.reportedUser?.email && <p className="text-[11px] text-slate-500">{activeReport.reportedUser.email}</p>}
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 sm:col-span-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Property</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {activeReport.property ? `${activeReport.property.title}${activeReport.property.city ? ` · ${activeReport.property.city}` : ''}` : 'Property unavailable'}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {activeReport.propertyId || '—'} ·{' '}
                        {activeReport.targetType === 'Review'
                          ? `Review ${activeReport.reviewId}`
                          : `Chat ${activeReport.conversationId}`}
                      </p>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reason</p>
                      <p className="font-semibold text-slate-800 mt-0.5">{activeReport.reason}</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Submitted</p>
                      <p className="text-slate-700 mt-0.5">{new Date(activeReport.createdAt).toLocaleString()}</p>
                      <p className="text-[11px] text-slate-400">Updated {new Date(activeReport.updatedAt).toLocaleString()}</p>
                    </div>
                  </div>

                  {activeReport.description && (
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Reporter Description</p>
                      <p className="text-sm text-slate-700 bg-slate-50 border border-slate-100 rounded-xl p-3 whitespace-pre-wrap break-words">
                        {activeReport.description}
                      </p>
                    </div>
                  )}

                  {/* Review evidence: what the reporter objected to */}
                  {activeReport.targetType === 'Review' && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Reported Review</p>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          {reportEvidence?.available ? `${reportEvidence.review.rating}★` : 'not available'}
                        </span>
                      </div>

                      {!reportEvidence?.available ? (
                        <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-3">
                          This review is no longer stored. It was removed by the reviewer or by a moderator after the
                          report was filed.
                        </p>
                      ) : (
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2">
                          <div className="flex items-center gap-1.5">
                            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                            <span className="font-bold text-slate-800 text-sm">{reportEvidence.review.rating} / 5</span>
                            <span className="text-[11px] text-slate-500 font-mono">{reportEvidence.review._id}</span>
                          </div>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">
                            {reportEvidence.review.comment}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Posted {new Date(reportEvidence.review.createdAt).toLocaleString()}
                            {reportEvidence.review.updatedAt !== reportEvidence.review.createdAt && (
                              <> · edited {new Date(reportEvidence.review.updatedAt).toLocaleString()}</>
                            )}
                          </p>
                          {reportEvidence.review.flags?.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {reportEvidence.review.flags.map((flag) => (
                                <span key={flag} className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100">
                                  {flag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Conversation evidence: strictly read-only */}
                  {activeReport.targetType !== 'Review' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Conversation Evidence (read-only)</p>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        {reportEvidence?.available ? `${reportEvidence.messages.length} message(s)` : 'not available'}
                      </span>
                    </div>

                    {!reportEvidence?.available ? (
                      <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-3">
                        This conversation is no longer stored. It was removed by the normal chat retention rules after the report was closed.
                      </p>
                    ) : reportEvidence.messages.length === 0 ? (
                      <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-3">
                        No messages were sent in this conversation.
                      </p>
                    ) : (
                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3 max-h-72 overflow-y-auto">
                        {reportEvidence.messages.map((message) => {
                          const senderIsReporter = message.senderId === activeReport.reporterId;
                          return (
                            <div key={message._id} className={`flex ${senderIsReporter ? 'justify-end' : 'justify-start'}`}>
                              <div className={`max-w-[85%] px-3 py-2 rounded-xl border ${senderIsReporter ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-slate-700 border-slate-200'}`}>
                                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                                  {senderIsReporter ? 'Reporter' : 'Reported user'}
                                </p>
                                <p className="text-sm whitespace-pre-wrap break-words mt-0.5">{message.message}</p>
                                <p className={`text-[10px] mt-1 text-right ${senderIsReporter ? 'text-orange-100' : 'text-slate-400'}`}>
                                  {new Date(message.createdAt).toLocaleString()}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  )}

                  {/* Moderation actions */}
                  <div className="border-t border-slate-100 pt-4 space-y-3">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Admin Actions</p>
                    <div className="flex flex-wrap gap-2">
                      {['Pending', 'Under Review', 'Resolved', 'Dismissed'].map(option => (
                        <button
                          key={option}
                          onClick={() => setReportForm(prev => ({ ...prev, status: option }))}
                          disabled={actionLoading || reportForm.status === option}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-50 ${
                            reportForm.status === option
                              ? 'bg-orange-500 text-white border-orange-500'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        Internal Note (admin only, never shown to the reporter)
                      </label>
                      <textarea
                        rows={2}
                        value={reportForm.adminNote}
                        onChange={(e) => setReportForm(prev => ({ ...prev, adminNote: e.target.value }))}
                        maxLength={1000}
                        placeholder="Internal moderation note..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        Resolution Message (visible to the reporter)
                      </label>
                      <textarea
                        rows={2}
                        value={reportForm.resolutionMessage}
                        onChange={(e) => setReportForm(prev => ({ ...prev, resolutionMessage: e.target.value }))}
                        maxLength={1000}
                        placeholder="Explain the outcome to the reporter..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 resize-none"
                      />
                    </div>

                    <button
                      onClick={handleSaveReport}
                      disabled={actionLoading}
                      className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-2.5 rounded-xl transition cursor-pointer"
                    >
                      {actionLoading ? 'Saving...' : 'Save Report'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Property Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-xl max-w-md w-full overflow-hidden border border-slate-100">
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-white p-5 flex justify-between items-center">
              <h3 className="font-bold text-lg flex items-center space-x-1.5">
                <X className="h-5 w-5" />
                <span>Reject Property</span>
              </h3>
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectMessage('');
                  setRejectPropertyId('');
                }}
                className="text-white hover:text-amber-100 font-extrabold text-lg focus:outline-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center">
                  <MessageSquare className="h-3.5 w-3.5 text-amber-500 mr-1" /> Reason (Optional)
                </label>
                <textarea
                  placeholder="Explain why this property is being rejected..."
                  rows={4}
                  value={rejectMessage}
                  onChange={(e) => setRejectMessage(e.target.value)}
                  maxLength={1000}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/10 focus:border-amber-500 transition resize-none"
                  id="reject-message-input"
                />
                <p className="text-[10px] text-slate-400 font-medium text-right">
                  {rejectMessage.length}/1000
                </p>
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectMessage('');
                    setRejectPropertyId('');
                  }}
                  disabled={actionLoading}
                  className="w-1/2 border border-slate-200 text-slate-600 font-bold py-2.5 rounded-xl hover:bg-slate-50 transition cursor-pointer text-sm text-center disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRejectProperty}
                  disabled={actionLoading}
                  className="w-1/2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold py-2.5 rounded-xl transition cursor-pointer text-sm text-center shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Rejecting...' : 'Reject Property'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Home, Calendar, User, PlusCircle, Edit3, Trash2, Check, X, ChevronRight, Eye, Phone, Mail, Clock, ShieldAlert, Sparkles, Flag } from 'lucide-react';
import { getAuthHeaders } from '../utils/auth.js';
import ProfileForm from '../components/ProfileForm.jsx';
import MyReportsPanel from '../components/MyReportsPanel.jsx';

export default function OwnerDashboardPage({ user, onAddProperty, onEditProperty, onViewDetails, navigateTo, routeParams, onRequestsUpdate, pendingRequestCount = 0, onProfileUpdate }) {
  const [activeTab, setActiveTab] = useState('properties'); // properties / requests / reports / profile
  const [properties, setProperties] = useState([]);
  const [requests, setRequests] = useState([]);
  
  const [loadingProps, setLoadingProps] = useState(true);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);

  useEffect(() => {
    if (routeParams?.tab) {
      setActiveTab(routeParams.tab);
    }
  }, [routeParams?.tab]);

  useEffect(() => {
    fetchProperties();
    fetchRequests();
  }, [user.userId]);

  const fetchProperties = async () => {
    try {
      setLoadingProps(true);
      const response = await fetch('/api/properties/all');
      const data = await response.json();
      if (!response.ok) throw new Error('Failed to fetch properties.');
      // Filter owned properties
      const owned = data.filter(p => p.ownerId === user.userId);
      setProperties(owned);
    } catch (err) {
      setError(err.message || 'Error loading properties.');
    } finally {
      setLoadingProps(false);
    }
  };

  const fetchRequests = async () => {
    try {
      setLoadingRequests(true);
      const response = await fetch(`/api/bookings/owner/${user.userId}`, {
        headers: {
          ...getAuthHeaders()
        }
      });
      const data = await response.json();
      if (!response.ok) throw new Error('Failed to fetch requests.');
      setRequests(data);
    } catch (err) {
      setError(err.message || 'Error loading requests.');
    } finally {
      setLoadingRequests(false);
    }
  };

  const handleUpdateBookingStatus = async (bookingId, newStatus) => {
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({ status: newStatus })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Update failed.');
      }

      setSuccess(`Visit request has been successfully ${newStatus.toLowerCase()}!`);
      
      // Refresh requests list
      await fetchRequests();
      onRequestsUpdate?.();
    } catch (err) {
      setError(err.message || 'Could not update request status.');
    } finally {
      setActionLoading(false);
      // clear status after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    }
  };

  const handleDeleteProperty = async (propertyId) => {
    const confirmDelete = window.confirm('Are you absolutely sure you want to delete this listing? All scheduled visits and favorites for this property will be removed.');
    if (!confirmDelete) return;

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/properties/${propertyId}/delete`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Deletion failed.');
      }

      setSuccess('Property listing deleted successfully.');
      // Refresh properties & requests
      await fetchProperties();
      await fetchRequests();
      onRequestsUpdate?.();
    } catch (err) {
      setError(err.message || 'Could not delete property listing.');
    } finally {
      setActionLoading(false);
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    }
  };

  return (
    <div className="flex-grow bg-slate-50 py-8 px-4 sm:px-6 lg:px-8" id="owner-dashboard">
      <div className="max-w-6xl mx-auto">
        
        {/* Header Summary */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100/80 shadow-sm mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-full bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center font-bold text-2xl">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Home Owner Workspace</h1>
              <p className="text-slate-500 text-sm font-medium">Welcome, {user.name}. Manage your listings and view schedules.</p>
            </div>
          </div>
          <button
            onClick={onAddProperty}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-5 rounded-xl text-sm transition cursor-pointer shadow-md hover:shadow-lg w-fit flex items-center space-x-1.5"
            id="add-new-property-btn"
          >
            <PlusCircle className="h-4.5 w-4.5 shrink-0" />
            <span>Add Property</span>
          </button>
        </div>

        {/* Global Notifications */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl flex items-start space-x-2 mb-6">
            <ShieldAlert className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-4 rounded-xl flex items-start space-x-2 mb-6">
            <Sparkles className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {/* Dash Board content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Side Tab triggers */}
          <div className="md:col-span-1 bg-white rounded-3xl border border-slate-100/80 shadow-sm p-4 h-fit space-y-1.5">
            <button
              onClick={() => setActiveTab('properties')}
              className={`w-full text-left px-4 py-3 rounded-xl font-bold text-sm transition flex items-center justify-between cursor-pointer ${
                activeTab === 'properties'
                  ? 'bg-orange-50/70 text-orange-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-orange-500'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Home className="h-4.5 w-4.5" />
                <span>My Properties ({properties.length})</span>
              </div>
              <ChevronRight className={`h-4 w-4 ${activeTab === 'properties' ? 'text-orange-500' : 'text-slate-300'}`} />
            </button>

            <button
              onClick={() => setActiveTab('requests')}
              className={`w-full text-left px-4 py-3 rounded-xl font-bold text-sm transition flex items-center justify-between cursor-pointer ${
                activeTab === 'requests'
                  ? 'bg-orange-50/70 text-orange-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-orange-500'
              }`}
            >
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4.5 w-4.5" />
                  <span>Visit Requests ({pendingRequestCount})</span>
                </div>
              <ChevronRight className={`h-4 w-4 ${activeTab === 'requests' ? 'text-orange-500' : 'text-slate-300'}`} />
            </button>


            <button
              onClick={() => setActiveTab('reports')}
              className={`w-full text-left px-4 py-3 rounded-xl font-bold text-sm transition flex items-center justify-between cursor-pointer ${
                activeTab === 'reports'
                  ? 'bg-orange-50/70 text-orange-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-orange-500'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Flag className="h-4.5 w-4.5" />
                <span>My Reports</span>
              </div>
              <ChevronRight className={`h-4 w-4 ${activeTab === 'reports' ? 'text-orange-500' : 'text-slate-300'}`} />
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full text-left px-4 py-3 rounded-xl font-bold text-sm transition flex items-center justify-between cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-orange-50/70 text-orange-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-orange-500'
              }`}
            >
              <div className="flex items-center space-x-2">
                <User className="h-4.5 w-4.5" />
                <span>My Profile Info</span>
              </div>
              <ChevronRight className={`h-4 w-4 ${activeTab === 'profile' ? 'text-orange-500' : 'text-slate-300'}`} />
            </button>
          </div>

          {/* Active Panel Content */}
          <div className="md:col-span-3">
            
            {/* 1. Properties Management Panel */}
            {activeTab === 'properties' && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-xl font-extrabold text-slate-800">My Listed Properties</h2>
                  <p className="text-slate-500 text-xs mt-1 font-medium">Manage active listings, edit pricing parameters, or delete listings.</p>
                </div>

                {loadingProps ? (
                  <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                  </div>
                ) : properties.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {properties.map((prop) => {
                      const isRented = prop.status === 'Rented';
                      const isRejected = prop.status === 'Rejected';
                      return (
                        <div key={prop._id} className="bg-white rounded-3xl border border-slate-100/80 overflow-hidden shadow-sm flex flex-col h-full hover:shadow-md transition">
                          <div className="relative h-40 w-full shrink-0">
                              <img
                                src={prop.images?.[0] || "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80"}
                                alt={prop.title}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            <span className="absolute top-2 left-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg shadow-xs">
                              {prop.type}
                            </span>
                            <span className={`absolute top-2 right-2 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg shadow-xs ${
                              isRented ? 'bg-rose-500' : isRejected ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}>
                              {prop.status}
                            </span>
                          </div>

                          {isRejected && prop.rejectionMessage && (
                            <div className="mx-4 mt-3 bg-amber-50 border border-amber-100 rounded-xl p-3">
                              <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider mb-1">Rejection Reason</p>
                              <p className="text-xs text-amber-800 font-medium leading-relaxed">{prop.rejectionMessage}</p>
                            </div>
                          )}
                          {isRejected && !prop.rejectionMessage && (
                            <div className="mx-4 mt-3 bg-amber-50 border border-amber-100 rounded-xl p-3">
                              <p className="text-xs text-amber-700 font-bold">Rejected</p>
                            </div>
                          )}

                          <div className="p-4 flex flex-col flex-grow">
                            <div className="text-sm font-extrabold text-orange-600 mb-1">
                              ₹{prop.rent.toLocaleString('en-IN')}<span className="text-[10px] font-normal text-slate-400">/mo</span>
                            </div>
                            <h3 className="font-bold text-slate-800 text-sm line-clamp-1 mb-1">{prop.title}</h3>
                            <p className="text-[11px] text-slate-400 font-bold mb-4">{prop.address}, {prop.city}</p>

                            {/* Actions button strip */}
                            <div className="grid grid-cols-3 gap-2 mt-auto pt-3 border-t border-slate-100">
                              <button
                                onClick={() => onViewDetails(prop._id)}
                                className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold py-1.5 px-2 rounded-lg text-xs transition text-center cursor-pointer flex items-center justify-center space-x-1"
                                title="View details"
                                id={`owner-view-property-${prop._id}`}
                              >
                                <Eye className="h-3.5 w-3.5 text-slate-500" />
                                <span className="hidden sm:inline">Details</span>
                              </button>
                               
                              <button
                                onClick={() => onEditProperty(prop._id)}
                                className="bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-1.5 px-2 rounded-lg text-xs transition text-center cursor-pointer flex items-center justify-center space-x-1 border border-orange-100/50"
                                title="Edit listing"
                                id={`owner-edit-property-${prop._id}`}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Edit</span>
                              </button>

                              <button
                                onClick={() => handleDeleteProperty(prop._id)}
                                disabled={actionLoading}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold py-1.5 px-2 rounded-lg text-xs transition text-center cursor-pointer flex items-center justify-center space-x-1 border border-rose-100/50 disabled:opacity-50"
                                title="Delete listing"
                                id={`owner-delete-property-${prop._id}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Delete</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center shadow-sm max-w-md mx-auto mt-6">
                    <Home className="h-10 w-10 text-orange-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-800 text-base mb-1">No Properties Listed</h3>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed font-medium">
                      You haven't posted any properties for rent yet. Click 'Add Property' above to list your home!
                    </p>
                    <button
                      onClick={onAddProperty}
                      className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-5 rounded-xl transition text-xs cursor-pointer shadow-md"
                    >
                      Post Your First Nest
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 2. Visit Requests approvals Panel */}
            {activeTab === 'requests' && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-xl font-extrabold text-slate-800">Visit Requests approvals</h2>
                  <p className="text-slate-500 text-xs mt-1 font-medium">Approve or Reject schedules submitted by prospective tenants.</p>
                </div>

                {loadingRequests ? (
                  <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                  </div>
                ) : requests.length > 0 ? (
                  <div className="space-y-4">
                    {requests.map((req) => {
                      const { _id, visitDate, visitTime, message, status, property, customer } = req;
                      const hasProperty = !!property;
                      const isPending = status === 'Pending';
                      const isApproved = status === 'Approved';
                      const isRejected = status === 'Rejected';

                      return (
                        <div key={_id} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition">
                          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-4">
                            <div>
                              <h3 className="font-bold text-slate-800 text-sm">
                                Listing: {hasProperty ? property.title : "Deleted Property Listing"}
                              </h3>
                              <p className="text-xs text-slate-400 flex items-center mt-1 font-medium">
                                <Clock className="h-3.5 w-3.5 text-orange-500 mr-1 shrink-0" />
                                <span>Preferred schedule: <strong className="text-slate-700">{visitDate} at {visitTime}</strong></span>
                              </p>
                            </div>
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold shadow-xs shrink-0 ${
                              isPending ? 'bg-amber-50 text-amber-800 border border-amber-200/50' :
                              isApproved ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/50' :
                              'bg-rose-50 text-rose-800 border border-rose-200/50'
                            }`}>
                              {status}
                            </span>
                          </div>

                          {/* Customer Details Box */}
                          {customer && (
                            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100/50 text-xs text-slate-600 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-2 font-medium">
                              <div className="flex items-center space-x-1.5">
                                <User className="h-3.5 w-3.5 text-orange-500 shrink-0" />
                                <span>Tenant: <strong className="text-slate-800">{customer.name}</strong></span>
                              </div>
                              <div className="flex items-center space-x-1.5">
                                <Phone className="h-3.5 w-3.5 text-orange-500 shrink-0" />
                                <span className="font-mono">{customer.phone}</span>
                              </div>
                              <div className="flex items-center space-x-1.5">
                                <Mail className="h-3.5 w-3.5 text-orange-500 shrink-0 truncate" />
                                <span className="truncate">{customer.email}</span>
                              </div>
                            </div>
                          )}

                          {message && (
                            <p className="text-xs text-slate-500 bg-orange-50/40 px-3 py-2 rounded-xl border border-orange-100/20 italic mb-4 font-medium">
                              "{message}"
                            </p>
                          )}

                          {/* Actions Strip */}
                          {isPending && (
                            <div className="flex space-x-3 justify-end pt-2 border-t border-slate-100/60">
                              <button
                                onClick={() => handleUpdateBookingStatus(_id, 'Rejected')}
                                disabled={actionLoading}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold py-1.5 px-3 rounded-lg text-xs transition cursor-pointer flex items-center space-x-1 border border-rose-100/50 disabled:opacity-50"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>Reject Visit</span>
                              </button>
                              
                              <button
                                onClick={() => handleUpdateBookingStatus(_id, 'Approved')}
                                disabled={actionLoading}
                                className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold py-1.5 px-4 rounded-lg text-xs shadow-sm hover:shadow-md transition cursor-pointer flex items-center space-x-1 disabled:opacity-50 animate-pulse"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Approve Visit</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center shadow-sm max-w-md mx-auto mt-6">
                    <Calendar className="h-10 w-10 text-orange-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-800 text-base mb-1">No Booking Requests</h3>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed font-medium">
                      Tenants haven't scheduled any viewing visits for your listed properties yet. As soon as they book, they will appear here.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 3. My Reports Panel */}
            {activeTab === 'reports' && <MyReportsPanel counterpartLabel="Customer" />}

            {/* 4. Profile Panel */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-800">Owner Profile Information</h2>
                    <p className="text-slate-500 text-xs mt-1 font-medium">Check credentials registered for your housing office.</p>
                  </div>
                  {!editingProfile && (
                    <button
                      onClick={() => setEditingProfile(true)}
                      className="bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-2 px-4 rounded-xl text-xs transition cursor-pointer border border-orange-100/50"
                    >
                      Edit Profile
                    </button>
                  )}
                </div>

                {editingProfile ? (
                  <ProfileForm
                    user={user}
                    onClose={() => setEditingProfile(false)}
                    onProfileUpdate={(updatedUser) => {
                      onProfileUpdate?.(updatedUser);
                    }}
                  />
                ) : (
                  <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="flex flex-col space-y-1">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Registered Name</span>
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
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Profile Role Type</span>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-orange-50 text-orange-600 border border-orange-100/50 w-fit">
                          {user.role}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Heart, Calendar, User, Phone, Mail, Clock, CheckCircle2, XCircle, ChevronRight, Eye, ShieldAlert, ArrowRight, Flag } from 'lucide-react';
import { getAuthHeaders } from '../utils/auth.js';
import ProfileForm from '../components/ProfileForm.jsx';
import MyReportsPanel from '../components/MyReportsPanel.jsx';

export default function CustomerDashboardPage({ user, favorites, onToggleFavorite, onViewDetails, navigateTo, routeParams, onProfileUpdate }) {
  const [activeTab, setActiveTab] = useState('bookings'); // bookings / favorites / reports / profile
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [error, setError] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);

  useEffect(() => {
    if (routeParams?.tab) {
      setActiveTab(routeParams.tab);
    }
  }, [routeParams?.tab]);

  useEffect(() => {
    fetchBookings();
  }, [user.userId]);

  const fetchBookings = async () => {
    try {
      setLoadingBookings(true);
      const response = await fetch(`/api/bookings/customer/${user.userId}`, {
        headers: {
          ...getAuthHeaders()
        }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch bookings.');
      }
      setBookings(data);
    } catch (err) {
      setError(err.message || 'Error fetching visit bookings.');
    } finally {
      setLoadingBookings(false);
    }
  };

  return (
    <div className="flex-grow bg-slate-50 py-8 px-4 sm:px-6 lg:px-8" id="customer-dashboard">
      <div className="max-w-6xl mx-auto">
        
        {/* Dashboard Title & Welcome banner */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100/80 shadow-sm mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-full bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center font-bold text-2xl">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Hello, {user.name}!</h1>
              <p className="text-slate-500 text-sm font-medium">Welcome to your RentNest Customer Dashboard.</p>
            </div>
          </div>
          <button
            onClick={() => navigateTo('property-list')}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-5 rounded-xl text-sm transition cursor-pointer shadow-md hover:shadow-lg w-fit"
          >
            Find Rental Nests
          </button>
        </div>

        {/* Dashboard Tabs & Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Side Menu Tab Triggers */}
          <div className="md:col-span-1 bg-white rounded-3xl border border-slate-100/80 shadow-sm p-4 h-fit space-y-1.5">
            <button
              onClick={() => setActiveTab('bookings')}
              className={`w-full text-left px-4 py-3 rounded-xl font-bold text-sm transition flex items-center justify-between cursor-pointer ${
                activeTab === 'bookings'
                  ? 'bg-orange-50/70 text-orange-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-orange-500'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Calendar className="h-4.5 w-4.5" />
                <span>My Visit Bookings</span>
              </div>
              <ChevronRight className={`h-4 w-4 ${activeTab === 'bookings' ? 'text-orange-500' : 'text-slate-300'}`} />
            </button>

            <button
              onClick={() => setActiveTab('favorites')}
              className={`w-full text-left px-4 py-3 rounded-xl font-bold text-sm transition flex items-center justify-between cursor-pointer ${
                activeTab === 'favorites'
                  ? 'bg-orange-50/70 text-orange-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-orange-500'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Heart className="h-4.5 w-4.5" />
                <span>Saved Favorites</span>
              </div>
              <ChevronRight className={`h-4 w-4 ${activeTab === 'favorites' ? 'text-orange-500' : 'text-slate-300'}`} />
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

          {/* Active Tab Panel */}
          <div className="md:col-span-3">
            
            {/* 1. Visit Bookings Panel */}
            {activeTab === 'bookings' && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-xl font-extrabold text-slate-800">Visit Booking History</h2>
                  <p className="text-slate-500 text-xs mt-1 font-medium">Track approvals and coordinates for your scheduled site visits.</p>
                </div>

                {loadingBookings ? (
                  <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                  </div>
                ) : bookings.length > 0 ? (
                  <div className="space-y-4">
                    {bookings.map((booking) => {
                      const { _id, visitDate, visitTime, message, status, property, owner } = booking;
                      const hasProperty = !!property;
                      const isPending = status === 'Pending';
                      const isApproved = status === 'Approved';
                      const isRejected = status === 'Rejected';

                      return (
                        <div 
                          key={_id}
                          className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between hover:shadow-md transition"
                        >
                          {/* Left Property details */}
                          <div className="flex gap-4 items-center">
                            {hasProperty && (
                              <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-slate-100 hidden sm:block">
                                  <img
                                    src={property.images?.[0] || "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80"}
                                    alt={property.title}
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                              </div>
                            )}
                            <div>
                              <h3 className="font-bold text-slate-800 text-sm">
                                {hasProperty ? property.title : "Deleted Property Listing"}
                              </h3>
                              <p className="text-xs text-slate-400 flex items-center mt-0.5 font-medium">
                                <Calendar className="h-3.5 w-3.5 text-orange-500 mr-1 shrink-0" />
                                <span>{visitDate} at {visitTime}</span>
                              </p>
                              {message && (
                                <p className="text-xs text-slate-500 mt-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100/50 italic max-w-md font-medium">
                                  "{message}"
                                </p>
                              )}
                              
                              {/* Contact information for approved visits */}
                              {isApproved && owner && (
                                <div className="mt-3 bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-100 text-xs text-emerald-800 space-y-1">
                                  <p className="font-bold flex items-center">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mr-1 shrink-0" /> Owner Contact details:
                                  </p>
                                  <p className="font-semibold">Name: {owner.name}</p>
                                  <p className="font-medium">Phone: <span className="font-mono">{property ? property.contactNumber : owner.phone}</span></p>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Right Status badge and actions */}
                          <div className="flex flex-col items-end gap-3 shrink-0 self-stretch sm:self-center justify-between sm:justify-start">
                            {/* Status badge */}
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold shadow-xs ${
                              isPending ? 'bg-amber-50 text-amber-800 border border-amber-200/50' :
                              isApproved ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/50' :
                              'bg-rose-50 text-rose-800 border border-rose-200/50'
                            }`}>
                              {isPending && <Clock className="h-3.5 w-3.5 mr-1 shrink-0" />}
                              {isApproved && <CheckCircle2 className="h-3.5 w-3.5 mr-1 shrink-0" />}
                              {isRejected && <XCircle className="h-3.5 w-3.5 mr-1 shrink-0" />}
                              <span>{status}</span>
                            </span>

                            {hasProperty && (
                              <button
                                onClick={() => onViewDetails(property._id)}
                                className="text-xs font-bold text-orange-600 hover:text-orange-700 hover:underline flex items-center space-x-1 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View Nest</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center shadow-sm max-w-md mx-auto mt-6">
                    <Calendar className="h-10 w-10 text-orange-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-800 text-base mb-1">No Visits Booked Yet</h3>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed font-medium">
                      You haven't scheduled any property visits yet. Go browse available rental nests and book your slot!
                    </p>
                    <button
                      onClick={() => navigateTo('property-list')}
                      className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-5 rounded-xl transition text-xs cursor-pointer shadow-md"
                    >
                      Browse Properties
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 2. Favorites Panel */}
            {activeTab === 'favorites' && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-xl font-extrabold text-slate-800">My Saved Favorites</h2>
                  <p className="text-slate-500 text-xs mt-1 font-medium">Quick access to all your wishlisted rental nests.</p>
                </div>

                {favorites.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {favorites.map((fav) => {
                      const { property } = fav;
                      if (!property) return null;
                      
                      return (
                        <div key={fav._id} className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm relative flex flex-col h-full hover:shadow-md transition">
                          <div className="relative h-40 rounded-2xl overflow-hidden mb-3 border border-slate-100">
                             <img
                                src={property.images?.[0] || "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80"}
                                alt={property.title}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            <span className="absolute top-2 left-2 bg-white/95 backdrop-blur-md text-orange-600 text-[10px] font-bold px-2.5 py-1 rounded-lg border border-orange-50/20">
                              {property.type}
                            </span>
                            <button
                              onClick={() => onToggleFavorite(property._id)}
                              className="absolute top-2 right-2 p-1.5 bg-white/90 rounded-full text-red-500 hover:bg-white transition cursor-pointer shadow-xs border border-slate-100"
                            >
                              <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                            </button>
                          </div>
                          
                          <div className="flex justify-between items-baseline mb-1">
                            <span className="text-base font-extrabold text-orange-600">₹{property.rent.toLocaleString('en-IN')}/mo</span>
                            <span className="text-[10px] text-slate-400 font-bold">{property.city}</span>
                          </div>
                          
                          <h3 className="font-bold text-slate-800 text-sm line-clamp-1 mb-4">{property.title}</h3>
                          
                          <button
                            onClick={() => onViewDetails(property._id)}
                            className="w-full bg-slate-50 hover:bg-orange-500 hover:text-white text-orange-600 font-bold py-2.5 px-3 rounded-xl text-xs transition mt-auto cursor-pointer border border-slate-200/60 hover:border-orange-500"
                          >
                            View Details
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center shadow-sm max-w-md mx-auto mt-6">
                    <Heart className="h-10 w-10 text-orange-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-800 text-base mb-1">No Saved Properties</h3>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed font-medium">
                      You haven't added any properties to your favorites yet. Tap the heart icons on property cards to save them.
                    </p>
                    <button
                      onClick={() => navigateTo('property-list')}
                      className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-5 rounded-xl transition text-xs cursor-pointer shadow-md"
                    >
                      Find Properties
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 3. My Reports Panel */}
            {activeTab === 'reports' && <MyReportsPanel counterpartLabel="Owner" />}

            {/* 4. Profile Panel */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-800">My Profile Details</h2>
                    <p className="text-slate-500 text-xs mt-1 font-medium">Manage your account information and contact parameters.</p>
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
                        <span className="font-mono text-slate-800 text-base">{user.phone || 'Not Specified'}</span>
                      </div>

                      <div className="flex flex-col space-y-1">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Assigned User Role</span>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-orange-50 text-orange-600 border border-orange-100/50 w-fit">
                          {user.role}
                        </span>
                      </div>
                    </div>

                    <hr className="border-slate-100 my-4" />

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

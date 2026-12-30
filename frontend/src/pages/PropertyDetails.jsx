import React, { useState, useEffect } from 'react';
import { MapPin, BedDouble, Bath, Heart, Calendar, User, ShieldAlert, ArrowLeft, Clock, MessageSquare, CheckCircle2, ChevronLeft, ChevronRight, Lock, Star } from 'lucide-react';
import { getAuthHeaders } from '../utils/auth.js';
import ImageViewer from '../components/ImageViewer.jsx';
import PropertyReviews from '../components/PropertyReviews.jsx';

export default function PropertyDetailsPage({ propertyId, user, favorites, onToggleFavorite, onBack, navigateTo, onMessageOwner }) {
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showViewer, setShowViewer] = useState(false);
  
  // Booking Form State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('');
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState('');

  useEffect(() => {
    fetchProperty();
  }, [propertyId]);

  useEffect(() => {
    setCurrentImageIndex(0);
  }, [propertyId]);

  const fetchProperty = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/properties/${propertyId}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch property details.');
      }
      setProperty(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const goToPrevious = (e) => {
    e.stopPropagation();
    setCurrentImageIndex(prev => prev === 0 ? (images?.length || 1) - 1 : prev - 1);
  };

  const goToNext = (e) => {
    e.stopPropagation();
    setCurrentImageIndex(prev => prev === (images?.length || 1) - 1 ? 0 : prev + 1);
  };

  const handleImageClick = () => {
    if (images && images.length > 0) {
      setShowViewer(true);
    }
  };

  const handleViewerClose = () => {
    setShowViewer(false);
  };

  const handleBookVisitSubmit = async (e) => {
    e.preventDefault();
    if (!visitDate || !visitTime) {
      setError('Please select both a date and time for your visit.');
      return;
    }

    setBookingLoading(true);
    setError('');

    try {
      const response = await fetch('/api/bookings/book', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({
          propertyId,
          visitDate,
          visitTime,
          message: bookingMessage
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Booking visit failed.');
      }

      setBookingSuccess('Visit scheduled successfully! Tracking is available on your dashboard.');
      setVisitDate('');
      setVisitTime('');
      setBookingMessage('');
      
      // Close modal after 3 seconds
      setTimeout(() => {
        setShowBookingModal(false);
        setBookingSuccess('');
      }, 3000);
    } catch (err) {
      setError(err.message || 'Could not schedule visit. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-grow flex items-center justify-center p-12 bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (error && !property) {
    return (
      <div className="flex-grow max-w-lg mx-auto py-16 px-4 text-center">
        <ShieldAlert className="h-12 w-12 text-rose-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-800">Error Loading Property</h2>
        <p className="text-slate-500 mt-2">{error}</p>
        <button
          onClick={onBack}
          className="mt-6 bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-5 rounded-xl cursor-pointer transition shadow-md hover:shadow-lg"
        >
          Go Back
        </button>
      </div>
    );
  }

  const {
    _id, title, description, type, rent, deposit, city, address,
    bedrooms, bathrooms, furnished, images, status, owner, ownerId, ratingSummary
  } = property;

  const validImages = images && images.length > 0 ? images : [];
  const isFavorite = favorites.some(fav => fav.propertyId === _id);
  const isCustomer = user && user.role === 'Customer';
  const isOwner = user && user.role === 'Owner';
  const isAdmin = user && user.role === 'Admin';
  const isAvailable = status === 'Available';
  const isRejected = status === 'Rejected';
  // Owner/Admin cannot start a Customer → Owner conversation from a listing.
  const showMessageOwner = !isOwner && !isAdmin && ownerId !== user?.userId;

  return (
    <div className="flex-grow bg-slate-50 py-8 px-4 sm:px-6 lg:px-8" id="property-details-page">
      <div className="max-w-5xl mx-auto">
        
        {/* Back Button */}
        <button
          onClick={onBack}
          className="mb-6 flex items-center space-x-1.5 text-slate-600 hover:text-orange-600 font-bold transition cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Listings</span>
        </button>

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Main info (left 2 cols) */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Image Carousel */}
            <div className="relative rounded-3xl overflow-hidden shadow-sm h-96 w-full border border-slate-100 group">
              <img
                src={validImages[currentImageIndex] || "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80"}
                alt={`${title} ${currentImageIndex + 1}`}
                className="w-full h-full object-cover cursor-pointer"
                referrerPolicy="no-referrer"
                onClick={handleImageClick}
                id="property-details-main-image"
              />
              
              {/* Type Badge */}
              <span className="absolute top-4 left-4 bg-white/95 backdrop-blur-md text-orange-600 font-extrabold text-xs px-3.5 py-1.5 rounded-xl shadow border border-orange-100/30">
                {type}
              </span>
              <span className={`absolute top-4 right-4 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-xl shadow ${
                isAvailable ? 'bg-emerald-500' : isRejected ? 'bg-amber-500' : 'bg-rose-500'
              }`}>
                {status}
              </span>

              {/* Previous Button */}
              {validImages.length > 1 && (
                <button
                  onClick={goToPrevious}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-2 rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer backdrop-blur-sm"
                  id="property-details-prev"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              {/* Next Button */}
              {validImages.length > 1 && (
                <button
                  onClick={goToNext}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-2 rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer backdrop-blur-sm"
                  id="property-details-next"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}

              {/* Image Counter */}
              {validImages.length > 1 && (
                <span className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-sm">
                  {currentImageIndex + 1} / {validImages.length}
                </span>
              )}
            </div>

            {/* Thumbnails */}
            {validImages.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {validImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`relative rounded-2xl overflow-hidden h-20 border-2 transition cursor-pointer ${
                      currentImageIndex === idx ? 'border-orange-500 opacity-100' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                    id={`property-details-thumb-${idx}`}
                  >
                    <img
                      src={img}
                      alt={`${title} ${idx + 1}`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Title & Location Box */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-3">
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
                {title}
              </h1>
              
              <div className="flex items-center text-sm text-slate-500">
                <MapPin className="h-4.5 w-4.5 text-orange-500 mr-1 shrink-0" />
                <span>{address}, {city}</span>
              </div>

              {/* Rating snapshot next to the title; the full list lives below */}
              {ratingSummary?.totalReviews > 0 && (
                <div className="flex items-center gap-2 text-sm" id="property-details-rating">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="font-extrabold text-slate-800">{ratingSummary.averageRating.toFixed(1)}</span>
                  <span className="text-slate-400">|</span>
                  <span className="text-xs text-slate-500 font-medium">
                    {ratingSummary.totalReviews} review{ratingSummary.totalReviews === 1 ? '' : 's'}
                  </span>
                </div>
              )}
            </div>

            {/* Rent & Deposit Box */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm text-center">
                <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Rent Per Month</p>
                <p className="text-2xl md:text-3xl font-extrabold text-orange-600 mt-1">₹{rent.toLocaleString('en-IN')}</p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm text-center">
                <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Security Deposit</p>
                <p className="text-2xl md:text-3xl font-extrabold text-slate-800 mt-1">₹{deposit.toLocaleString('en-IN')}</p>
              </div>
            </div>

            {/* Room Specifications */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
              <h2 className="font-bold text-slate-800 text-base mb-4">Property Specifications</h2>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <BedDouble className="h-5 w-5 text-orange-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-400 block">Bedrooms</span>
                  <span className="font-extrabold text-slate-800 text-sm">{bedrooms} BHK</span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <Bath className="h-5 w-5 text-orange-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-400 block">Bathrooms</span>
                  <span className="font-extrabold text-slate-800 text-sm">{bathrooms} Bath</span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <span className="text-orange-600 text-sm font-bold block mb-1">🛋️ Status</span>
                  <span className="text-xs text-slate-400 block">Furnishing</span>
                  <span className="font-extrabold text-slate-800 text-sm">{furnished}</span>
                </div>
              </div>
            </div>

            {/* Description Box */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-3">
              <h2 className="font-bold text-slate-800 text-base">About the Property</h2>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line font-medium">
                {description}
              </p>
            </div>

            {/* Reviews: write, edit, delete and report without a booking requirement */}
            <PropertyReviews
              propertyId={_id}
              user={user}
              ownerId={ownerId}
              onRequireLogin={() => navigateTo('login')}
            />
          </div>

          {/* Action column (right 1 col) */}
          <div className="space-y-6">
            
            {/* Contact & Booking Widget */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-6">
              <div>
                <h3 className="font-bold text-slate-800 text-base mb-3">Owner</h3>
                {owner ? (
                  <div className="space-y-3 text-sm text-slate-600">
                    <div className="flex items-center space-x-2">
                      <User className="h-4.5 w-4.5 text-orange-500 shrink-0" />
                      <span className="font-bold text-slate-800">{owner.name}</span>
                    </div>
                    <div className="flex items-start space-x-2 text-xs text-slate-500 leading-relaxed">
                      <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>
                        Contact details are private by default. Message the owner to discuss the property — share your
                        number or email inside the chat if you want to be reached.
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">Owner details unavailable.</p>
                )}
              </div>

              <hr className="border-slate-100" />

              {/* Booking Actions */}
              {isAvailable ? (
                <>
                  {isCustomer ? (
                    <button
                      onClick={() => setShowBookingModal(true)}
                      className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-3 px-4 rounded-xl shadow-md hover:shadow-lg transition cursor-pointer flex items-center justify-center space-x-2"
                      id="book-visit-btn"
                    >
                      <Calendar className="h-5 w-5" />
                      <span>Book Site Visit</span>
                    </button>
                  ) : isOwner || isAdmin ? (
                    <div className="bg-orange-50/80 border border-orange-100 text-orange-800 p-3 rounded-xl text-xs space-y-1">
                      <p className="font-bold">🔒 Role Constraint</p>
                      <p>You are logged in as {user.role}. Booking visits is enabled only for Customers.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-500 text-center">Sign in as a Customer to book a site visit.</p>
                      <button
                        onClick={() => navigateTo('login')}
                        className="w-full bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-2.5 px-4 rounded-xl transition cursor-pointer text-sm text-center block border border-orange-100"
                      >
                        Sign In to Book Visit
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-rose-50 border border-rose-100 text-rose-700 p-4 rounded-xl text-center text-sm font-bold">
                  🚫 Property Already Rented
                </div>
              )}

              {/* Message Owner (Customers and guests) */}
              {showMessageOwner && (
                <button
                  onClick={() => onMessageOwner(_id)}
                  className="w-full bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-2.5 px-4 rounded-xl transition cursor-pointer text-sm flex items-center justify-center space-x-2 border border-orange-100"
                  id="message-owner-btn"
                >
                  <MessageSquare className="h-4.5 w-4.5" />
                  <span>Message Owner</span>
                </button>
              )}

              {/* Wishlist Toggle (For logged in Customers) */}
              {isCustomer && (
                <button
                  onClick={() => onToggleFavorite(_id)}
                  className={`w-full font-bold py-2.5 px-4 rounded-xl border transition cursor-pointer flex items-center justify-center space-x-2 text-sm ${
                    isFavorite
                      ? 'bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100'
                      : 'bg-slate-50 text-slate-700 border-slate-200/80 hover:bg-slate-100'
                  }`}
                >
                  <Heart className={`h-4.5 w-4.5 ${isFavorite ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
                  <span>{isFavorite ? 'Remove from Favorites' : 'Save to Favorites'}</span>
                </button>
              )}
            </div>

            {/* Quick Map Placeholder */}
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm text-center space-y-2">
              <span className="text-orange-500 font-bold block text-sm">📍 Neighborhood View</span>
              <p className="text-xs text-slate-400 leading-relaxed">
                Situated in prime localities of {city}, close to transit lines, dining options, and local conveniences.
              </p>
            </div>
          </div>
        </div>

        {/* Visit Booking Modal */}
        {showBookingModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-center justify-center z-50 p-4" id="booking-modal-overlay">
            <div className="bg-white rounded-3xl shadow-xl max-w-md w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-5 flex justify-between items-center">
                <h3 className="font-bold text-lg flex items-center space-x-1.5">
                  <Calendar className="h-5 w-5" />
                  <span>Schedule Site Visit</span>
                </h3>
                <button
                  onClick={() => setShowBookingModal(false)}
                  className="text-white hover:text-orange-100 font-extrabold text-lg focus:outline-none cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {bookingSuccess ? (
                <div className="p-8 text-center space-y-3">
                  <CheckCircle2 className="h-16 w-16 text-emerald-500 mx-auto" />
                  <h4 className="text-lg font-bold text-slate-800">Visit Scheduled!</h4>
                  <p className="text-sm text-slate-500 leading-relaxed">{bookingSuccess}</p>
                </div>
              ) : (
                <form onSubmit={handleBookVisitSubmit} className="p-6 space-y-4">
                  {error && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-start space-x-1">
                      <ShieldAlert className="h-4 w-4 text-rose-500 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Visit Date */}
                  <div className="flex flex-col space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                      <Calendar className="h-3.5 w-3.5 text-orange-500 mr-1" /> Visit Date
                    </label>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]} // prevent past dates
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer"
                      id="visit-date-input"
                    />
                  </div>

                  {/* Visit Time */}
                  <div className="flex flex-col space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                      <Clock className="h-3.5 w-3.5 text-orange-500 mr-1" /> Visit Preferred Time
                    </label>
                    <select
                      required
                      value={visitTime}
                      onChange={(e) => setVisitTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer"
                      id="visit-time-select"
                    >
                      <option value="">Select Time Slot</option>
                      <option value="10:00">10:00 AM - 11:00 AM</option>
                      <option value="11:30">11:30 AM - 12:30 PM</option>
                      <option value="14:00">02:00 PM - 03:00 PM</option>
                      <option value="15:30">03:30 PM - 04:30 PM</option>
                      <option value="17:00">05:00 PM - 06:00 PM</option>
                    </select>
                  </div>

                  {/* Message */}
                  <div className="flex flex-col space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                      <MessageSquare className="h-3.5 w-3.5 text-orange-500 mr-1" /> Message for Owner (Optional)
                    </label>
                    <textarea
                      placeholder="e.g. I want to see the parking availability too."
                      rows={3}
                      value={bookingMessage}
                      onChange={(e) => setBookingMessage(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition resize-none"
                    />
                  </div>

                  {/* Submit buttons */}
                  <div className="flex space-x-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowBookingModal(false)}
                      className="w-1/2 border border-slate-200 text-slate-600 font-bold py-2.5 rounded-xl hover:bg-slate-50 transition cursor-pointer text-sm text-center"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={bookingLoading}
                      className="w-1/2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-2.5 rounded-xl transition cursor-pointer text-sm text-center shadow-xs"
                      id="booking-submit-btn"
                    >
                      {bookingLoading ? 'Submitting...' : 'Submit Request'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
        
        {/* Image Viewer */}
        {showViewer && (
          <ImageViewer
            images={validImages}
            initialIndex={currentImageIndex}
            onClose={handleViewerClose}
          />
        )}

      </div>
    </div>
  );
}
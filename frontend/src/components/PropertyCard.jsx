import React, { useState } from 'react';
import { MapPin, BedDouble, Bath, Heart, ChevronLeft, ChevronRight, MessageSquare, Star } from 'lucide-react';
import ImageViewer from './ImageViewer.jsx';

export default function PropertyCard({ property, user, isFavorite, onToggleFavorite, onViewDetails, onMessageOwner }) {
  const {
    _id,
    ownerId,
    title,
    type,
    rent,
    deposit,
    city,
    address,
    bedrooms,
    bathrooms,
    furnished,
    images,
    status,
    ratingSummary
  } = property;

  const isRented = status === 'Rented';
  const isRejected = status === 'Rejected';
  const validImages = images && images.length > 0 ? images : [];
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showViewer, setShowViewer] = useState(false);

  // Guests and Customers can start a conversation about this listing.
  const canMessage = typeof onMessageOwner === 'function' && (!user || user.role === 'Customer') && ownerId !== user?.userId;

  const goToPrevious = (e) => {
    e.stopPropagation();
    setCurrentImageIndex(prev => prev === 0 ? validImages.length - 1 : prev - 1);
  };

  const goToNext = (e) => {
    e.stopPropagation();
    setCurrentImageIndex(prev => prev === validImages.length - 1 ? 0 : prev + 1);
  };

  const handleImageClick = () => {
    if (validImages.length > 0) {
      setShowViewer(true);
    }
  };

  const handleViewerClose = () => {
    setShowViewer(false);
    setCurrentImageIndex(0);
  };

  return (
    <div 
      className="bg-white rounded-2xl shadow-sm hover:shadow-md border border-slate-100 hover:border-slate-200/80 transition-all duration-300 flex flex-col h-full relative overflow-hidden"
      id={`property-card-${_id}`}
    >
      {/* Property Image & Badge */}
      <div className="relative h-48 w-full overflow-hidden shrink-0 group">
        <img 
          src={validImages[currentImageIndex] || "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80"} 
          alt={title} 
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
          onClick={handleImageClick}
        />
        
        {/* Type Badge */}
        <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-md text-orange-600 border border-orange-100/50 font-extrabold text-[11px] px-2.5 py-1 rounded-xl shadow-xs">
          {type}
        </span>

        {/* Status Badge */}
        <span className={`absolute top-3 right-3 text-white font-extrabold text-[11px] px-2.5 py-1 rounded-xl shadow-xs ${
          isRented ? 'bg-rose-500' : isRejected ? 'bg-amber-500' : 'bg-emerald-500'
        }`}>
          {status}
        </span>

        {/* Previous Button */}
        {validImages.length > 1 && (
          <button
            onClick={goToPrevious}
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-1.5 rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer backdrop-blur-sm"
            id="property-card-prev"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        {/* Next Button */}
        {validImages.length > 1 && (
          <button
            onClick={goToNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-1.5 rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer backdrop-blur-sm"
            id="property-card-next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {/* Image Counter */}
        {validImages.length > 1 && (
          <span className="absolute bottom-2 left-2 bg-black/50 text-white text-[10px] font-bold px-2 py-1 rounded-md backdrop-blur-sm">
            {currentImageIndex + 1} / {validImages.length}
          </span>
        )}

        {/* Favorite Icon for Customers */}
        {user && user.role === 'Customer' && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(_id);
            }}
            className="absolute bottom-3 right-3 p-2 bg-white/95 backdrop-blur-md rounded-full text-rose-500 shadow-sm hover:bg-rose-50 hover:scale-110 transition cursor-pointer"
            title={isFavorite ? "Remove from Favorites" : "Add to Favorites"}
            id="property-card-favorite"
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
          </button>
        )}
      </div>

      {/* Card Content */}
      <div className="p-5 flex flex-col flex-grow">
        {/* Rent & Deposit */}
        <div className="flex justify-between items-baseline mb-2">
          <div className="text-xl font-extrabold text-orange-600">
            ₹{rent.toLocaleString('en-IN')}<span className="text-xs font-medium text-slate-500"> / mo</span>
          </div>
          <div className="text-xs text-slate-400 font-medium">
            Deposit: ₹{deposit.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Title */}
        <h3 className="font-bold text-slate-800 text-base line-clamp-1 mb-1 hover:text-orange-600 transition">
          {title}
        </h3>

        {/* Address */}
        <div className="flex items-center text-xs text-slate-500 mb-4">
          <MapPin className="h-3.5 w-3.5 text-orange-500 mr-1 shrink-0" />
          <span className="line-clamp-1">{address}, {city}</span>
        </div>

        {/* Rating summary (average + review count) */}
        {ratingSummary?.totalReviews > 0 && (
          <div className="flex items-center gap-1.5 text-xs mb-4" id={`property-card-rating-${_id}`}>
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
            <span className="font-bold text-slate-700">{ratingSummary.averageRating.toFixed(1)}</span>
            <span className="text-slate-400 font-medium">
              ({ratingSummary.totalReviews} review{ratingSummary.totalReviews === 1 ? '' : 's'})
            </span>
          </div>
        )}

        {/* Specs Grid */}
        <div className="grid grid-cols-3 gap-2 py-3 border-t border-b border-slate-100 text-xs text-slate-600 mb-5 mt-auto">
          <div className="flex items-center space-x-1 justify-center">
            <BedDouble className="h-4 w-4 text-orange-500" />
            <span className="font-medium">{bedrooms} Bed</span>
          </div>
          <div className="flex items-center space-x-1 justify-center">
            <Bath className="h-4 w-4 text-orange-500" />
            <span className="font-medium">{bathrooms} Bath</span>
          </div>
          <div className="text-center font-bold bg-slate-50 border border-slate-100 rounded-lg py-0.5 px-1 truncate text-slate-500 text-[11px]">
            {furnished}
          </div>
        </div>

        {/* Action Button */}
        <div className="space-y-2">
          <button
            onClick={() => onViewDetails(_id)}
            className="w-full bg-slate-50 hover:bg-orange-500 hover:text-white text-slate-700 hover:border-transparent font-bold py-2.5 px-4 rounded-xl transition duration-300 text-sm cursor-pointer border border-slate-200/80 shadow-xs"
            id="property-card-view-details"
          >
            View Nest Details
          </button>

          {canMessage && (
            <button
              onClick={() => onMessageOwner(_id)}
              className="w-full bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-2.5 px-4 rounded-xl transition duration-300 text-sm cursor-pointer border border-orange-100 flex items-center justify-center space-x-1.5"
              id="property-card-message-owner"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Message Owner</span>
            </button>
          )}
        </div>
      </div>

      {/* Image Viewer */}
      {showViewer && (
        <ImageViewer
          images={validImages}
          initialIndex={currentImageIndex}
          onClose={handleViewerClose}
        />
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Search, MapPin, SlidersHorizontal, RefreshCw, AlertCircle } from 'lucide-react';
import PropertyCard from '../components/PropertyCard.jsx';

export default function PropertyListPage({ properties, user, favorites, onToggleFavorite, onViewDetails, onMessageOwner, initialFilters }) {
  const [city, setCity] = useState(initialFilters?.city || '');
  const [type, setType] = useState(initialFilters?.type || 'All');
  const [bedrooms, setBedrooms] = useState(initialFilters?.bedrooms || 'All');
  const [rentMax, setRentMax] = useState('All');
  const [filteredProperties, setFilteredProperties] = useState([]);

  // Trigger search on filter changes
  useEffect(() => {
    let result = [...properties];

    if (city.trim()) {
      const searchCity = city.trim().toLowerCase();
      result = result.filter(p => p.city.toLowerCase().includes(searchCity));
    }

    if (type && type !== 'All') {
      result = result.filter(p => p.type.toLowerCase() === type.toLowerCase());
    }

    if (bedrooms && bedrooms !== 'All') {
      const rooms = Number(bedrooms);
      if (!isNaN(rooms)) {
        if (rooms === 4) {
          result = result.filter(p => p.bedrooms >= 4);
        } else {
          result = result.filter(p => p.bedrooms === rooms);
        }
      }
    }

    if (rentMax && rentMax !== 'All') {
      const maxRent = Number(rentMax);
      if (!isNaN(maxRent)) {
        result = result.filter(p => p.rent <= maxRent);
      }
    }

    setFilteredProperties(result);
  }, [city, type, bedrooms, rentMax, properties]);

  const handleResetFilters = () => {
    setCity('');
    setType('All');
    setBedrooms('All');
    setRentMax('All');
  };

  return (
    <div className="flex-grow bg-slate-50 py-8 px-4 sm:px-6 lg:px-8" id="property-list-page">
      <div className="max-w-7xl mx-auto">
        
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Browse Rental Nests</h1>
          <p className="text-slate-500 mt-1">Discover verified apartments, flats, hostels, and paying guests near you.</p>
        </div>
 
        {/* Filters and Grid Container */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Side Filter Panel */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm h-fit space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <h2 className="font-bold text-slate-800 flex items-center space-x-2">
                <SlidersHorizontal className="h-4 w-4 text-orange-500" />
                <span>Filters</span>
              </h2>
              <button
                onClick={handleResetFilters}
                className="text-xs font-bold text-orange-600 hover:text-orange-700 hover:underline flex items-center space-x-1 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Reset All</span>
              </button>
            </div>
 
            {/* City Filter */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center tracking-wider">
                <MapPin className="h-3.5 w-3.5 text-orange-500 mr-1 shrink-0" /> Search City
              </label>
              <input
                type="text"
                placeholder="e.g. Bangalore, Pune"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition"
              />
            </div>
 
            {/* Type Filter */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Property Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer"
              >
                <option value="All">All Types</option>
                <option value="House">House</option>
                <option value="Flat">Flat</option>
                <option value="Apartment">Apartment</option>
                <option value="PG">Paying Guest (PG)</option>
                <option value="Hostel">Hostel</option>
              </select>
            </div>
 
            {/* Budget Filter */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Maximum Rent</label>
              <select
                value={rentMax}
                onChange={(e) => setRentMax(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer"
              >
                <option value="All">Any Budget</option>
                <option value="10000">Up to ₹10,000</option>
                <option value="20000">Up to ₹20,000</option>
                <option value="35000">Up to ₹35,000</option>
                <option value="50000">Up to ₹50,000</option>
                <option value="75000">Up to ₹75,000</option>
              </select>
            </div>
 
            {/* Bedrooms Filter */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Bedrooms (BHK)</label>
              <select
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer"
              >
                <option value="All">Any Bedrooms</option>
                <option value="1">1 BHK / Room</option>
                <option value="2">2 BHK</option>
                <option value="3">3 BHK</option>
                <option value="4">4+ BHK</option>
              </select>
            </div>
          </div>
 
          {/* Listings Grid */}
          <div className="lg:col-span-3">
            <div className="flex justify-between items-center mb-6">
              <p className="text-sm text-slate-500">
                Found <span className="font-bold text-slate-800">{filteredProperties.length}</span> properties
              </p>
            </div>
 
            {filteredProperties.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" id="listings-grid">
                {filteredProperties.map((property) => (
                  <PropertyCard
                    key={property._id}
                    property={property}
                    user={user}
                    isFavorite={favorites.some(fav => fav.propertyId === property._id)}
                    onToggleFavorite={onToggleFavorite}
                    onViewDetails={onViewDetails}
                    onMessageOwner={onMessageOwner}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-12 border border-slate-100 text-center shadow-sm max-w-lg mx-auto mt-8">
                <AlertCircle className="h-12 w-12 text-orange-400 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-slate-800 mb-1">No Nests Match Your Filter</h3>
                <p className="text-sm text-slate-500 mb-6">
                  Try adjusting your search criteria, altering the city keyword, or loosening your budget limits.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-5 rounded-xl transition shadow-md cursor-pointer text-sm"
                >
                  Reset All Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

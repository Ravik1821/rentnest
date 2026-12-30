import React, { useState } from 'react';
import { Search, MapPin, Home, Building2, Bed, ArrowRight, ShieldCheck, Zap, UserCheck } from 'lucide-react';
import PropertyCard from '../components/PropertyCard.jsx';

export default function HomePage({ properties, user, favorites, onToggleFavorite, onViewDetails, onSearchNavigate, onMessageOwner, navigateTo }) {
  const [cityInput, setCityInput] = useState('');
  const [typeInput, setTypeInput] = useState('All');
  const [bedroomsInput, setBedroomsInput] = useState('All');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onSearchNavigate({
      city: cityInput,
      type: typeInput,
      bedrooms: bedroomsInput
    });
  };

  // Only show first 3 available properties as featured
  const featuredProperties = properties
    .filter(p => p.status === 'Available')
    .slice(0, 3);

  const categories = [
    { name: 'House', icon: Home, count: properties.filter(p => p.type === 'House').length, bg: 'bg-orange-50 text-orange-600 border border-orange-100' },
    { name: 'Flat', icon: Building2, count: properties.filter(p => p.type === 'Flat').length, bg: 'bg-blue-50 text-blue-600 border border-blue-100' },
    { name: 'Apartment', icon: Building2, count: properties.filter(p => p.type === 'Apartment').length, bg: 'bg-emerald-50 text-emerald-600 border border-emerald-100' },
    { name: 'PG', icon: Bed, count: properties.filter(p => p.type === 'PG').length, bg: 'bg-violet-50 text-violet-600 border border-violet-100' },
    { name: 'Hostel', icon: Home, count: properties.filter(p => p.type === 'Hostel').length, bg: 'bg-rose-50 text-rose-600 border border-rose-100' },
  ];

  return (
    <div className="flex-grow bg-slate-50" id="homepage-container">
      {/* Hero Section with Search Bar */}
      <section className="relative bg-slate-900 text-white overflow-hidden py-20 md:py-28 px-4 border-b border-slate-800">
        {/* Background Decorative Circles */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500 rounded-full filter blur-[120px] opacity-15 -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-slate-800 rounded-full filter blur-[120px] opacity-35 -ml-20 -mb-20"></div>

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 leading-tight">
            Find Your Perfect <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-400">Nest</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
            A simple, fast, and transparent way to rent houses, flats, apartments, hostels, and PG rooms. Verified owners, instant visit bookings.
          </p>

          {/* Search Box Card */}
          <div className="bg-white rounded-3xl shadow-xl p-6 md:p-8 text-slate-800 text-left max-w-4xl mx-auto border border-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              {/* City Input */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center">
                  <MapPin className="h-3.5 w-3.5 text-orange-500 mr-1 shrink-0" /> City
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bangalore, Pune"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition"
                  id="search-city-input"
                />
              </div>

              {/* Property Type Selector */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Property Type</label>
                <select
                  value={typeInput}
                  onChange={(e) => setTypeInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer"
                  id="search-type-select"
                >
                  <option value="All">All Types</option>
                  <option value="House">House</option>
                  <option value="Flat">Flat</option>
                  <option value="Apartment">Apartment</option>
                  <option value="PG">Paying Guest (PG)</option>
                  <option value="Hostel">Hostel</option>
                </select>
              </div>

              {/* Bedrooms Selector */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Bedrooms</label>
                <select
                  value={bedroomsInput}
                  onChange={(e) => setBedroomsInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer"
                  id="search-bedrooms-select"
                >
                  <option value="All">Any Bedrooms</option>
                  <option value="1">1 BHK / Room</option>
                  <option value="2">2 BHK</option>
                  <option value="3">3 BHK</option>
                  <option value="4">4+ BHK</option>
                </select>
              </div>

              {/* Submit Button */}
              <div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-3 px-4 rounded-xl shadow-md hover:shadow-lg transition cursor-pointer flex items-center justify-center space-x-2"
                  id="search-submit-btn"
                >
                  <Search className="h-4.5 w-4.5" />
                  <span>Search Nest</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Categories Grid Section */}
      <section className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Browse Nest Categories
          </h2>
          <p className="text-slate-500 mt-2">Explore specific properties depending on your need and budget.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => {
            const IconComponent = cat.icon;
            return (
              <button
                key={cat.name}
                onClick={() => onSearchNavigate({ type: cat.name })}
                className="bg-white rounded-2xl p-5 border border-slate-100 hover:border-orange-200 shadow-sm hover:shadow-md transition text-center cursor-pointer group"
              >
                <div className={`w-12 h-12 rounded-2xl ${cat.bg} flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform shadow-xs`}>
                  <IconComponent className="h-5.5 w-5.5" />
                </div>
                <h3 className="font-bold text-slate-800 text-sm group-hover:text-orange-500 transition">{cat.name}s</h3>
                <p className="text-xs text-slate-400 mt-1">{cat.count} Listings</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Properties Section */}
      <section className="bg-white border-t border-b border-slate-100 py-16 px-4">
        <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                Featured Nest Listings
              </h2>
              <p className="text-slate-500 mt-1">Our top picks of available house rentals across different cities.</p>
            </div>
            <button
              onClick={() => navigateTo('property-list')}
              className="text-orange-600 hover:text-orange-700 font-bold flex items-center space-x-1.5 transition text-sm cursor-pointer"
            >
              <span>See All Properties</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProperties.map((property) => (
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
        </div>
      </section>

      {/* Why RentNest Info Section */}
      <section className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Why Choose RentNest?
          </h2>
          <p className="text-slate-500 mt-2">The ultimate platform designed to link local tenants with homeowners.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Card 1 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100/80">
            <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-4 border border-orange-100/50">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Simple & Trustworthy</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              No complex brokers or hidden service fees. Directly talk to verified property owners and visit properties yourself.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100/80">
            <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-4 border border-orange-100/50">
              <Zap className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Instant Visit Scheduling</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Found a listing you love? Select a date and preferred time slot, write a simple note, and submit. Get instant confirmation from the owner.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100/80">
            <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-4 border border-orange-100/50">
              <UserCheck className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Tailored Dashboards</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Dedicated, streamlined visual dashboard tabs for customers, homeowners, and site administrators to track active agreements.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

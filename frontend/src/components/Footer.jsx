import React from 'react';
import { Home, Mail, Phone, MapPin, Shield } from 'lucide-react';

export default function Footer({ navigateTo }) {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800/80" id="rentnest-footer">
      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="space-y-4 col-span-1 md:col-span-1">
            <div className="flex items-center space-x-2.5 text-white font-bold text-xl">
              <div className="bg-gradient-to-tr from-orange-500 to-orange-400 p-2 rounded-xl text-white shadow-sm">
                <Home className="h-5 w-5" />
              </div>
              <span className="tracking-tight text-white font-extrabold">Rent<span className="text-orange-500">Nest</span></span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Your perfect nest is just a click away. RentNest makes finding and managing rental properties simpler, faster, and stress-free.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button onClick={() => navigateTo('home')} className="hover:text-orange-400 transition cursor-pointer text-slate-300 font-medium">
                  Home
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('property-list')} className="hover:text-orange-400 transition cursor-pointer text-slate-300 font-medium">
                  Browse Properties
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('login')} className="hover:text-orange-400 transition cursor-pointer text-slate-300 font-medium">
                  Sign In
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('register')} className="hover:text-orange-400 transition cursor-pointer text-slate-300 font-medium">
                  Create Account
                </button>
              </li>
            </ul>
          </div>

          {/* Property Types */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Property Types</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button onClick={() => navigateTo('property-list', { type: 'House' })} className="hover:text-orange-400 transition cursor-pointer text-slate-300 font-medium">
                  Houses
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('property-list', { type: 'Flat' })} className="hover:text-orange-400 transition cursor-pointer text-slate-300 font-medium">
                  Flats & Apartments
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('property-list', { type: 'PG' })} className="hover:text-orange-400 transition cursor-pointer text-slate-300 font-medium">
                  Paying Guest (PG)
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('property-list', { type: 'Hostel' })} className="hover:text-orange-400 transition cursor-pointer text-slate-300 font-medium">
                  Hostels
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Contact Support</h3>
            <ul className="space-y-3.5 text-sm">
              <li className="flex items-start space-x-2">
                <MapPin className="h-4.5 w-4.5 text-orange-500 mt-0.5 shrink-0" />
                <span className="text-slate-400 leading-relaxed">101 RentNest Tower, Tech Park, Bangalore, India</span>
              </li>
              <li className="flex items-center space-x-2">
                <Phone className="h-4.5 w-4.5 text-orange-500 shrink-0" />
                <span className="text-slate-400 font-mono">+91 98765 43210</span>
              </li>
              <li className="flex items-center space-x-2">
                <Mail className="h-4.5 w-4.5 text-orange-500 shrink-0" />
                <span className="text-slate-400">support@rentnest.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-xs text-slate-500">
            &copy; {new Date().getFullYear()} RentNest Rental Website. MCA Minor College Project.
          </p>
        </div>
      </div>
    </footer>
  );
}

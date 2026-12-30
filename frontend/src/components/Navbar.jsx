import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Home, User, LogOut, Heart, Calendar, PlusCircle, Shield, List, MessageSquare, Flag, Menu, ChevronDown } from 'lucide-react';

// Default tab of each dashboard, used only to highlight the right menu item when
// the dashboard is opened without an explicit tab.
const DEFAULT_TAB_BY_ROLE = { Customer: 'bookings', Owner: 'properties' };

export default function Navbar({ user, onLogout, navigateTo, pendingRequestCount = 0, unreadMessages = 0, currentPage, routeParams }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // The dropdown closes on an outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return undefined;

    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        closeMenu();
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeMenu();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen, closeMenu]);

  // Every menu entry keeps the navigation/action it had before; the dropdown is
  // simply closed afterwards so it never lingers over the new page.
  const go = (action) => () => {
    closeMenu();
    action();
  };

  const activeTab = routeParams?.tab || DEFAULT_TAB_BY_ROLE[user?.role];
  const isDashboardTab = (tab) => currentPage === 'dashboard' && (tab ? activeTab === tab : !activeTab);

  // Menu entries are built from the same role logic that used to decide which
  // links were rendered in the navbar.
  const menuSections = [];
  if (user?.role === 'Customer') {
    menuSections.push([
      { key: 'favorites', label: 'Favorites', icon: Heart, iconClass: 'text-orange-500 fill-orange-500/10', action: () => navigateTo('dashboard', { tab: 'favorites' }), active: isDashboardTab('favorites') },
      { key: 'bookings', label: 'My Bookings', icon: Calendar, action: () => navigateTo('dashboard', { tab: 'bookings' }), active: isDashboardTab('bookings') },
      { key: 'reports', label: 'My Reports', icon: Flag, id: 'nav-my-reports', action: () => navigateTo('dashboard', { tab: 'reports' }), active: isDashboardTab('reports') },
      { key: 'inbox', label: 'Inbox', icon: MessageSquare, id: 'nav-inbox', badge: unreadMessages, action: () => navigateTo('inbox'), active: currentPage === 'inbox' },
      { key: 'profile', label: 'Profile', icon: User, id: 'nav-profile', action: () => navigateTo('dashboard', { tab: 'profile' }), active: isDashboardTab('profile') }
    ]);
  } else if (user?.role === 'Owner') {
    menuSections.push([
      { key: 'add', label: 'Add Property', icon: PlusCircle, iconClass: 'text-orange-500', action: () => navigateTo('add-property'), active: currentPage === 'add-property' },
      { key: 'properties', label: 'My Properties', icon: Home, iconClass: 'text-orange-500', action: () => navigateTo('dashboard', { tab: 'properties' }), active: isDashboardTab('properties') },
      { key: 'requests', label: 'Visit Requests', icon: Calendar, countText: pendingRequestCount > 0 ? `(${pendingRequestCount})` : '', action: () => navigateTo('dashboard', { tab: 'requests' }), active: isDashboardTab('requests') },
      { key: 'reports', label: 'My Reports', icon: Flag, id: 'nav-my-reports-owner', action: () => navigateTo('dashboard', { tab: 'reports' }), active: isDashboardTab('reports') },
      { key: 'inbox', label: 'Inbox', icon: MessageSquare, id: 'nav-inbox', badge: unreadMessages, action: () => navigateTo('inbox'), active: currentPage === 'inbox' },
      { key: 'profile', label: 'Profile', icon: User, id: 'nav-profile', action: () => navigateTo('dashboard', { tab: 'profile' }), active: isDashboardTab('profile') }
    ]);
  } else if (user?.role === 'Admin') {
    // The admin profile lives inside the admin dashboard (which keeps its own
    // tab state), so Profile reuses exactly the previous behaviour.
    menuSections.push([
      { key: 'admin', label: 'Admin Dashboard', icon: Shield, iconClass: 'text-orange-600', action: () => navigateTo('dashboard'), active: currentPage === 'dashboard' },
      { key: 'profile', label: 'Profile', icon: User, id: 'nav-profile', action: () => navigateTo('dashboard'), active: false }
    ]);
  }

  const renderMenuItem = (item) => {
    const Icon = item.icon;
    return (
      <button
        key={item.key}
        id={item.id}
        onClick={go(item.action)}
        role="menuitem"
        className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer flex items-center justify-between gap-3 ${
          item.active ? 'bg-orange-50/70 text-orange-600' : 'text-slate-600 hover:bg-orange-50/60 hover:text-orange-600'
        }`}
      >
        <span className="flex items-center space-x-2.5 min-w-0">
          <Icon className={`h-4 w-4 shrink-0 ${item.iconClass || 'text-slate-400'}`} />
          <span className="truncate">
            {item.label}
            {item.countText && <span className="ml-1">{item.countText}</span>}
          </span>
        </span>
        {item.badge > 0 && (
          <span className="bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0">
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-50 shadow-sm" id="rentnest-navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Three equal columns keep Browse Properties dead-centre no matter how
            wide the logo or the auth controls grow. */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 h-16">
          {/* Logo */}
          <div className="flex items-center shrink-0 justify-self-start">
            <button
              onClick={() => navigateTo('home')}
              className="flex items-center space-x-2.5 text-2xl font-bold text-orange-600 focus:outline-none cursor-pointer"
              id="nav-logo"
            >
              <div className="bg-gradient-to-tr from-orange-500 to-orange-400 text-white p-2 rounded-xl shadow-sm">
                <Home className="h-5.5 w-5.5" />
              </div>
              <span className="font-extrabold tracking-tight">Rent<span className="text-slate-800">Nest</span></span>
            </button>
          </div>

          {/* Browse Properties stays directly visible, exactly as before */}
          <button
            onClick={() => navigateTo('property-list')}
            id="nav-browse-properties"
            className={`font-semibold transition cursor-pointer flex items-center justify-center space-x-1.5 min-w-0 justify-self-center ${
              currentPage === 'property-list' ? 'text-orange-600' : 'text-slate-600 hover:text-orange-600'
            }`}
          >
            <List className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Browse Properties</span>
          </button>

          {/* Auth controls / Menu */}
          <div className="flex items-center gap-3 shrink-0 justify-self-end">
            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(open => !open)}
                  id="nav-menu-toggle"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex items-center space-x-2 text-slate-700 hover:text-orange-600 font-semibold text-sm border border-slate-200 hover:border-orange-100 bg-white hover:bg-orange-50/60 px-3 py-2 rounded-xl transition cursor-pointer"
                >
                  <Menu className="h-4 w-4" />
                  <span className="hidden sm:inline">Menu</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
                </button>

                {menuOpen && (
                  <div
                    id="nav-menu-dropdown"
                    role="menu"
                    className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-2rem)] bg-white border border-slate-100 rounded-2xl shadow-lg p-2 space-y-1 z-50"
                  >
                    {menuSections.map((section, index) => (
                      <React.Fragment key={index}>
                        {index > 0 && <div className="h-px bg-slate-100 my-1" />}
                        {section.map(renderMenuItem)}
                      </React.Fragment>
                    ))}

                    <div className="h-px bg-slate-100 my-1" />

                    <button
                      onClick={go(onLogout)}
                      id="nav-logout"
                      role="menuitem"
                      className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-500 hover:text-red-500 hover:bg-red-50/60 transition cursor-pointer flex items-center space-x-2.5"
                    >
                      <LogOut className="h-4 w-4 text-slate-400" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => navigateTo('login')}
                  className="text-slate-600 hover:text-orange-600 font-semibold transition cursor-pointer px-3.5 py-2 text-sm"
                  id="nav-login"
                >
                  Login
                </button>
                <button
                  onClick={() => navigateTo('register')}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-bold transition px-4.5 py-2 rounded-xl text-sm cursor-pointer shadow-sm hover:shadow-md"
                  id="nav-register"
                >
                  Register
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

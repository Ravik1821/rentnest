import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

// Pages
import HomePage from './pages/Home.jsx';
import LoginPage from './pages/Login.jsx';
import RegisterPage from './pages/Register.jsx';
import ForgotPasswordPage from './pages/ForgotPassword.jsx';
import ResetPasswordPage from './pages/ResetPassword.jsx';
import PropertyListPage from './pages/PropertyList.jsx';
import PropertyDetailsPage from './pages/PropertyDetails.jsx';
import PropertyFormPage from './pages/PropertyForm.jsx';
import CustomerDashboardPage from './pages/CustomerDashboard.jsx';
import OwnerDashboardPage from './pages/OwnerDashboard.jsx';
import AdminDashboardPage from './pages/AdminDashboard.jsx';
import InboxPage from './pages/Inbox.jsx';
import { chatService } from './services/chatService.js';

// ---------------------------------------------------------------------------
// Custom router <-> URL synchronization (no React Router).
// The existing state-based router is kept; the browser URL is now kept in sync
// with it so that refresh, direct links and Back/Forward all work.
// ---------------------------------------------------------------------------

// Query parameters that are meaningful for each page. Anything else stays in
// React state only (internal navigation fields never leak into the URL).
const QUERY_KEYS_BY_PAGE = {
  'property-list': ['city', 'type', 'bedrooms', 'rentMax', 'minRent', 'maxRent'],
  'dashboard': ['tab'],
  'login': ['returnTo', 'propertyId', 'conversationId'],
  'register': ['returnTo', 'propertyId', 'conversationId'],
  'forgot-password': ['email', 'otpSent'],
  'reset-password': ['resetToken', 'email'],
  'inbox': ['conversationId', 'propertyId']
};

// Filter values that mean "no filter" and are therefore left out of the URL.
const EMPTY_FILTER_VALUES = ['All', 'all', ''];

const PATH_BY_PAGE = {
  'home': '/',
  'property-list': '/properties',
  'add-property': '/properties/add',
  'login': '/login',
  'register': '/register',
  'forgot-password': '/forgot-password',
  'reset-password': '/reset-password',
  'dashboard': '/dashboard',
  'inbox': '/inbox'
};

const shouldSkipQueryValue = (page, key, value) => {
  if (value === undefined || value === null) return true;
  if (typeof value === 'boolean') return !value;
  if (value === '') return true;
  if (page === 'property-list' && EMPTY_FILTER_VALUES.includes(String(value))) return true;
  return false;
};

// Converts the internal { page, params } representation into a clean URL.
const buildUrl = (page, params = {}) => {
  if (page === 'property-details') {
    return params.id ? `/property/${encodeURIComponent(params.id)}` : PATH_BY_PAGE['property-list'];
  }

  if (page === 'edit-property') {
    return params.id
      ? `/properties/edit/${encodeURIComponent(params.id)}`
      : PATH_BY_PAGE['add-property'];
  }

  const path = PATH_BY_PAGE[page];
  if (!path) return PATH_BY_PAGE.home;

  const queryKeys = QUERY_KEYS_BY_PAGE[page];
  if (!queryKeys) return path;

  const search = new URLSearchParams();
  queryKeys.forEach((key) => {
    const value = params[key];
    if (shouldSkipQueryValue(page, key, value)) return;
    search.set(key, String(value));
  });

  const queryString = search.toString();
  return queryString ? `${path}?${queryString}` : path;
};

// Reads the current page and its params from the browser URL.
const parseLocation = () => {
  const { pathname, search } = window.location;
  const path = pathname.replace(/\/+$/, '') || '/';
  const query = Object.fromEntries(new URLSearchParams(search).entries());

  if (path === '/' || path === '/index.html') {
    return { page: 'home', params: {} };
  }
  if (path === '/properties') {
    return { page: 'property-list', params: query };
  }
  if (path === '/properties/add') {
    return { page: 'add-property', params: {} };
  }

  const editMatch = path.match(/^\/properties\/edit\/([^/]+)$/);
  if (editMatch) {
    return { page: 'edit-property', params: { id: decodeURIComponent(editMatch[1]) } };
  }

  const propertyMatch = path.match(/^\/property\/([^/]+)$/);
  if (propertyMatch) {
    return { page: 'property-details', params: { id: decodeURIComponent(propertyMatch[1]) } };
  }

  const matchedPage = Object.keys(PATH_BY_PAGE).find(
    (page) => PATH_BY_PAGE[page] !== '/' && PATH_BY_PAGE[page] === path
  );
  if (matchedPage) {
    return { page: matchedPage, params: query };
  }

  return { page: 'home', params: {} };
};

const currentLocation = () => `${window.location.pathname}${window.location.search}`;

// Pages that must not be rendered before the stored session has been restored.
const AUTHENTICATED_PAGES = ['dashboard', 'inbox'];

export default function App() {
  // Global States
  const [user, setUser] = useState(null);
  const [properties, setProperties] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingRequestCount, setPendingRequestCount] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [notice, setNotice] = useState('');

  // State-Based Routing, initialised from the browser URL so a refresh (or a
  // pasted link) restores the exact page that was open.
  const [route, setRoute] = useState(parseLocation);
  const currentPage = route.page; // home, login, register, property-list, property-details, dashboard, add-property, edit-property, inbox
  const routeParams = route.params; // stores extra parameters, e.g. { id: 'p1', tab: 'favorites' }

  // Keep the URL canonical on first load (unknown paths fall back to Home).
  useEffect(() => {
    const canonicalUrl = buildUrl(currentPage, routeParams);
    if (currentLocation() !== canonicalUrl) {
      window.history.replaceState({}, '', canonicalUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Browser Back / Forward support. No pushState here: popstate must not add
  // new history entries.
  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseLocation());
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Load session & core data on mount
  useEffect(() => {
    const initializeApp = async () => {
      try {
        setLoading(true);
        // 1. Recover User session from localStorage
        const storedUser = localStorage.getItem('rentnest_user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
          // Fetch favorites for Customer
          if (parsed.role === 'Customer') {
            await fetchFavorites(parsed.userId);
          }
        }

        // 2. Load Properties
        await fetchProperties();
      } catch (err) {
        console.error("Initialization Error:", err);
      } finally {
        setLoading(false);
      }
    };

    initializeApp();
  }, []);

  const fetchProperties = async () => {
    try {
      const response = await fetch('/api/properties/all');
      if (response.ok) {
        const data = await response.json();
        setProperties(data);
      }
    } catch (err) {
      console.error("Failed to fetch property list:", err);
    }
  };

  const fetchFavorites = async (userId) => {
    try {
      const response = await fetch(`/api/favorites/user/${userId}`, {
        headers: {
          ...getAuthHeaders()
        }
      });
      if (response.ok) {
        const data = await response.json();
        setFavorites(data);
      }
    } catch (err) {
      console.error("Failed to fetch customer favorites:", err);
    }
  };

  // Login handler
  const handleLogin = async (userData) => {
    setUser(userData);
    localStorage.setItem('rentnest_user', JSON.stringify(userData));
    
    if (userData.token) {
      localStorage.setItem('rentnest_token', userData.token);
    }
    
    // Fetch favorites if customer
    if (userData.role === 'Customer') {
      await fetchFavorites(userData.userId);
    }

    // Continue to the page the visitor came from (e.g. "Message Owner" -> inbox)
    if (routeParams?.returnTo && (routeParams.returnTo === 'inbox' || routeParams.returnTo === 'dashboard')) {
      const { returnTo, ...rest } = routeParams;
      navigateTo(returnTo, rest);
      return;
    }

    // Route based on role
    navigateTo('dashboard');
  };

  const getAuthHeaders = () => {
    const token = localStorage.getItem('rentnest_token');
    if (token) {
      return {
        'Authorization': `Bearer ${token}`
      };
    }
    return {};
  };

  const refreshPendingRequestCount = async () => {
    if (!user || user.role !== 'Owner') {
      setPendingRequestCount(0);
      return;
    }
    try {
      const response = await fetch(`/api/bookings/owner/${user.userId}`, {
        headers: {
          ...getAuthHeaders()
        }
      });
      if (response.ok) {
        const data = await response.json();
        const pending = data.filter(b => b.status === 'Pending').length;
        setPendingRequestCount(pending);
      }
    } catch (err) {
      console.error("Failed to fetch pending request count:", err);
    }
  };

  useEffect(() => {
    if (user && user.role === 'Owner') {
      refreshPendingRequestCount();
    }
  }, [user?.userId, user?.role]);

  // Unread chat counter for the navbar badge
  const refreshUnreadMessages = async () => {
    if (!user || (user.role !== 'Customer' && user.role !== 'Owner')) {
      setUnreadMessages(0);
      return;
    }
    try {
      const data = await chatService.getUnreadCount();
      setUnreadMessages(data?.unreadCount || 0);
    } catch (err) {
      console.error("Failed to fetch unread message count:", err);
    }
  };

  useEffect(() => {
    refreshUnreadMessages();
  }, [user?.userId, user?.role]);

  // Keep the navbar badge fresh (new messages from the other participant)
  useEffect(() => {
    if (!user || (user.role !== 'Customer' && user.role !== 'Owner')) return undefined;

    const interval = setInterval(refreshUnreadMessages, 30000);
    const onFocus = () => refreshUnreadMessages();
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [user?.userId, user?.role]);

  // "Message Owner" entry point: guests are sent to login with the property
  // preserved, customers get their conversation opened.
  const handleMessageOwner = async (propertyId) => {
    if (!propertyId) return;

    if (!user) {
      navigateTo('login', { returnTo: 'inbox', propertyId });
      return;
    }

    if (user.role !== 'Customer') {
      setNotice('Only customer accounts can start a conversation with a property owner.');
      return;
    }

    try {
      const data = await chatService.openConversation(propertyId);
      if (data?.conversation?._id) {
        navigateTo('inbox', { conversationId: data.conversation._id });
        refreshUnreadMessages();
      }
    } catch (err) {
      setNotice(err.message || 'Could not open the conversation. Please try again.');
    }
  };

  // Logout handler
  const handleLogout = () => {
    setUser(null);
    setFavorites([]);
    localStorage.removeItem('rentnest_user');
    localStorage.removeItem('rentnest_token');
    navigateTo('home');
  };

  const handleProfileUpdate = (updatedUser) => {
    setUser(prev => ({ ...prev, ...updatedUser }));
    localStorage.setItem('rentnest_user', JSON.stringify({ ...user, ...updatedUser }));
  };

  // Favorite toggle handler (with backend synchronization)
  const handleToggleFavorite = async (propertyId) => {
    if (!user || user.role !== 'Customer') return;

    const isFav = favorites.some(fav => fav.propertyId === propertyId);
    
    try {
      if (isFav) {
        // Remove from Favorites
        const response = await fetch('/api/favorites/remove', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            ...getAuthHeaders()
          },
          body: JSON.stringify({ propertyId })
        });
        if (response.ok) {
          setFavorites(prev => prev.filter(fav => fav.propertyId !== propertyId));
        }
      } else {
        // Add to Favorites
        const response = await fetch('/api/favorites/add', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            ...getAuthHeaders()
          },
          body: JSON.stringify({ propertyId })
        });
        if (response.ok) {
          const data = await response.json();
          // Fetch refreshed list to populate nested property fields correctly
          await fetchFavorites(user.userId);
        }
      }
    } catch (err) {
      console.error("Error toggling favorite listing:", err);
    }
  };

  // State-based router navigation helper (state + browser URL)
  const navigateTo = (page, params = {}) => {
    const nextParams = params || {};
    const url = buildUrl(page, nextParams);

    setRoute({ page, params: nextParams });

    // Avoid a duplicate history entry when navigating to the current URL
    if (currentLocation() !== url) {
      window.history.pushState({}, '', url);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    // Refresh properties on navigating to help keep state synchronized
    if (page === 'home' || page === 'property-list' || page === 'dashboard') {
      fetchProperties();
      if (user && user.role === 'Customer') {
        fetchFavorites(user.userId);
      }
    }

    // Opening the inbox marks conversations as read, so refresh the badge after it renders
    if (page === 'inbox') {
      setTimeout(refreshUnreadMessages, 500);
    }
  };

  // Protected pages redirect to login (replaceState, so Back does not loop)
  useEffect(() => {
    if (loading) return;

    if (AUTHENTICATED_PAGES.includes(currentPage) && !user) {
      const redirectParams = {
        returnTo: currentPage,
        propertyId: routeParams.propertyId,
        conversationId: routeParams.conversationId
      };
      const url = buildUrl('login', redirectParams);
      setRoute({ page: 'login', params: redirectParams });
      window.history.replaceState({}, '', url);
    }
  }, [loading, currentPage, user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="bg-orange-500 text-white p-3 rounded-2xl mb-4 shadow-md">
          <svg className="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        </div>
        <p className="font-bold text-slate-800 tracking-tight text-sm">Preparing Your RentNest...</p>
      </div>
    );
  }

  // Routing Switchboard
  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return (
          <HomePage
            properties={properties}
            user={user}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onViewDetails={(id) => navigateTo('property-details', { id })}
            onSearchNavigate={(filters) => navigateTo('property-list', filters)}
            onMessageOwner={handleMessageOwner}
            navigateTo={navigateTo}
          />
        );

      case 'login':
        return (
          <LoginPage
            onLoginSuccess={handleLogin}
            navigateTo={navigateTo}
            routeParams={routeParams}
          />
        );

      case 'forgot-password':
        return (
          <ForgotPasswordPage
            navigateTo={navigateTo}
            routeParams={routeParams}
          />
        );

      case 'reset-password':
        return (
          <ResetPasswordPage
            navigateTo={navigateTo}
            routeParams={routeParams}
          />
        );

      case 'register':
        return (
          <RegisterPage
            onRegisterSuccess={handleLogin}
            navigateTo={navigateTo}
            routeParams={routeParams}
          />
        );

      case 'inbox':
        if (!user) {
          return <LoginPage onLoginSuccess={handleLogin} navigateTo={navigateTo} routeParams={routeParams} />;
        }
        return (
          <InboxPage
            user={user}
            routeParams={routeParams}
            navigateTo={navigateTo}
            onUnreadChange={refreshUnreadMessages}
          />
        );

      case 'property-list':
        return (
          <PropertyListPage
            properties={properties}
            user={user}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onViewDetails={(id) => navigateTo('property-details', { id })}
            onMessageOwner={handleMessageOwner}
            initialFilters={routeParams}
          />
        );

      case 'property-details':
        return (
          <PropertyDetailsPage
            propertyId={routeParams.id}
            user={user}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onBack={() => navigateTo('property-list')}
            onMessageOwner={handleMessageOwner}
            navigateTo={navigateTo}
          />
        );

      case 'add-property':
        // Managing a listing always requires a signed-in owner/admin.
        if (!user) {
          return <LoginPage onLoginSuccess={handleLogin} navigateTo={navigateTo} />;
        }

        return (
          <PropertyFormPage
            user={user}
            onBack={() => navigateTo('dashboard')}
          />
        );

      case 'edit-property':
        if (!user) {
          return <LoginPage onLoginSuccess={handleLogin} navigateTo={navigateTo} />;
        }

        return (
          <PropertyFormPage
            editingPropertyId={routeParams.id}
            user={user}
            onBack={() => navigateTo('dashboard')}
          />
        );

      case 'dashboard':
        if (!user) {
          return <LoginPage onLoginSuccess={handleLogin} navigateTo={navigateTo} />;
        }
        
        if (user.role === 'Customer') {
          return (
            <CustomerDashboardPage
              user={user}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onViewDetails={(id) => navigateTo('property-details', { id })}
              navigateTo={navigateTo}
              routeParams={routeParams}
              onProfileUpdate={handleProfileUpdate}
            />
          );
        } else if (user.role === 'Owner') {
          return (
            <OwnerDashboardPage
              user={user}
              onAddProperty={() => navigateTo('add-property')}
              onEditProperty={(id) => navigateTo('edit-property', { id })}
              onViewDetails={(id) => navigateTo('property-details', { id })}
              navigateTo={navigateTo}
              routeParams={routeParams}
              onRequestsUpdate={refreshPendingRequestCount}
              pendingRequestCount={pendingRequestCount}
              onProfileUpdate={handleProfileUpdate}
            />
          );
        } else if (user.role === 'Admin') {
          return (
            <ErrorBoundary>
              <AdminDashboardPage
                user={user}
                navigateTo={navigateTo}
                onEditProperty={(id) => navigateTo('edit-property', { id })}
                onProfileUpdate={handleProfileUpdate}
              />
            </ErrorBoundary>
          );
        }
        return <HomePage properties={properties} user={user} favorites={favorites} onToggleFavorite={handleToggleFavorite} onViewDetails={(id) => navigateTo('property-details', { id })} onSearchNavigate={(filters) => navigateTo('property-list', filters)} navigateTo={navigateTo} />;

      default:
        return (
          <HomePage
            properties={properties}
            user={user}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onViewDetails={(id) => navigateTo('property-details', { id })}
            onSearchNavigate={(filters) => navigateTo('property-list', filters)}
            navigateTo={navigateTo}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans" id="rentnest-app-shell">
      {/* Dynamic Header / Navigation */}
      <Navbar
        user={user}
        onLogout={handleLogout}
        navigateTo={navigateTo}
        pendingRequestCount={pendingRequestCount}
        unreadMessages={unreadMessages}
        currentPage={currentPage}
        routeParams={routeParams}
      />

      {/* Primary Page Canvas */}
      <main className="flex-grow flex flex-col">
        {notice && (
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-3.5 rounded-xl flex items-center justify-between gap-3">
              <span>{notice}</span>
              <button
                onClick={() => setNotice('')}
                className="text-amber-700 hover:text-amber-900 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}
        {renderPage()}
      </main>

      {/* Styled Footer */}
      <Footer navigateTo={navigateTo} />
    </div>
  );
}

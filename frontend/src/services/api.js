// Frontend API services for RentNest

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error);
    throw error;
  }
}

export const authService = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),

  register: (name, email, password, role, phone) =>
    request('/auth/register', { method: 'POST', body: { name, email, password, role, phone } }),

  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: { email } }),

  verifyResetOtp: (email, otp) =>
    request('/auth/verify-reset-otp', { method: 'POST', body: { email, otp } }),

  resetPassword: (resetToken, password) =>
    request('/auth/reset-password', { method: 'POST', body: { resetToken, password } }),
};

export const propertyService = {
  getAll: () =>
    request('/properties/all', { method: 'GET' }),

  getOne: (id) =>
    request(`/properties/${id}`, { method: 'GET' }),

  add: (propertyData) =>
    request('/properties/add', { method: 'POST', body: propertyData }),

  update: (id, propertyData) =>
    request(`/properties/${id}`, { method: 'PUT', body: propertyData }),

  delete: (id, ownerId) =>
    request(`/properties/${id}/delete`, { method: 'POST', body: { ownerId } }),

  search: (filters) => {
    const params = new URLSearchParams();
    if (filters.city) params.append('city', filters.city);
    if (filters.type) params.append('type', filters.type);
    if (filters.rentMax) params.append('rentMax', filters.rentMax);
    if (filters.bedrooms) params.append('bedrooms', filters.bedrooms);
    return request(`/properties/search?${params.toString()}`, { method: 'GET' });
  }
};

export const bookingService = {
  book: (bookingData) =>
    request('/bookings/book', { method: 'POST', body: bookingData }),

  getCustomerBookings: (customerId) =>
    request(`/bookings/customer/${customerId}`, { method: 'GET' }),

  getOwnerRequests: (ownerId) =>
    request(`/bookings/owner/${ownerId}`, { method: 'GET' }),

  updateStatus: (bookingId, status, ownerId) =>
    request(`/bookings/${bookingId}/status`, { method: 'PUT', body: { status, ownerId } }),
};

export const favoriteService = {
  add: (userId, propertyId) =>
    request('/favorites/add', { method: 'POST', body: { userId, propertyId } }),

  remove: (userId, propertyId) =>
    request('/favorites/remove', { method: 'POST', body: { userId, propertyId } }),

  get: (userId) =>
    request(`/favorites/user/${userId}`, { method: 'GET' }),
};

export const adminService = {
  getStats: () =>
    request('/admin/stats', { method: 'GET' }),

  getUsers: () =>
    request('/admin/users', { method: 'GET' }),

  deleteUser: (id) =>
    request(`/admin/user/${id}`, { method: 'DELETE' }),

  getProperties: () =>
    request('/admin/properties', { method: 'GET' }),

  deleteProperty: (id) =>
    request(`/admin/property/${id}`, { method: 'DELETE' }),
};

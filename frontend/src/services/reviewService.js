// RentNest review service. Uses the same auth token and API base URL conventions
// as services/api.js and services/chatService.js.
import { getAuthHeaders } from '../utils/auth.js';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...options.headers
    }
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, config);

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(data?.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }

  return data;
}

export const reviewService = {
  // Public: guests also get the review list, a signed-in user additionally
  // receives their own review flagged with isMine.
  getForProperty: (propertyId) =>
    request(`/properties/${propertyId}/reviews`, { method: 'GET' }),

  create: (propertyId, { rating, comment }) =>
    request(`/properties/${propertyId}/reviews`, { method: 'POST', body: { rating, comment } }),

  // Updates the caller's own review in place - it never creates a second one.
  update: (reviewId, { rating, comment }) =>
    request(`/reviews/${reviewId}`, { method: 'PUT', body: { rating, comment } }),

  remove: (reviewId) =>
    request(`/reviews/${reviewId}`, { method: 'DELETE' }),

  // The reported reviewer is derived from the review on the server.
  report: (reviewId, { reason, description }) =>
    request(`/reviews/${reviewId}/report`, { method: 'POST', body: { reason, description } })
};

export default reviewService;

// RentNest chat service. Uses the same auth token and API base URL conventions
// as services/api.js and utils/auth.js.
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

export const chatService = {
  openConversation: (propertyId) =>
    request('/conversations/open', { method: 'POST', body: { propertyId } }),

  getConversations: () =>
    request('/conversations', { method: 'GET' }),

  getMessages: (conversationId) =>
    request(`/conversations/${conversationId}/messages`, { method: 'GET' }),

  sendMessage: (conversationId, message) =>
    request(`/conversations/${conversationId}/messages`, { method: 'POST', body: { message } }),

  markRead: (conversationId) =>
    request(`/conversations/${conversationId}/read`, { method: 'PATCH' }),

  // Hides the thread for the current user only; the conversation and its
  // messages stay stored and visible to the other participant.
  deleteConversation: (conversationId) =>
    request(`/conversations/${conversationId}`, { method: 'DELETE' }),

  // The reported user is derived from the conversation on the server.
  reportUser: (conversationId, { reason, description }) =>
    request(`/conversations/${conversationId}/report`, {
      method: 'POST',
      body: { reason, description }
    }),

  getUnreadCount: () =>
    request('/conversations/unread-count', { method: 'GET' })
};

// Socket.IO endpoint: the Vite dev server proxies /api only, so the socket is
// connected directly to the backend origin (VITE_API_URL) when it is known.
export const getSocketUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl) {
    return apiUrl.replace(/\/api\/?$/, '');
  }
  return undefined; // same origin (proxied by Vite)
};

export default chatService;

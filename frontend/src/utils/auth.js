export const getAuthHeaders = () => {
  const token = localStorage.getItem('rentnest_token');
  if (token) {
    return {
      'Authorization': `Bearer ${token}`
    };
  }
  return {};
};

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const fetchClient = async (endpoint, options = {}) => {
  const url = `${BASE_URL}${endpoint}`;
  
  const defaultOptions = {
    credentials: 'include', // Automatically send HttpOnly cookies
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };

  const finalOptions = { ...defaultOptions, ...options };
  
  // If we are passing a body object, stringify it automatically
  if (finalOptions.body && typeof finalOptions.body === 'object' && !(finalOptions.body instanceof FormData)) {
    finalOptions.body = JSON.stringify(finalOptions.body);
  }

  const response = await fetch(url, finalOptions);
  
  // Automatically parse JSON
  let data;
  try {
    data = await response.json();
  } catch (err) {
    data = null;
  }

  if (!response.ok) {
    // Replicate axios's error object structure so we don't break existing try/catch blocks
    const error = new Error(data?.message || 'API request failed');
    error.response = {
      status: response.status,
      data: data,
    };
    
    if (response.status === 401) {
      console.error('Unauthorized! Token may have expired.');
    }
    
    throw error;
  }

  // Replicate axios's successful response object structure
  return { data };
};

// Export helper methods to make it look exactly like the Axios API!
const api = {
  get: (endpoint, options) => fetchClient(endpoint, { method: 'GET', ...options }),
  post: (endpoint, body, options) => fetchClient(endpoint, { method: 'POST', body, ...options }),
  put: (endpoint, body, options) => fetchClient(endpoint, { method: 'PUT', body, ...options }),
  delete: (endpoint, options) => fetchClient(endpoint, { method: 'DELETE', ...options }),
};

export default api;

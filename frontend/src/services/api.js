import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

// Attach JWT token to all outgoing requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('cardioxai_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept 401 unauthorized errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token if expired or invalid
      if (localStorage.getItem('cardioxai_token')) {
        localStorage.removeItem('cardioxai_token');
        localStorage.removeItem('cardioxai_user');
        window.location.href = '/login?expired=true';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  },
  register: async (username, email, password) => {
    const res = await api.post('/auth/register', { username, email, password });
    return res.data;
  },
  getProfile: async () => {
    const res = await api.get('/auth/profile');
    return res.data;
  },
};

export const predictionAPI = {
  predict: async (patientData) => {
    const res = await api.post('/predictions/predict', patientData);
    return res.data;
  },
  getHistory: async () => {
    const res = await api.get('/predictions/history');
    return res.data;
  },
  getPredictionById: async (id) => {
    const res = await api.get(`/predictions/${id}`);
    return res.data;
  },
  deletePrediction: async (id) => {
    const res = await api.delete(`/predictions/${id}`);
    return res.data;
  },
};

export const researchAPI = {
  getModelPerformance: async () => {
    const res = await api.get('/research/model-performance');
    return res.data;
  },
  getFeatureImportance: async () => {
    const res = await api.get('/research/feature-importance');
    return res.data;
  },
  getDatasetInfo: async () => {
    const res = await api.get('/research/dataset-info');
    return res.data;
  },
};

export const adminAPI = {
  getDashboard: async () => {
    const res = await api.get('/admin/dashboard');
    return res.data;
  },
  getUsers: async () => {
    const res = await api.get('/admin/users');
    return res.data;
  },
};

export default api;

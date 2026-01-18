import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/';

const api = axios.create({
  baseURL: API_BASE_URL,
  // withCredentials: true, // Not needed for token authentication
});

export const setAuthToken = (token: string | null) => {
  if (token) {
    localStorage.setItem('authToken', token);
    api.defaults.headers.common['Authorization'] = `Token ${token}`;
  } else {
    localStorage.removeItem('authToken');
    delete api.defaults.headers.common['Authorization'];
  }
};

export const getAuthToken = () => {
  return localStorage.getItem('authToken');
};

// Add a request interceptor to include the token
api.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) {
      config.headers['Authorization'] = `Token ${token}`;
    }
    // No need for X-CSRFToken with token authentication for most API calls
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Initialize token if already present in localStorage
const storedToken = getAuthToken();
if (storedToken) {
  setAuthToken(storedToken);
}

// Add a response interceptor to handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // If the error is a 401 (Unauthorized) and it's not the /token/ endpoint itself
    if (error.response && error.response.status === 401 && error.config.url !== '/token/') {
      setAuthToken(null); // Clear the invalid token
      // Optionally, redirect to login page. This requires access to navigate,
      // which is typically not available directly in this file.
      // The calling component or a global error handler would handle navigation.
      console.warn('Authentication token expired or invalid. Cleared token.');
    }
    return Promise.reject(error);
  }
);

// Interfaces
export interface Faculty {
  id: number;
  name: string;
}

export interface Department {
  id: number;
  name: string;
  faculty: number; // Assuming the faculty ID is stored here
}

// API Calls
export const getFaculties = async (): Promise<Faculty[]> => {
  const response = await api.get('/api/faculties/');
  return response.data;
};

export const getDepartmentsByFaculty = async (facultyId: number): Promise<Department[]> => {
  const response = await api.get(`/api/faculties/${facultyId}/departments/`);
  return response.data;
};

export const createDepartment = async (departmentData: { name: string; faculty: number }): Promise<Department> => {
  const response = await api.post('/api/departments/', departmentData);
  return response.data;
};

export const updateDepartment = async (departmentId: number, departmentData: { name: string }): Promise<Department> => {
  const response = await api.put(`/api/departments/${departmentId}/`, departmentData);
  return response.data;
};

export const deleteDepartment = async (departmentId: number): Promise<void> => {
  await api.delete(`/api/departments/${departmentId}/`);
};

export default api;


import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

/**
 * Base Axios client configuration for API requests.
 * Uses VITE_API_URL environment variable or defaults to localhost.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Request interceptor to automatically attach JWT token to requests.
 * Retrieves token from localStorage and adds it to Authorization header.
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor to handle authentication errors.
 * On 401 response, clears token and redirects to login page.
 */
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * API utility methods for making typed HTTP requests.
 * Wraps Axios methods with generic type parameters for response data.
 */
export const api = {
  /**
   * Make a GET request
   * @param url - The endpoint URL (relative to baseURL)
   * @returns Promise with typed response
   */
  get: <T>(url: string) => apiClient.get<T>(url),

  /**
   * Make a POST request
   * @param url - The endpoint URL (relative to baseURL)
   * @param data - The request body
   * @returns Promise with typed response
   */
  post: <T>(url: string, data?: unknown) => apiClient.post<T>(url, data),

  /**
   * Make a PUT request
   * @param url - The endpoint URL (relative to baseURL)
   * @param data - The request body
   * @returns Promise with typed response
   */
  put: <T>(url: string, data?: unknown) => apiClient.put<T>(url, data),

  /**
   * Make a DELETE request
   * @param url - The endpoint URL (relative to baseURL)
   * @returns Promise with typed response
   */
  delete: <T>(url: string) => apiClient.delete<T>(url),
};

/**
 * Export the raw axios client for advanced use cases
 */
export { apiClient };

export default api;

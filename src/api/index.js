import axiosInstance from './clients/axiosInstance';
import { setupInterceptors } from './middleware/interceptors';

// Initialize the logic
setupInterceptors();

// Export as a clean object
const api = {
  get: (url, config) => axiosInstance.get(url, config),
  post: (url, data, config) => axiosInstance.post(url, data, config),
  put: (url, data, config) => axiosInstance.put(url, data, config),
  delete: (url, config) => axiosInstance.delete(url, config),
};

export default api;

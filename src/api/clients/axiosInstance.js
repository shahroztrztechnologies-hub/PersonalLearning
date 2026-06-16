import axios from 'axios';
import axiosRetry from 'axios-retry';

const axiosInstance = axios.create({
  baseURL: 'https://localhost:8080',
  timeout: 30000,
});

// Advanced Retry Logic
axiosRetry(axiosInstance, {
  retries: 3, // Number of retries
  retryDelay: retryCount => {
    return retryCount * 2000; // Exponential backoff: 2s, 4s, 6s
  },
  retryCondition: error => {
    // Only retry if network error or 5xx (server) error
    return (
      axiosRetry.isNetworkOrIdempotentRequestError(error) ||
      error.response?.status >= 500
    );
  },
});

export default axiosInstance;

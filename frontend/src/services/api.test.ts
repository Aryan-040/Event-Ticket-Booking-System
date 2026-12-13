import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest';

describe('API Client', () => {
  let mockLocalStorage: Record<string, string>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let originalLocation: any;
  let mockAxiosInstance: {
    get: Mock;
    post: Mock;
    put: Mock;
    delete: Mock;
    interceptors: {
      request: { use: Mock };
      response: { use: Mock };
    };
  };
  let requestInterceptor: (config: { headers: Record<string, string> }) => { headers: Record<string, string> };
  let responseSuccessHandler: (response: unknown) => unknown;
  let responseErrorHandler: (error: unknown) => Promise<never>;
  
  beforeEach(async () => {
    vi.resetModules();
    
    // Mock localStorage
    mockLocalStorage = {};
    vi.stubGlobal('localStorage', {
      getItem: vi.fn((key: string) => mockLocalStorage[key] || null),
      setItem: vi.fn((key: string, value: string) => {
        mockLocalStorage[key] = value;
      }),
      removeItem: vi.fn((key: string) => {
        delete mockLocalStorage[key];
      }),
      clear: vi.fn(() => {
        mockLocalStorage = {};
      }),
    });
    
    // Mock window.location
    originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true,
      configurable: true,
    });
    
    // Create mock axios instance
    mockAxiosInstance = {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
    };
    
    // Mock axios before importing api module
    vi.doMock('axios', () => ({
      default: {
        create: vi.fn(() => mockAxiosInstance),
      },
    }));
    
    // Import the module after mocking
    await import('./api');
    
    // Extract interceptor callbacks
    requestInterceptor = mockAxiosInstance.interceptors.request.use.mock.calls[0][0];
    responseSuccessHandler = mockAxiosInstance.interceptors.response.use.mock.calls[0][0];
    responseErrorHandler = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
  });
  
  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
      configurable: true,
    });
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });
  
  describe('Axios instance creation', () => {
    it('should create axios instance with JSON content type', async () => {
      const { default: axios } = await import('axios');
      expect(axios.create).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: {
            'Content-Type': 'application/json',
          },
        })
      );
    });
    
    it('should register request interceptor', () => {
      expect(mockAxiosInstance.interceptors.request.use).toHaveBeenCalled();
    });
    
    it('should register response interceptor', () => {
      expect(mockAxiosInstance.interceptors.response.use).toHaveBeenCalled();
    });
  });
  
  describe('Request interceptor', () => {
    it('should add Authorization header when token exists in localStorage', () => {
      mockLocalStorage['token'] = 'test-jwt-token';
      
      const config = { headers: {} as Record<string, string> };
      const result = requestInterceptor(config);
      
      expect(localStorage.getItem).toHaveBeenCalledWith('token');
      expect(result.headers.Authorization).toBe('Bearer test-jwt-token');
    });
    
    it('should not add Authorization header when no token exists', () => {
      const config = { headers: {} as Record<string, string> };
      const result = requestInterceptor(config);
      
      expect(localStorage.getItem).toHaveBeenCalledWith('token');
      expect(result.headers.Authorization).toBeUndefined();
    });
    
    it('should preserve existing headers', () => {
      mockLocalStorage['token'] = 'test-token';
      
      const config = { headers: { 'X-Custom-Header': 'custom-value' } as Record<string, string> };
      const result = requestInterceptor(config);
      
      expect(result.headers['X-Custom-Header']).toBe('custom-value');
      expect(result.headers.Authorization).toBe('Bearer test-token');
    });
  });
  
  describe('Response interceptor', () => {
    it('should pass through successful responses unchanged', () => {
      const response = { data: { message: 'success' }, status: 200 };
      const result = responseSuccessHandler(response);
      
      expect(result).toEqual(response);
    });
    
    it('should clear token and redirect on 401 error', async () => {
      mockLocalStorage['token'] = 'old-token';
      
      const error = { response: { status: 401 } };
      
      await expect(responseErrorHandler(error)).rejects.toEqual(error);
      expect(localStorage.removeItem).toHaveBeenCalledWith('token');
      expect(window.location.href).toBe('/login');
    });
    
    it('should not clear token on 403 error', async () => {
      mockLocalStorage['token'] = 'valid-token';
      
      const error = { response: { status: 403 } };
      
      await expect(responseErrorHandler(error)).rejects.toEqual(error);
      expect(localStorage.removeItem).not.toHaveBeenCalled();
      expect(window.location.href).toBe('');
    });
    
    it('should not clear token on 500 error', async () => {
      mockLocalStorage['token'] = 'valid-token';
      
      const error = { response: { status: 500 } };
      
      await expect(responseErrorHandler(error)).rejects.toEqual(error);
      expect(localStorage.removeItem).not.toHaveBeenCalled();
      expect(window.location.href).toBe('');
    });
    
    it('should handle network errors without response object', async () => {
      const error = new Error('Network error');
      
      await expect(responseErrorHandler(error)).rejects.toEqual(error);
      expect(localStorage.removeItem).not.toHaveBeenCalled();
    });
  });
  
  describe('API utility methods', () => {
    it('should call apiClient.get with correct URL', async () => {
      const { api } = await import('./api');
      api.get('/events');
      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/events');
    });
    
    it('should call apiClient.post with correct URL and data', async () => {
      const { api } = await import('./api');
      const data = { name: 'Test Event' };
      api.post('/events', data);
      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/events', data);
    });
    
    it('should call apiClient.post without data when not provided', async () => {
      const { api } = await import('./api');
      api.post('/auth/logout');
      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/auth/logout', undefined);
    });
    
    it('should call apiClient.put with correct URL and data', async () => {
      const { api } = await import('./api');
      const data = { name: 'Updated Event' };
      api.put('/events/123', data);
      expect(mockAxiosInstance.put).toHaveBeenCalledWith('/events/123', data);
    });
    
    it('should call apiClient.delete with correct URL', async () => {
      const { api } = await import('./api');
      api.delete('/events/123');
      expect(mockAxiosInstance.delete).toHaveBeenCalledWith('/events/123');
    });
  });
});

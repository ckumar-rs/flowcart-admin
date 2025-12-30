import axios from 'axios';

const api = axios.create({
	baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://flowcartapi.azurewebsites.net/api',
	timeout: 30000, // 30 seconds timeout
	headers: {
		'Content-Type': 'application/json',
	},
});

// Business context management
export interface BusinessContext {
	businessId: string;
	businessName: string;
	role: string;
	status: string;
	userId?: string;
}

// Get current business context from stored user data
export function getCurrentBusinessContext(): BusinessContext | null {
	if (typeof window === 'undefined') return null;
	
	try {
		// First, try to get from user's businesses array
		const userStr = localStorage.getItem('fc_user');
		if (userStr) {
			const user = JSON.parse(userStr);
			if (user.businesses && user.businesses.length > 0) {
				// Return the first business (can be enhanced for multi-business support)
				const business = user.businesses[0];
				return {
					...business,
					userId: user.userId || user.id || user.UserId || user.Id
				};
			}
		}
		
		// If no businesses in user data, check if business context was set manually
		const businessId = localStorage.getItem('fc_current_business_id');
		if (businessId) {
			// Create a minimal business context from the stored business ID
			const userStr2 = localStorage.getItem('fc_user');
			const user2 = userStr2 ? JSON.parse(userStr2) : null;
			return {
				businessId: businessId,
				businessName: 'Business', // This will be updated when we load business details
				role: 'BUSINESS_ADMIN',
				status: 'ACTIVE',
				userId: user2?.userId || user2?.id || user2?.UserId || user2?.Id
			};
		}
	} catch (error) {
		console.error('Error parsing user data:', error);
	}
	
	return null;
}

// Set business context for API calls
export function setBusinessContext(businessId: string) {
	if (typeof window !== 'undefined') {
		localStorage.setItem('fc_current_business_id', businessId);
	}
}

// Get current business ID for API calls
export function getCurrentBusinessId(): string | null {
	if (typeof window === 'undefined') return null;
	return localStorage.getItem('fc_current_business_id');
}

api.interceptors.request.use((config) => {
	if (typeof window !== 'undefined') {
		const token = localStorage.getItem('fc_token');
		if (token) {
			config.headers = config.headers || {};
			config.headers['Authorization'] = `Bearer ${token}`;
		}
		
		// Add business context to requests if available
		const businessId = getCurrentBusinessId();
		if (businessId && config.url && !config.url.includes('/auth/')) {
			// Don't add businessId for certain endpoints that don't expect it
		const excludedEndpoints = [
			'/auth/',
			'/api/subscriptions/stats',
			'/api/subscriptions',
			'/api/platform-owner/',
			'/api/version'
		];
			
			const shouldExclude = excludedEndpoints.some(endpoint => config.url?.includes(endpoint));
			
			if (!shouldExclude) {
				// Don't add businessId if the URL already contains a business-specific path
				// (like /api/order/business/{businessId} or /api/product/business/{businessId})
				const isBusinessSpecificEndpoint = config.url.includes('/business/');
				
				// Don't add businessId if it's already present in the URL
				const alreadyHasBusinessId = config.url.includes('businessId=');
				
				if (!isBusinessSpecificEndpoint && !alreadyHasBusinessId) {
					// Add business ID to query params for non-business-specific endpoints
					const separator = config.url.includes('?') ? '&' : '?';
					config.url = `${config.url}${separator}businessId=${businessId}`;
				}
			}
		}
	}
	return config;
});

// Add response interceptor for handling auth errors
api.interceptors.response.use(
	(response) => response,
	(error) => {
		if (error.response?.status === 401) {
			// Clear token and redirect to login
			if (typeof window !== 'undefined') {
				localStorage.removeItem('fc_token');
				localStorage.removeItem('fc_refresh_token');
				localStorage.removeItem('fc_user');
				localStorage.removeItem('fc_current_business_id');
				window.location.href = '/login';
			}
		}
		return Promise.reject(error);
	}
);

export async function login(email: string, password: string) {
	try {
		const res = await api.post('/api/auth/login', { email, password });
		const { accessToken, refreshToken, user } = res.data;
		
		// Store tokens
		localStorage.setItem('fc_token', accessToken);
		localStorage.setItem('fc_refresh_token', refreshToken);
		
		// Store user info
		localStorage.setItem('fc_user', JSON.stringify(user));
		
		// Set business context if user has businesses
		if (user.businesses && user.businesses.length > 0) {
			const businessId = user.businesses[0].businessId;
			setBusinessContext(businessId);
		}
		
		return { accessToken, refreshToken, user };
	} catch (error: any) {
		console.error('Login error:', error.response?.data || error.message);
		throw new Error(error.response?.data?.message || 'Login failed');
	}
}

export async function logout() {
	try {
		const refreshToken = localStorage.getItem('fc_refresh_token');
		if (refreshToken) {
			await api.post('/api/auth/logout', { refreshToken });
		}
	} catch (error) {
		console.error('Logout error:', error);
	} finally {
		// Clear all auth data
		localStorage.removeItem('fc_token');
		localStorage.removeItem('fc_refresh_token');
		localStorage.removeItem('fc_user');
		localStorage.removeItem('fc_current_business_id');
	}
}

export async function refreshToken() {
	try {
		const refreshToken = localStorage.getItem('fc_refresh_token');
		if (!refreshToken) {
			throw new Error('No refresh token available');
		}
		
		const res = await api.post('/api/auth/refresh-token', { refreshToken });
		const { accessToken, refreshToken: newRefreshToken } = res.data;
  
		localStorage.setItem('fc_token', accessToken);
		localStorage.setItem('fc_refresh_token', newRefreshToken);
		
		return accessToken;
	} catch (error) {
		// If refresh fails, logout user
		await logout();
		throw error;
	}
}

// Business-specific API helpers
export async function getBusinessInfo(businessId?: string) {
	const targetBusinessId = businessId || getCurrentBusinessId();
	if (!targetBusinessId) throw new Error('No business ID available');
	
	const response = await api.get(`/api/business/${targetBusinessId}`);
	return response.data;
}

export async function updateBusinessSettings(settings: any, businessId?: string) {
	const targetBusinessId = businessId || getCurrentBusinessId();
	if (!targetBusinessId) throw new Error('No business ID available');
	
	const response = await api.put(`/api/business/${targetBusinessId}/settings`, settings);
	return response.data;
}

export default api;

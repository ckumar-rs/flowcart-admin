const TOKEN_KEY = 'fc_token';
const USER_KEY = 'fc_user';

export interface User {
	userId: string;
	email: string;
	firstName: string;
	lastName: string;
	role: string;
	businesses: Business[];
}

export interface Business {
	businessId: string;
	businessName: string;
	role: string;
	status: string;
}



export function getUser(): User | null {
	if (typeof window === 'undefined') return null;
	const userStr = localStorage.getItem(USER_KEY);
	if (!userStr) return null;
	try {
		return JSON.parse(userStr);
	} catch {
		return null;
	}
}

export function setUser(user: User) {
	if (typeof window === 'undefined') return;
	localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function isAuthenticated(): boolean {
	if (typeof window === 'undefined') return false;
	const token = localStorage.getItem(TOKEN_KEY);
	const user = getUser();
	return !!token && !!user;
}

export function logout() {
	if (typeof window === 'undefined') return;
	localStorage.removeItem(TOKEN_KEY);
	localStorage.removeItem(USER_KEY);
}

export function getCurrentBusiness(): Business | null {
	const user = getUser();
	if (!user || !user.businesses.length) return null;
	
	// Return the first active business
	return user.businesses.find(b => b.status === 'ACTIVE') || user.businesses[0] || null;
}

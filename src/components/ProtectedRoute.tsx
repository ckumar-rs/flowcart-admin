import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { ReactNode } from 'react';
import { getUser } from '@/lib/auth';

interface ProtectedRouteProps {
	children: ReactNode;
	requiredRole?: 'BUSINESS_ADMIN' | 'PLATFORM_OWNER';
}

export default function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
	const router = useRouter();
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const token = localStorage.getItem('fc_token');
		if (!token) {
			router.replace('/login');
			return;
		}

		// Check role-based access if required
		if (requiredRole) {
			const user = getUser();
			if (!user || user.role !== requiredRole) {
				// Redirect to appropriate page based on user role
				if (user?.role === 'PLATFORM_OWNER') {
					router.replace('/owner/businesses');
				} else {
					router.replace('/');
				}
				return;
			}
		}

		setLoading(false);
	}, [router, requiredRole]);

	if (loading) {
		return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
	}

	return <>{children}</>;
}

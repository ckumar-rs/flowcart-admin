import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { ToastProvider } from '@/components/ToastContainer';
import { CurrencyProvider } from '@/contexts/CurrencyContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import '@/styles/globals.css';

export default function App({ Component, pageProps }: AppProps) {
	const router = useRouter();
	const [isLoading, setIsLoading] = useState(false);
	const [isClient, setIsClient] = useState(false);
	
	// Don't apply Layout to login page
	const isLoginPage = router.pathname === '/login';
	
	// Handle route changes
	useEffect(() => {
		const handleStart = () => setIsLoading(true);
		const handleComplete = () => setIsLoading(false);
		
		router.events.on('routeChangeStart', handleStart);
		router.events.on('routeChangeComplete', handleComplete);
		router.events.on('routeChangeError', handleComplete);
		
		// Set client-side flag
		setIsClient(true);
		
		return () => {
			router.events.off('routeChangeStart', handleStart);
			router.events.off('routeChangeComplete', handleComplete);
			router.events.off('routeChangeError', handleComplete);
		};
	}, [router]);
	
	// Don't render anything until client-side hydration is complete
	if (!isClient) {
		return (
			<ErrorBoundary>
				<ToastProvider>
					<div className="min-h-screen bg-gray-50 flex items-center justify-center">
						<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
					</div>
				</ToastProvider>
			</ErrorBoundary>
		);
	}
	
	return (
		<ErrorBoundary>
			<CurrencyProvider>
				<ToastProvider>
					{isLoginPage ? (
						<Component {...pageProps} />
					) : (
						<Layout key={router.pathname}>
							{isLoading ? (
								<div className="flex items-center justify-center min-h-64">
									<div className="flex items-center space-x-2">
										<div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
										<span className="text-gray-600">Loading...</span>
									</div>
								</div>
							) : (
								<Component {...pageProps} />
							)}
						</Layout>
					)}
				</ToastProvider>
			</CurrencyProvider>
		</ErrorBoundary>
	);
}

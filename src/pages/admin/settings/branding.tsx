import Layout from '@/components/Layout';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function BrandingSettingsPage() {
	return (
		<ProtectedRoute>
				<h1 className="text-xl font-semibold mb-4">Branding</h1>
				<p className="text-sm text-gray-600 mb-6">Upload logo, set colors and appearance.</p>
				<div className="bg-white border rounded p-4">Coming soon</div>
		</ProtectedRoute>
	);
}



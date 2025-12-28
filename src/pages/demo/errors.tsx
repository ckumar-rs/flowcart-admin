import React from 'react';
import ErrorDemo from '@/components/ErrorDemo';
import ProtectedRoute from '@/components/ProtectedRoute';

const ErrorsDemoPage: React.FC = () => {
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              🚨 Global Error Handling Demo
            </h1>
            <p className="text-lg text-gray-600">
              Test the comprehensive error handling system with sweet notifications and user-friendly messages.
            </p>
          </div>

          <ErrorDemo />

          <div className="mt-12 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              🎯 Features Overview
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-blue-700 mb-3">✅ What's Included:</h3>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    React Error Boundary for component crashes
                  </li>
                  <li className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    Sweet toast notifications (Success, Error, Warning, Info)
                  </li>
                  <li className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    Automatic API error categorization
                  </li>
                  <li className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    Network error handling with retry options
                  </li>
                  <li className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    Validation error formatting
                  </li>
                  <li className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    Authentication error handling
                  </li>
                  <li className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    Smart error actions and suggestions
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-purple-700 mb-3">🔧 How to Use:</h3>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-center">
                    <span className="text-purple-500 mr-2">⚡</span>
                    Import useErrorHandler hook
                  </li>
                  <li className="flex items-center">
                    <span className="text-purple-500 mr-2">⚡</span>
                    Wrap API calls in try-catch
                  </li>
                  <li className="flex items-center">
                    <span className="text-purple-500 mr-2">⚡</span>
                    Call handleApiError(error) for automatic handling
                  </li>
                  <li className="flex items-center">
                    <span className="text-purple-500 mr-2">⚡</span>
                    Use showSuccess/Error/Warning/Info for manual messages
                  </li>
                  <li className="flex items-center">
                    <span className="text-purple-500 mr-2">⚡</span>
                    Error Boundary automatically catches React errors
                  </li>
                  <li className="flex items-center">
                    <span className="text-purple-500 mr-2">⚡</span>
                    Toast notifications appear in top-right corner
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-blue-800 mb-3">
              💡 Pro Tips:
            </h3>
            <ul className="space-y-2 text-blue-700">
              <li>• Error messages are automatically categorized by HTTP status codes</li>
              <li>• Network errors show retry options and helpful suggestions</li>
              <li>• Validation errors are formatted for better readability</li>
              <li>• Authentication errors automatically redirect to login</li>
              <li>• All errors are logged for debugging purposes</li>
              <li>• Toast notifications auto-dismiss after configurable durations</li>
            </ul>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default ErrorsDemoPage;

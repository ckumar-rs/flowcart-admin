import React from 'react';
import { useErrorHandler } from '../utils/errorHandler';

const ErrorDemo: React.FC = () => {
  const { 
    showSuccess, 
    showError, 
    showWarning, 
    showInfo,
    handleApiError,
    handleValidationError 
  } = useErrorHandler();

  const simulateApiError = () => {
    const mockError = {
      response: {
        status: 500,
        data: { message: 'Internal server error occurred' }
      },
      message: 'Request failed'
    };
    handleApiError(mockError);
  };

  const simulateValidationError = () => {
    const validationErrors = {
      email: ['Email is required', 'Email format is invalid'],
      password: ['Password must be at least 8 characters']
    };
    handleValidationError(validationErrors);
  };

  const simulateNetworkError = () => {
    const networkError = {
      code: 'NETWORK_ERROR',
      message: 'Failed to connect to server'
    };
    handleApiError(networkError);
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        🚨 Error Handling Demo
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Success Messages */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-green-700">✅ Success Messages</h3>
          <button
            onClick={() => showSuccess('Operation Successful!', 'Your data has been saved successfully.')}
            className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
          >
            Show Success Toast
          </button>
        </div>

        {/* Error Messages */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-red-700">❌ Error Messages</h3>
          <button
            onClick={() => showError('Something went wrong!', 'Please check your input and try again.')}
            className="w-full bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors"
          >
            Show Error Toast
          </button>
        </div>

        {/* Warning Messages */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-yellow-700">⚠️ Warning Messages</h3>
          <button
            onClick={() => showWarning('Please be careful!', 'This action cannot be undone.')}
            className="w-full bg-yellow-600 text-white py-2 px-4 rounded-lg hover:bg-yellow-700 transition-colors"
          >
            Show Warning Toast
          </button>
        </div>

        {/* Info Messages */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-blue-700">ℹ️ Info Messages</h3>
          <button
            onClick={() => showInfo('Did you know?', 'You can customize these messages in the settings.')}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Show Info Toast
          </button>
        </div>

        {/* API Error Simulation */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-purple-700">🔌 API Error Simulation</h3>
          <button
            onClick={simulateApiError}
            className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors"
          >
            Simulate API Error
          </button>
        </div>

        {/* Validation Error Simulation */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-orange-700">📝 Validation Error Simulation</h3>
          <button
            onClick={simulateValidationError}
            className="w-full bg-orange-600 text-white py-2 px-4 rounded-lg hover:bg-orange-700 transition-colors"
          >
            Simulate Validation Error
          </button>
        </div>

        {/* Network Error Simulation */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-gray-700">🌐 Network Error Simulation</h3>
          <button
            onClick={simulateNetworkError}
            className="w-full bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors"
          >
            Simulate Network Error
          </button>
        </div>

        {/* React Error Simulation */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-pink-700">⚛️ React Error Simulation</h3>
          <button
            onClick={() => {
              throw new Error('This is a simulated React error to test the Error Boundary!');
            }}
            className="w-full bg-pink-600 text-white py-2 px-4 rounded-lg hover:bg-pink-700 transition-colors"
          >
            Simulate React Error
          </button>
        </div>
      </div>

      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-800 mb-3">🎯 How to Use in Your Components:</h3>
        <pre className="text-sm text-gray-700 bg-white p-3 rounded border overflow-x-auto">
{`import { useErrorHandler } from '@/utils/errorHandler';

const MyComponent = () => {
  const { showSuccess, showError, handleApiError } = useErrorHandler();

  const handleSubmit = async () => {
    try {
      const response = await api.post('/endpoint', data);
      showSuccess('Success!', 'Data saved successfully.');
    } catch (error) {
      handleApiError(error); // Automatically shows sweet error message
    }
  };

  return (
    // Your component JSX
  );
};`}
        </pre>
      </div>
    </div>
  );
};

export default ErrorDemo;

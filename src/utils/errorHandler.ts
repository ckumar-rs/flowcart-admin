import { useToast } from '../components/ToastContainer';

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: any;
}

export class FlowCartError extends Error {
  public status?: number;
  public code?: string;
  public details?: any;

  constructor(message: string, status?: number, code?: string, details?: any) {
    super(message);
    this.name = 'FlowCartError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const getErrorMessage = (error: any): string => {
  if (error instanceof FlowCartError) {
    return error.message;
  }

  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.message) {
    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
};

export const getErrorTitle = (error: any): string => {
  if (error instanceof FlowCartError) {
    switch (error.status) {
      case 400:
        return 'Invalid Request';
      case 401:
        return 'Authentication Required';
      case 403:
        return 'Access Denied';
      case 404:
        return 'Not Found';
      case 422:
        return 'Validation Error';
      case 429:
        return 'Too Many Requests';
      case 500:
        return 'Server Error';
      case 502:
        return 'Bad Gateway';
      case 503:
        return 'Service Unavailable';
      default:
        return 'Error';
    }
  }

  if (error.response?.status) {
    switch (error.response.status) {
      case 400:
        return 'Invalid Request';
      case 401:
        return 'Authentication Required';
      case 403:
        return 'Access Denied';
      case 404:
        return 'Not Found';
      case 422:
        return 'Validation Error';
      case 429:
        return 'Too Many Requests';
      case 500:
        return 'Server Error';
      case 502:
        return 'Bad Gateway';
      case 503:
        return 'Service Unavailable';
      default:
        return 'Error';
    }
  }

  if (error.code === 'NETWORK_ERROR') {
    return 'Network Error';
  }

  if (error.code === 'TIMEOUT') {
    return 'Request Timeout';
  }

  return 'Error';
};

export const getErrorAction = (error: any): { label: string; onClick: () => void } | undefined => {
  if (error instanceof FlowCartError) {
    switch (error.status) {
      case 401:
        return {
          label: 'Sign In Again',
          onClick: () => {
            // Redirect to login
            window.location.href = '/login';
          }
        };
      case 403:
        return {
          label: 'Request Access',
          onClick: () => {
            // Open support ticket or contact admin
            window.open('mailto:support@flowcart.com?subject=Access Request', '_blank');
          }
        };
      case 429:
        return {
          label: 'Wait & Retry',
          onClick: () => {
            // Wait 1 minute and retry
            setTimeout(() => window.location.reload(), 60000);
          }
        };
      case 500:
      case 502:
      case 503:
        return {
          label: 'Try Again',
          onClick: () => {
            window.location.reload();
          }
        };
    }
  }

  if (error.code === 'NETWORK_ERROR') {
    return {
      label: 'Check Connection',
      onClick: () => {
        // Show network status or retry
        window.location.reload();
      }
    };
  }

  return undefined;
};

export const handleApiError = (error: any, showToast: any) => {
  const title = getErrorTitle(error);
  const message = getErrorMessage(error);
  const action = getErrorAction(error);

  showToast({
    type: 'error',
    title,
    message,
    duration: 8000,
    action
  });

  // Log error for debugging
  console.error('API Error:', {
    title,
    message,
    error,
    timestamp: new Date().toISOString()
  });
};

export const handleNetworkError = (error: any, showToast: any) => {
  if (error.code === 'NETWORK_ERROR') {
    showToast({
      type: 'error',
      title: 'Network Error',
      message: 'Unable to connect to the server. Please check your internet connection and try again.',
      duration: 0, // Don't auto-dismiss
      action: {
        label: 'Retry',
        onClick: () => window.location.reload()
      }
    });
  } else if (error.code === 'TIMEOUT') {
    showToast({
      type: 'warning',
      title: 'Request Timeout',
      message: 'The request took too long to complete. Please try again.',
      duration: 6000,
      action: {
        label: 'Retry',
        onClick: () => window.location.reload()
      }
    });
  }
};

export const handleValidationError = (errors: any, showToast: any) => {
  const errorMessages = Object.values(errors).flat();
  const message = errorMessages.length > 0 
    ? errorMessages.join(', ')
    : 'Please check your input and try again.';

  showToast({
    type: 'warning',
    title: 'Validation Error',
    message,
    duration: 6000
  });
};

export const handleAuthError = (error: any, showToast: any) => {
  showToast({
    type: 'error',
    title: 'Authentication Required',
    message: 'Your session has expired. Please sign in again.',
    duration: 0,
    action: {
      label: 'Sign In',
      onClick: () => {
        window.location.href = '/login';
      }
    }
  });
};

// Hook for using error handling in components
export const useErrorHandler = () => {
  const toast = useToast();

  return {
    handleApiError: (error: any) => handleApiError(error, toast.showToast),
    handleNetworkError: (error: any) => handleNetworkError(error, toast.showToast),
    handleValidationError: (errors: any) => handleValidationError(errors, toast.showToast),
    handleAuthError: (error: any) => handleAuthError(error, toast.showToast),
    showError: toast.showError,
    showWarning: toast.showWarning,
    showInfo: toast.showInfo,
    showSuccess: toast.showSuccess
  };
};

import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '../../../lib/api';

interface CustomerFeedback {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  rating: number;
  title: string;
  comment: string;
  category: string;
  status: string;
  orderId?: string;
  orderNumber: string;
  createdAt: string;
  respondedAt?: string;
  response: string;
  respondedBy: string;
}

interface FeedbackStats {
  totalReviews: number;
  averageRating: number;
  ratingDistribution: { [key: number]: number };
  categoryBreakdown: { [key: string]: number };
  recentReviews: number;
  pendingResponses: number;
}

const CustomerFeedbackPage: React.FC = () => {
  const [feedbacks, setFeedbacks] = useState<CustomerFeedback[]>([]);
  const [stats, setStats] = useState<FeedbackStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'reviews' | 'responses'>('overview');
  const [selectedFeedback, setSelectedFeedback] = useState<CustomerFeedback | null>(null);
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    rating: '',
    category: '',
    status: '',
    dateFrom: '',
    dateTo: '',
  });



  useEffect(() => {
    loadFeedbackData();
  }, []);

  const loadFeedbackData = async () => {
    try {
      setLoading(true);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        console.error('No business context available');
        setFeedbacks([]);
        setStats(null);
        return;
      }

      const [feedbacksRes, statsRes] = await Promise.all([
        api.get(`/api/admin/customers/feedback?businessId=${context.businessId}`),
        api.get(`/api/admin/customers/feedback/stats?businessId=${context.businessId}`)
      ]);
      
      console.log('Feedback API responses:', { feedbacks: feedbacksRes.data, stats: statsRes.data });
      
      // Transform backend data to frontend format
      const transformedFeedbacks = (feedbacksRes.data || []).map((feedback: any) => ({
        id: feedback.id,
        customerId: feedback.customerId,
        customerName: feedback.customerName,
        customerEmail: feedback.customerEmail,
        rating: feedback.rating,
        title: feedback.title || 'Review',
        comment: feedback.comment,
        category: feedback.category || 'GENERAL',
        status: feedback.status,
        orderId: feedback.orderId,
        orderNumber: feedback.orderNumber,
        createdAt: feedback.createdAt,
        respondedAt: feedback.respondedAt,
        response: feedback.response,
        respondedBy: feedback.respondedBy
      }));

      // Transform stats data
      const transformedStats = statsRes.data ? {
        totalReviews: statsRes.data.totalReviews,
        averageRating: statsRes.data.averageRating,
        ratingDistribution: statsRes.data.ratingDistribution.reduce((acc: any, item: any) => {
          acc[item.rating] = item.count;
          return acc;
        }, {}),
        categoryBreakdown: statsRes.data.categoryStats.reduce((acc: any, item: any) => {
          acc[item.category.toLowerCase()] = item.reviewCount;
          return acc;
        }, {}),
        recentReviews: statsRes.data.totalReviews, // Using total as recent for now
        pendingResponses: statsRes.data.pendingReviews || 0
      } : null;
      
      setFeedbacks(transformedFeedbacks);
      setStats(transformedStats);
    } catch (err) {
      console.error('Error loading feedback data:', err);
      setFeedbacks([]);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (feedbackId: string, status: string) => {
    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      await api.put(`/api/admin/customers/feedback/${feedbackId}?businessId=${context.businessId}`, { 
        status,
        response: '' // Empty response for status change only
      });
      setSuccess('Feedback status updated successfully');
      loadFeedbackData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update feedback status');
    }
  };

  const handleResponse = async () => {
    if (!selectedFeedback || !responseText.trim()) {
      setError('Please enter a response');
      return;
    }

    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      await api.put(`/api/admin/customers/feedback/${selectedFeedback.id}?businessId=${context.businessId}`, {
        status: 'RESPONDED',
        response: responseText
      });
      setSuccess('Response sent successfully');
      setShowResponseModal(false);
      setSelectedFeedback(null);
      setResponseText('');
      loadFeedbackData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send response');
    }
  };

  const handleExportReviews = async () => {
    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      const response = await api.get(`/api/admin/customers/feedback/export?businessId=${context.businessId}&format=csv`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `customer-feedback-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setSuccess('Reviews exported successfully');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to export reviews');
    }
  };

  const handleGenerateReport = async () => {
    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      const response = await api.post(`/api/admin/customers/feedback/report?businessId=${context.businessId}`, {
        reportType: 'feedback_summary',
        dateRange: 'last_30_days'
      });

      setSuccess('Report generated successfully');
      // You could open the report in a new tab or download it
      if (response.data.reportUrl) {
        window.open(response.data.reportUrl, '_blank');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to generate report');
    }
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4) return 'text-green-600';
    if (rating >= 3) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'text-green-600 bg-green-100';
      case 'HIDDEN': return 'text-yellow-600 bg-yellow-100';
      case 'DELETED': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category.toUpperCase()) {
      case 'PRODUCT': return 'text-blue-600 bg-blue-100';
      case 'SERVICE': return 'text-green-600 bg-green-100';
      case 'DELIVERY': return 'text-purple-600 bg-purple-100';
      case 'GENERAL': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <svg
        key={i}
        className={`w-4 h-4 ${i < rating ? 'text-yellow-400' : 'text-gray-300'}`}
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Customer Feedback Management</h1>
        <div className="flex space-x-2">
          <button 
            onClick={handleExportReviews}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Export Reviews
          </button>
          <button 
            onClick={handleGenerateReport}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Generate Report
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Overview' },
            { id: 'reviews', name: 'Reviews' },
            { id: 'responses', name: 'Responses' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && stats && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Reviews</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalReviews}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Average Rating</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.averageRating.toFixed(1)}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Recent Reviews</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.recentReviews}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="p-2 bg-red-100 rounded-lg">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Pending Responses</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.pendingResponses}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Rating Distribution */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Rating Distribution</h3>
            <div className="space-y-3">
              {[5, 4, 3, 2, 1].map((rating) => (
                <div key={rating} className="flex items-center">
                  <div className="flex items-center w-16">
                    <span className="text-sm font-medium text-gray-500">{rating}</span>
                    <svg className="w-4 h-4 text-yellow-400 ml-1" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  </div>
                  <div className="flex-1 mx-4">
                    <div className="bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-yellow-400 h-2 rounded-full"
                        style={{ width: `${(stats.ratingDistribution[rating] / stats.totalReviews) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="w-12 text-right">
                    <span className="text-sm font-medium text-gray-500">{stats.ratingDistribution[rating]}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Category Breakdown</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(stats.categoryBreakdown).map(([category, count]) => (
                <div key={category} className="text-center">
                  <div className="text-2xl font-semibold text-gray-900">{count}</div>
                  <div className="text-sm text-gray-500 capitalize">{category}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reviews Tab */}
      {activeTab === 'reviews' && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Customer Reviews</h2>
              <div className="flex space-x-2">
                <input
                  type="text"
                  placeholder="Search reviews..."
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  className="border rounded-lg px-3 py-2"
                />
                <select
                  value={filters.rating}
                  onChange={(e) => setFilters({...filters, rating: e.target.value})}
                  className="border rounded-lg px-3 py-2"
                >
                  <option value="">All Ratings</option>
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                  <option value="2">2 Stars</option>
                  <option value="1">1 Star</option>
                </select>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({...filters, status: e.target.value})}
                  className="border rounded-lg px-3 py-2"
                >
                  <option value="">All Status</option>
                  <option value="ACTIVE">Active</option>
                  <option value="HIDDEN">Hidden</option>
                  <option value="DELETED">Deleted</option>
                </select>
              </div>
            </div>
            <div className="space-y-4">
              {feedbacks
                .filter(feedback => 
                  !filters.search || 
                  feedback.title.toLowerCase().includes(filters.search.toLowerCase()) ||
                  feedback.customerName.toLowerCase().includes(filters.search.toLowerCase())
                )
                .filter(feedback => !filters.rating || feedback.rating === parseInt(filters.rating))
                .filter(feedback => !filters.status || feedback.status === filters.status)
                .map((feedback) => (
                <div key={feedback.id} className="border rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{feedback.title}</h3>
                        <div className="flex items-center">
                          {renderStars(feedback.rating)}
                          <span className={`ml-2 text-sm font-medium ${getRatingColor(feedback.rating)}`}>
                            {feedback.rating}/5
                          </span>
                        </div>
                      </div>
                      <p className="text-gray-600">{feedback.comment}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(feedback.status)}`}>
                        {feedback.status}
                      </span>
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getCategoryColor(feedback.category)}`}>
                        {feedback.category}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center text-sm text-gray-500">
                    <div className="flex items-center space-x-4">
                      <span>By {feedback.customerName}</span>
                      <span>{new Date(feedback.createdAt).toLocaleDateString()}</span>
                      {feedback.orderNumber && (
                        <span>Order: {feedback.orderNumber}</span>
                      )}
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="flex space-x-2">
                        <select
                          value={feedback.status}
                          onChange={(e) => handleStatusChange(feedback.id, e.target.value)}
                          className="border rounded px-2 py-1 text-xs"
                        >
                          <option value="ACTIVE">Active</option>
                          <option value="HIDDEN">Hidden</option>
                          <option value="DELETED">Deleted</option>
                        </select>
                        {feedback.status === 'ACTIVE' && (
                          <button
                            onClick={() => {
                              setSelectedFeedback(feedback);
                              setShowResponseModal(true);
                            }}
                            className="text-blue-600 hover:text-blue-900 text-xs"
                          >
                            Respond
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {feedback.response && (
                    <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm font-medium text-gray-700 mb-1">Response:</p>
                      <p className="text-sm text-gray-600">{feedback.response}</p>
                      {feedback.respondedAt && (
                        <p className="text-xs text-gray-500 mt-2">
                          {new Date(feedback.respondedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Responses Tab */}
      {activeTab === 'responses' && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Pending Responses</h2>
            <div className="space-y-4">
              {feedbacks
                .filter(feedback => feedback.status === 'ACTIVE')
                .map((feedback) => (
                <div key={feedback.id} className="border rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{feedback.title}</h3>
                        <div className="flex items-center">
                          {renderStars(feedback.rating)}
                        </div>
                      </div>
                      <p className="text-gray-600">{feedback.comment}</p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedFeedback(feedback);
                        setShowResponseModal(true);
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Respond
                    </button>
                  </div>
                  <div className="text-sm text-gray-500">
                    By {feedback.customerName} • {new Date(feedback.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Response Modal */}
      {showResponseModal && selectedFeedback && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Respond to Review</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
                <div className="text-sm text-gray-900">{selectedFeedback.customerName}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Review</label>
                <div className="text-sm text-gray-900">{selectedFeedback.comment}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Response *</label>
                <textarea
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  className="mt-1 block w-full border rounded-md px-3 py-2"
                  rows={4}
                  placeholder="Enter your response..."
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowResponseModal(false);
                  setSelectedFeedback(null);
                  setResponseText('');
                }}
                className="px-4 py-2 border rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleResponse}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Send Response
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}
    </div>
  );
};

export default CustomerFeedbackPage;

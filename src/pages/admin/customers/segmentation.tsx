import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '../../../lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

interface CustomerSegment {
  id: string;
  name: string;
  description: string;
  criteria: string;
  customerCount: number;
  totalRevenue: number;
  averageOrderValue: number;
  isActive: boolean;
  createdAt: string;
  lastUpdated: string;
}

interface SegmentationRule {
  id: string;
  name: string;
  description: string;
  field: string;
  operator: string;
  value: string;
  logicalOperator: string;
  isActive: boolean;
  createdAt: string;
}

interface CustomerAnalytics {
  totalCustomers: number;
  newCustomers: number;
  repeatCustomers: number;
  customerRetentionRate: number;
  customerLifetimeValue: number;
  customerGrowth: number;
  topCustomers: TopCustomer[];
  customerSegments: CustomerSegment[];
}

interface TopCustomer {
  customerId: string;
  customerName: string;
  totalSpent: number;
  orderCount: number;
  lastOrderDate: string;
}

const CustomerSegmentation: React.FC = () => {
  const [segments, setSegments] = useState<CustomerSegment[]>([]);
  const [rules, setRules] = useState<SegmentationRule[]>([]);
  const [analytics, setAnalytics] = useState<CustomerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSegment, setSelectedSegment] = useState<CustomerSegment | null>(null);
  const { format } = useCurrencyFormatter();
  const [showCreateSegment, setShowCreateSegment] = useState(false);
  const [showCreateRule, setShowCreateRule] = useState(false);
  const [showSegmentDetails, setShowSegmentDetails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [newSegment, setNewSegment] = useState({
    name: '',
    description: '',
    criteria: ''
  });
  const [newRule, setNewRule] = useState({
    name: '',
    description: '',
    field: '',
    operator: '',
    value: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        console.error('No business context available');
        setSegments([]);
        setRules([]);
        setAnalytics(null);
        return;
      }

      const [segmentsRes, rulesRes, analyticsRes] = await Promise.all([
        api.get(`/api/admin/customers/segmentation/segments?businessId=${context.businessId}`),
        api.get(`/api/admin/customers/segmentation/rules?businessId=${context.businessId}`),
        api.get(`/api/admin/customers/segmentation/analytics?businessId=${context.businessId}`)
      ]);
      
      console.log('Segmentation API responses:', { segments: segmentsRes.data, rules: rulesRes.data, analytics: analyticsRes.data });
      
      // Transform backend data to frontend format
      const transformedSegments = (segmentsRes.data || []).map((segment: any) => ({
        id: segment.id,
        name: segment.name,
        description: segment.description,
        criteria: segment.criteria,
        customerCount: segment.customerCount || 0,
        totalRevenue: segment.totalRevenue || 0,
        averageOrderValue: segment.averageOrderValue || 0,
        isActive: segment.isActive !== false, // Default to true if not specified
        createdAt: segment.createdAt,
        lastUpdated: segment.lastUpdated || segment.createdAt
      }));

      const transformedRules = (rulesRes.data || []).map((rule: any) => ({
        id: rule.id,
        name: rule.name,
        description: rule.description,
        field: rule.field,
        operator: rule.operator,
        value: rule.value,
        logicalOperator: rule.logicalOperator,
        isActive: rule.isActive !== false,
        createdAt: rule.createdAt
      }));

      const transformedAnalytics = analyticsRes.data ? {
        totalCustomers: analyticsRes.data.totalCustomers || 0,
        newCustomers: analyticsRes.data.newCustomers || 0,
        repeatCustomers: analyticsRes.data.repeatCustomers || 0,
        customerRetentionRate: analyticsRes.data.customerRetentionRate || 0,
        customerLifetimeValue: analyticsRes.data.customerLifetimeValue || 0,
        customerGrowth: analyticsRes.data.customerGrowth || 0,
        topCustomers: analyticsRes.data.topCustomers || [],
        customerSegments: analyticsRes.data.customerSegments || []
      } : null;
      
      setSegments(transformedSegments);
      setRules(transformedRules);
      setAnalytics(transformedAnalytics);
    } catch (error: any) {
      console.error('Error loading segmentation data:', error);
      setError('Failed to load segmentation data. Please try again.');
      setSegments([]);
      setRules([]);
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  };

  const createSegment = async () => {
    try {
      setError(null);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      const response = await api.post(`/api/admin/customers/segmentation/segments?businessId=${context.businessId}`, newSegment);
      setSegments([...segments, response.data]);
      setShowCreateSegment(false);
      setNewSegment({ name: '', description: '', criteria: '' });
      setSuccess('Segment created successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error creating segment:', error);
      setError('Failed to create segment. Please try again.');
    }
  };

  const createRule = async () => {
    try {
      setError(null);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      const response = await api.post(`/api/admin/customers/segmentation/rules?businessId=${context.businessId}`, newRule);
      setRules([...rules, response.data]);
      setShowCreateRule(false);
      setNewRule({ name: '', description: '', field: '', operator: '', value: '' });
      setSuccess('Rule created successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error creating rule:', error);
      setError('Failed to create rule. Please try again.');
    }
  };

  const toggleSegmentStatus = async (segmentId: string) => {
    try {
      setError(null);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      const currentSegment = segments.find(s => s.id === segmentId);
      if (!currentSegment) {
        setError('Segment not found');
        return;
      }

      // Update the segment with the new status
      await api.put(`/api/admin/customers/segmentation/segments/${segmentId}?businessId=${context.businessId}`, {
        name: currentSegment.name,
        description: currentSegment.description,
        criteria: currentSegment.criteria,
        isActive: !currentSegment.isActive
      });

      // Update local state
      setSegments(segments.map(s => 
        s.id === segmentId ? { ...s, isActive: !s.isActive } : s
      ));

      setSuccess(`Segment ${!currentSegment.isActive ? 'activated' : 'deactivated'} successfully!`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error toggling segment status:', error);
      setError('Failed to update segment status. Please try again.');
    }
  };

  const handleViewDetails = (segment: CustomerSegment) => {
    setSelectedSegment(segment);
    setShowSegmentDetails(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customer Segmentation</h1>
          <p className="text-gray-600">Analyze and segment your customers for targeted marketing</p>
        </div>
        <div className="space-x-3">
          <button
            onClick={() => setShowCreateRule(true)}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Create Rule
          </button>
          <button
            onClick={() => setShowCreateSegment(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Create Segment
          </button>
        </div>
      </div>

      {/* Error and Success Messages */}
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

      {/* Analytics Overview */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Customers</h3>
            <p className="text-2xl font-bold text-gray-900">{analytics.totalCustomers}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">New Customers</h3>
            <p className="text-2xl font-bold text-green-600">{analytics.newCustomers}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Repeat Customers</h3>
            <p className="text-2xl font-bold text-blue-600">{analytics.repeatCustomers}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Retention Rate</h3>
            <p className="text-2xl font-bold text-purple-600">{analytics.customerRetentionRate.toFixed(1)}%</p>
          </div>
        </div>
      )}

      {/* Segments */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Customer Segments</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Segment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customers
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Spent
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Avg. Order Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {segments.map((segment) => (
                <tr key={segment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{segment.name}</div>
                      <div className="text-sm text-gray-500">{segment.description}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {segment.customerCount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${segment.totalRevenue.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {format(segment.averageOrderValue)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        segment.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {segment.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => toggleSegmentStatus(segment.id)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      {segment.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleViewDetails(segment)}
                      className="text-gray-600 hover:text-gray-900"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Segmentation Rules */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Segmentation Rules</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rule Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Field
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Operator
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {rule.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {rule.field}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {rule.operator}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {rule.value}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        rule.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {rule.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Segment Details Modal */}
      {showSegmentDetails && selectedSegment && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Segment Details</h3>
                <button
                  onClick={() => setShowSegmentDetails(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedSegment.name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedSegment.description}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Criteria</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedSegment.criteria}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Customer Count</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedSegment.customerCount}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Total Revenue</label>
                  <p className="mt-1 text-sm text-gray-900">${selectedSegment.totalRevenue.toLocaleString()}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Average Order Value</label>
                  <p className="mt-1 text-sm text-gray-900">{format(selectedSegment.averageOrderValue)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      selectedSegment.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {selectedSegment.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Created</label>
                  <p className="mt-1 text-sm text-gray-900">{new Date(selectedSegment.createdAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Last Updated</label>
                  <p className="mt-1 text-sm text-gray-900">{new Date(selectedSegment.lastUpdated).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex justify-end mt-6">
                <button
                  onClick={() => setShowSegmentDetails(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Segment Modal */}
      {showCreateSegment && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Segment</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <input
                    type="text"
                    value={newSegment.name}
                    onChange={(e) => setNewSegment({...newSegment, name: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    value={newSegment.description}
                    onChange={(e) => setNewSegment({...newSegment, description: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Criteria</label>
                  <input
                    type="text"
                    value={newSegment.criteria}
                    onChange={(e) => setNewSegment({...newSegment, criteria: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    placeholder="e.g., total_spent > 1000"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateSegment(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={createSegment}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Rule Modal */}
      {showCreateRule && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Rule</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Rule Name</label>
                  <input
                    type="text"
                    value={newRule.name}
                    onChange={(e) => setNewRule({...newRule, name: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Field</label>
                  <select
                    value={newRule.field}
                    onChange={(e) => setNewRule({...newRule, field: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="">Select Field</option>
                    <option value="total_spent">Total Spent</option>
                    <option value="order_count">Order Count</option>
                    <option value="last_purchase">Last Purchase</option>
                    <option value="created_at">Created Date</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Operator</label>
                  <select
                    value={newRule.operator}
                    onChange={(e) => setNewRule({...newRule, operator: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="">Select Operator</option>
                    <option value=">">Greater Than</option>
                    <option value="<">Less Than</option>
                    <option value="=">Equals</option>
                    <option value="!=">Not Equals</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Value</label>
                  <input
                    type="text"
                    value={newRule.value}
                    onChange={(e) => setNewRule({...newRule, value: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateRule(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={createRule}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerSegmentation;

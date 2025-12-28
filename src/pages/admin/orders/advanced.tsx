import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '../../../lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  variant?: string;
}

interface RefundRequest {
  id: string;
  orderId: string;
  amount: number;
  reason: string;
  method: 'refund' | 'exchange' | 'store_credit';
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  requestedAt: string;
  processedAt?: string;
  notes?: string;
}

interface Order {
  orderId: string;
  orderNumber: string;
  businessId: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  orderStatus: string;
  paymentStatus: string;
  orderType: string;
  totalAmount: number;
  taxAmount: number;
  discountAmount: number;
  deliveryFee: number;
  deliveryAddress?: string;
  specialInstructions?: string;
  estimatedReadyTime?: string;
  actualReadyTime?: string;
  pickupTime?: string;
  deliveryTime?: string;
  createdAt: string;
  updatedAt?: string;
  orderItems: OrderItem[];
  payments: any[];
  currency: string;
}

const AdvancedOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { format } = useCurrencyFormatter();
  const [refundRequest, setRefundRequest] = useState<Partial<RefundRequest>>({});
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    paymentStatus: '',
    dateFrom: '',
    dateTo: '',
  });
  const [sortBy, setSortBy] = useState<'createdAt' | 'totalAmount' | 'orderStatus'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

 

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [orders, filters, sortBy, sortOrder]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        console.error('No business context available');
        setOrders([]);
        return;
      }
      
      const response = await api.get(`/api/order?businessId=${context.businessId}`);
      console.log('Orders API response:', response.data);
      
      // The response.data is the OrderListDto, so we access .orders from it
      const orderList = response.data as any;
      setOrders(orderList?.orders || []);
    } catch (err) {
      console.error('Error loading orders:', err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...orders];

    // Search filter
    if (filters.search) {
      filtered = filtered.filter(order =>
        order.orderNumber.toLowerCase().includes(filters.search.toLowerCase()) ||
        order.customerName.toLowerCase().includes(filters.search.toLowerCase()) ||
        (order.customerEmail && order.customerEmail.toLowerCase().includes(filters.search.toLowerCase()))
      );
    }

    // Status filter
    if (filters.status) {
      filtered = filtered.filter(order => order.orderStatus === filters.status);
    }

    // Payment status filter
    if (filters.paymentStatus) {
      filtered = filtered.filter(order => order.paymentStatus === filters.paymentStatus);
    }

    // Date range filter
    if (filters.dateFrom) {
      filtered = filtered.filter(order => new Date(order.createdAt) >= new Date(filters.dateFrom));
    }
    if (filters.dateTo) {
      filtered = filtered.filter(order => new Date(order.createdAt) <= new Date(filters.dateTo));
    }

    // Sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy];
      let bValue: any = b[sortBy];

      if (sortBy === 'createdAt') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredOrders(filtered);
  };

  const handleRefund = async () => {
    if (!selectedOrder || !refundRequest.amount || !refundRequest.reason) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }
      
      const response = await api.post(`/api/order/${selectedOrder.orderId}/refund?businessId=${context.businessId}`, refundRequest);
      setSuccess('Refund request submitted successfully');
      setShowRefundModal(false);
      setRefundRequest({});
      setSelectedOrder(null);
      loadOrders(); // Reload orders to get updated status
    } catch (err) {
      setError('Failed to submit refund request');
    }
  };

  const handleBulkAction = async (action: string) => {
    if (selectedOrders.length === 0) {
      setError('Please select orders to perform bulk action');
      return;
    }

    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }
      
      await api.post(`/api/order/bulk-action?businessId=${context.businessId}`, {
        orderIds: selectedOrders,
        action: action
      });
      setSuccess(`Bulk ${action} completed successfully`);
      setSelectedOrders([]);
      loadOrders();
    } catch (err) {
      setError(`Failed to perform bulk ${action}`);
    }
  };

  const exportOrders = async (format: 'csv' | 'excel') => {
    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }
      
      const response = await api.get(`/api/order/export?businessId=${context.businessId}&format=${format}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `orders-export.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      setSuccess(`Orders exported successfully as ${format.toUpperCase()}`);
    } catch (err) {
      setError(`Failed to export orders as ${format.toUpperCase()}`);
    }
  };

  const selectAllOrders = () => {
    if (selectedOrders.length === paginatedOrders.length) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(paginatedOrders.map(order => order.orderId));
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'text-green-600 bg-green-100';
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'failed': return 'text-red-600 bg-red-100';
      case 'refunded': return 'text-blue-600 bg-blue-100';
      case 'partially_refunded': return 'text-orange-600 bg-orange-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  // Pagination
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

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
        <h1 className="text-2xl font-bold text-gray-900">Advanced Order Management</h1>
        <div className="flex space-x-2">
          <button
            onClick={() => exportOrders('csv')}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Export CSV
          </button>
          <button
            onClick={() => exportOrders('excel')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Export Excel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <input
            type="text"
            placeholder="Search orders..."
            value={filters.search}
            onChange={(e) => setFilters({...filters, search: e.target.value})}
            className="border rounded-lg px-3 py-2"
          />
          <select
            value={filters.status}
            onChange={(e) => setFilters({...filters, status: e.target.value})}
            className="border rounded-lg px-3 py-2"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="ready">Ready</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="refunded">Refunded</option>
          </select>
          <select
            value={filters.paymentStatus}
            onChange={(e) => setFilters({...filters, paymentStatus: e.target.value})}
            className="border rounded-lg px-3 py-2"
          >
            <option value="">All Payment Statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
            <option value="partially_refunded">Partially Refunded</option>
          </select>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters({...filters, dateFrom: e.target.value})}
            className="border rounded-lg px-3 py-2"
          />
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters({...filters, dateTo: e.target.value})}
            className="border rounded-lg px-3 py-2"
          />
          <button
            onClick={() => setFilters({search: '', status: '', paymentStatus: '', dateFrom: '', dateTo: ''})}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedOrders.length > 0 && (
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-blue-800">
              {selectedOrders.length} order(s) selected
            </span>
            <div className="flex space-x-2">
              <button
                onClick={() => handleBulkAction('confirm')}
                className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Confirm Selected
              </button>
              <button
                onClick={() => handleBulkAction('ship')}
                className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Mark as Shipped
              </button>
              <button
                onClick={() => handleBulkAction('cancel')}
                className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
              >
                Cancel Selected
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedOrders.length === paginatedOrders.length && paginatedOrders.length > 0}
                    onChange={selectAllOrders}
                    className="rounded"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
                             {paginatedOrders.map((order) => (
                 <tr key={order.orderId} className="hover:bg-gray-50">
                   <td className="px-6 py-4 whitespace-nowrap">
                     <input
                       type="checkbox"
                       checked={selectedOrders.includes(order.orderId)}
                       onChange={(e) => {
                         if (e.target.checked) {
                           setSelectedOrders([...selectedOrders, order.orderId]);
                         } else {
                           setSelectedOrders(selectedOrders.filter(id => id !== order.orderId));
                         }
                       }}
                       className="rounded"
                     />
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap">
                     <div>
                       <div className="text-sm font-medium text-gray-900">{order.orderNumber}</div>
                       <div className="text-sm text-gray-500">{order.orderItems.length} items</div>
                     </div>
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap">
                     <div>
                       <div className="text-sm font-medium text-gray-900">{order.customerName}</div>
                       <div className="text-sm text-gray-500">{order.customerEmail}</div>
                     </div>
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap">
                     <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                       order.orderStatus === 'completed' ? 'bg-green-100 text-green-800' :
                       order.orderStatus === 'cancelled' ? 'bg-red-100 text-red-800' :
                       order.orderStatus === 'refunded' ? 'bg-blue-100 text-blue-800' :
                       'bg-yellow-100 text-yellow-800'
                     }`}>
                       {order.orderStatus}
                     </span>
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap">
                     <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPaymentStatusColor(order.paymentStatus)}`}>
                       {order.paymentStatus}
                     </span>
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                     {format(order.totalAmount)}
                   </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => {
                          setSelectedOrder(order);
                          setShowRefundModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Refund
                      </button>
                      <button className="text-green-600 hover:text-green-900">
                        View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-700">
          Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredOrders.length)} of {filteredOrders.length} results
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`px-3 py-1 border rounded ${
                currentPage === page ? 'bg-blue-600 text-white' : ''
              }`}
            >
              {page}
            </button>
          ))}
          <button
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {/* Refund Modal */}
      {showRefundModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Process Refund</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Order</label>
                <div className="text-sm text-gray-900">{selectedOrder.orderNumber}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Customer</label>
                <div className="text-sm text-gray-900">{selectedOrder.customerName}</div>
              </div>
                             <div>
                 <label className="block text-sm font-medium text-gray-700">Original Amount</label>
                 <div className="text-sm text-gray-900">{format(selectedOrder.totalAmount)}</div>
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700">Refund Amount *</label>
                 <input
                   type="number"
                   step="0.01"
                   max={selectedOrder.totalAmount}
                  value={refundRequest.amount || ''}
                  onChange={(e) => setRefundRequest({...refundRequest, amount: parseFloat(e.target.value)})}
                  className="mt-1 block w-full border rounded-md px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Refund Method *</label>
                <select
                  value={refundRequest.method || ''}
                  onChange={(e) => setRefundRequest({...refundRequest, method: e.target.value as any})}
                  className="mt-1 block w-full border rounded-md px-3 py-2"
                >
                  <option value="">Select method</option>
                  <option value="refund">Refund to original payment</option>
                  <option value="exchange">Exchange for store credit</option>
                  <option value="store_credit">Store credit</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Reason *</label>
                <textarea
                  value={refundRequest.reason || ''}
                  onChange={(e) => setRefundRequest({...refundRequest, reason: e.target.value})}
                  className="mt-1 block w-full border rounded-md px-3 py-2"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Notes</label>
                <textarea
                  value={refundRequest.notes || ''}
                  onChange={(e) => setRefundRequest({...refundRequest, notes: e.target.value})}
                  className="mt-1 block w-full border rounded-md px-3 py-2"
                  rows={2}
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowRefundModal(false);
                  setRefundRequest({});
                  setSelectedOrder(null);
                }}
                className="px-4 py-2 border rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleRefund}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Process Refund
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

export default AdvancedOrdersPage;

import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '../../../lib/api';
import WidgetRenderer from '../../../components/WidgetRenderer';

interface RealTimeMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
  change: number;
  changeType: 'increase' | 'decrease' | 'stable';
  trend: 'up' | 'down' | 'stable';
  lastUpdated: string;
  color: string;
}

interface LiveOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  amount: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  timestamp: string;
  items: number;
  orderItems: Array<{
    productName: string;
    quantity: number;
    unitPrice: number;
  }>;
}

interface LiveCustomer {
  id: string;
  name: string;
  action: 'browsing' | 'cart_added' | 'checkout' | 'purchase';
  timestamp: string;
  page: string;
}

interface SystemMetric {
  id: string;
  name: string;
  current: number;
  max: number;
  unit: string;
  status: 'normal' | 'warning' | 'critical';
}

interface RealTimeAlert {
  id: string;
  type: string;
  message: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  createdAt: string;
  isAcknowledged: boolean;
}

const RealTimeDashboards: React.FC = () => {
  const [metrics, setMetrics] = useState<RealTimeMetric[]>([]);
  const [liveOrders, setLiveOrders] = useState<LiveOrder[]>([]);
  const [liveCustomers, setLiveCustomers] = useState<LiveCustomer[]>([]);
  const [systemMetrics, setSystemMetrics] = useState<SystemMetric[]>([]);
  const [alerts, setAlerts] = useState<RealTimeAlert[]>([]);
  const [widgets, setWidgets] = useState<any[]>([]);
  const [useWidgetLayout, setUseWidgetLayout] = useState(false);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(5000);

  useEffect(() => {
    loadData();
    loadWidgets();
    
    if (autoRefresh) {
      const interval = setInterval(() => {
        loadData();
        loadWidgets();
      }, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, refreshInterval]);

  const loadWidgets = async () => {
    try {
      const businessContext = await getCurrentBusinessContext();
      const businessId = businessContext?.businessId;
      
      if (!businessId) {
        return;
      }

      const response = await api.get(`/api/admin/analytics/realtime/widgets?businessId=${businessId}`);
      const loadedWidgets = response.data || [];
      setWidgets(loadedWidgets);
    } catch (error) {
      console.error('Error loading widgets:', error);
    }
  };

  const loadData = async () => {
    try {
      const businessContext = await getCurrentBusinessContext();
      const businessId = businessContext?.businessId;
      
      if (!businessId) {
        console.error('Business ID not found');
        return;
      }

      const [metricsRes, ordersRes, customersRes, systemRes, alertsRes] = await Promise.all([
        api.get(`/api/admin/analytics/realtime/metrics?businessId=${businessId}`),
        api.get(`/api/admin/analytics/realtime/orders?businessId=${businessId}`),
        api.get(`/api/admin/analytics/realtime/customers?businessId=${businessId}`),
        api.get(`/api/admin/analytics/realtime/system?businessId=${businessId}`),
        api.get(`/api/admin/analytics/realtime/alerts?businessId=${businessId}`)
      ]);
      
      // Transform backend data to frontend format
      setMetrics(transformMetrics(metricsRes.data || []));
      setLiveOrders(transformOrders(ordersRes.data || []));
      setLiveCustomers(transformCustomers(customersRes.data || []));
      setSystemMetrics(transformSystemMetrics(systemRes.data || []));
      setAlerts(transformAlerts(alertsRes.data || []));
    } catch (error) {
      console.error('Error loading real-time data:', error);
      // Show error state instead of mock data
      setMetrics([]);
      setLiveOrders([]);
      setLiveCustomers([]);
      setSystemMetrics([]);
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'purchase': return 'bg-green-100 text-green-800';
      case 'checkout': return 'bg-blue-100 text-blue-800';
      case 'cart_added': return 'bg-yellow-100 text-yellow-800';
      case 'browsing': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getSystemStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'bg-green-100 text-green-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'critical': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getAlertSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Low': return 'bg-blue-100 text-blue-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'High': return 'bg-orange-100 text-orange-800';
      case 'Critical': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    return `${diffInHours}h ago`;
  };

  const transformMetrics = (backendMetrics: any[]): RealTimeMetric[] => {
    return backendMetrics.map(metric => ({
      id: metric.id,
      name: metric.name,
      value: metric.value,
      unit: metric.unit,
      change: metric.change,
      changeType: metric.changeType,
      trend: metric.trend,
      lastUpdated: metric.lastUpdated,
      color: metric.color
    }));
  };

  const transformOrders = (backendOrders: any[]): LiveOrder[] => {
    return backendOrders.map(order => ({
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      amount: order.amount,
      status: order.status,
      timestamp: order.timestamp,
      items: order.items,
      orderItems: order.orderItems || []
    }));
  };

  const transformCustomers = (backendCustomers: any[]): LiveCustomer[] => {
    return backendCustomers.map(customer => ({
      id: customer.id,
      name: customer.name,
      action: customer.action,
      timestamp: customer.timestamp,
      page: customer.page
    }));
  };

  const transformSystemMetrics = (backendMetrics: any[]): SystemMetric[] => {
    return backendMetrics.map(metric => ({
      id: metric.id,
      name: metric.name,
      current: metric.current,
      max: metric.max,
      unit: metric.unit,
      status: metric.status
    }));
  };

  const transformAlerts = (backendAlerts: any[]): RealTimeAlert[] => {
    return backendAlerts.map(alert => ({
      id: alert.id,
      type: alert.type,
      message: alert.message,
      severity: alert.severity,
      createdAt: alert.createdAt,
      isAcknowledged: alert.isAcknowledged
    }));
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
          <h1 className="text-2xl font-bold text-gray-900">Real-time Dashboard</h1>
          <p className="text-gray-600">Live metrics and real-time data visualization</p>
        </div>
        <div className="flex items-center space-x-4">
          {widgets.length > 0 && (
            <button
              onClick={() => setUseWidgetLayout(!useWidgetLayout)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                useWidgetLayout 
                  ? 'bg-blue-600 text-white hover:bg-blue-700' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
              title={useWidgetLayout ? 'Switch to default layout' : 'Switch to widget layout'}
            >
              {useWidgetLayout ? '📊 Widget View' : '📋 Default View'}
            </button>
          )}
          <button
            onClick={() => window.location.href = '/admin/analytics/widgets'}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            title="Manage Widgets"
          >
            ⚙️ Widgets
          </button>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Auto-refresh:</label>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
          </div>
          <select
            value={refreshInterval}
            onChange={(e) => setRefreshInterval(Number(e.target.value))}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm"
          >
            <option value={2000}>2s</option>
            <option value={5000}>5s</option>
            <option value={10000}>10s</option>
            <option value={30000}>30s</option>
          </select>
          <button
            onClick={() => {
              loadData();
              loadWidgets();
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Refresh Now
          </button>
        </div>
      </div>

      {/* Widget-based Layout */}
      {useWidgetLayout && widgets.length > 0 ? (
        <div className="grid grid-cols-12 gap-6 auto-rows-fr">
          {widgets
            .filter(w => w.isVisible)
            .sort((a, b) => {
              if (a.positionY !== b.positionY) return a.positionY - b.positionY;
              return a.positionX - b.positionX;
            })
            .map((widget) => (
              <div
                key={widget.id}
                className="col-span-12"
                style={{
                  gridColumn: `span ${Math.min(widget.width || 6, 12)}`,
                  gridRow: `span ${widget.height || 2}`
                }}
              >
                <WidgetRenderer widget={widget} />
              </div>
            ))}
        </div>
      ) : (
        <>
      {/* Real-time Metrics - Default Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {metrics.map((metric) => (
          <div key={metric.id} className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-gray-500">{metric.name}</h3>
                <div className="flex items-baseline">
                  <p className={`text-2xl font-bold ${metric.color}`}>
                    {metric.value}{metric.unit}
                  </p>
                  <span className={`ml-2 text-sm ${
                    metric.changeType === 'increase' ? 'text-green-600' : 
                    metric.changeType === 'decrease' ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {metric.changeType === 'increase' ? '+' : ''}{metric.change}%
                  </span>
                </div>
              </div>
              <div className={`text-2xl ${
                metric.trend === 'up' ? 'text-green-600' : 
                metric.trend === 'down' ? 'text-red-600' : 'text-gray-600'
              }`}>
                {metric.trend === 'up' ? '↗' : metric.trend === 'down' ? '↘' : '→'}
              </div>
            </div>
            <div className="mt-2 text-xs text-gray-500">
              Updated {formatTimeAgo(metric.lastUpdated)}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Orders */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Live Orders</h2>
          </div>
          <div className="overflow-y-auto max-h-96">
            {liveOrders.map((order) => (
              <div key={order.id} className="p-4 border-b border-gray-100 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{order.customerName}</div>
                    <div className="text-sm text-gray-500">
                      ${order.amount} • {order.items} items
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatTimeAgo(order.timestamp)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Customer Activity */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Live Customer Activity</h2>
          </div>
          <div className="overflow-y-auto max-h-96">
            {liveCustomers.map((customer) => (
              <div key={customer.id} className="p-4 border-b border-gray-100 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{customer.name}</div>
                    <div className="text-sm text-gray-500">{customer.page}</div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionColor(customer.action)}`}>
                      {customer.action}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatTimeAgo(customer.timestamp)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Real-time Alerts */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Real-time Alerts</h2>
        </div>
        <div className="overflow-y-auto max-h-96">
          {alerts.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              No active alerts
            </div>
          ) : (
            alerts.map((alert) => (
              <div key={alert.id} className="p-4 border-b border-gray-100 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getAlertSeverityColor(alert.severity)}`}>
                        {alert.severity}
                      </span>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {alert.type}
                      </span>
                    </div>
                    <div className="text-sm text-gray-900 mb-1">{alert.message}</div>
                    <div className="text-xs text-gray-500">
                      {formatTimeAgo(alert.createdAt)}
                    </div>
                  </div>
                  {!alert.isAcknowledged && (
                    <button className="ml-4 text-xs text-blue-600 hover:text-blue-800">
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* System Metrics */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">System Performance</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {systemMetrics.map((metric) => (
              <div key={metric.id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-gray-700">{metric.name}</h3>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getSystemStatusColor(metric.status)}`}>
                    {metric.status}
                  </span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Current</span>
                    <span className="font-medium">{metric.current}{metric.unit}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        metric.status === 'normal' ? 'bg-green-600' :
                        metric.status === 'warning' ? 'bg-yellow-600' : 'bg-red-600'
                      }`}
                      style={{ width: `${(metric.current / metric.max) * 100}%` }}
                    ></div>
                  </div>
                  <div className="text-xs text-gray-500">
                    Max: {metric.max}{metric.unit}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Real-time Chart Placeholder */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Real-time Trends</h2>
        </div>
        <div className="p-6">
          <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="text-gray-500 mb-2">📊</div>
              <p className="text-gray-600">Real-time chart visualization</p>
              <p className="text-sm text-gray-500">Integration with Chart.js or D3.js for live data visualization</p>
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};

export default RealTimeDashboards;

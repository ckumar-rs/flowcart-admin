import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '../lib/api';
import { useCurrencyFormat } from '../contexts/CurrencyContext';

interface DashboardWidget {
  id: string;
  name: string;
  type: string;
  title: string;
  description: string;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
  isVisible: boolean;
  configuration: Record<string, any>;
  dataSource: string;
  refreshInterval: string;
}

interface WidgetRendererProps {
  widget: DashboardWidget;
  onError?: (error: string) => void;
}

const WidgetRenderer: React.FC<WidgetRendererProps> = ({ widget, onError }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { format } = useCurrencyFormat();

  useEffect(() => {
    if (!widget.isVisible) {
      setLoading(false);
      return;
    }

    loadWidgetData();

    // Set up refresh interval
    if (widget.refreshInterval) {
      const intervalMs = parseRefreshInterval(widget.refreshInterval);
      if (intervalMs > 0) {
        const interval = setInterval(loadWidgetData, intervalMs);
        return () => clearInterval(interval);
      }
    }
  }, [widget.dataSource, widget.configuration, widget.refreshInterval, widget.isVisible]);

  const parseRefreshInterval = (interval: string): number => {
    if (!interval) return 0;
    const match = interval.match(/(\d+)([smh])/);
    if (!match) return 0;
    const value = parseInt(match[1]);
    const unit = match[2];
    switch (unit) {
      case 's': return value * 1000;
      case 'm': return value * 60 * 1000;
      case 'h': return value * 60 * 60 * 1000;
      default: return 0;
    }
  };

  const loadWidgetData = async () => {
    if (!widget.dataSource) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const context = getCurrentBusinessContext();
      const businessId = context?.businessId;
      
      if (!businessId) {
        throw new Error('Business ID not found');
      }

      let widgetData = null;

      // Map data sources to API endpoints
      switch (widget.dataSource) {
        case 'realtime_metrics':
          const metricsRes = await api.get(`/api/admin/analytics/realtime/metrics?businessId=${businessId}`);
          widgetData = metricsRes.data || [];
          break;
        case 'realtime_orders':
          const ordersRes = await api.get(`/api/admin/analytics/realtime/orders?businessId=${businessId}`);
          widgetData = ordersRes.data || [];
          break;
        case 'revenue_chart':
          // Get chart data based on configuration
          const period = widget.configuration?.period || '24h';
          const chartRes = await api.get(`/api/admin/analytics/realtime/chart?type=revenue&businessId=${businessId}&period=${period}`);
          widgetData = chartRes.data || [];
          break;
        case 'dashboard_stats':
          // Use main dashboard stats
          const statsRes = await api.get(`/api/business/${businessId}/stats`);
          widgetData = statsRes.data;
          break;
        default:
          // Try to fetch from the data source as an API endpoint
          try {
            const customRes = await api.get(`${widget.dataSource}?businessId=${businessId}`);
            widgetData = customRes.data;
          } catch (err) {
            console.warn(`Could not load data from ${widget.dataSource}`);
            widgetData = null;
          }
      }

      setData(widgetData);
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to load widget data';
      setError(errorMsg);
      if (onError) {
        onError(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!widget.isVisible) {
    return null;
  }

  // Render based on widget type
  switch (widget.type?.toLowerCase()) {
    case 'metrics':
      return <MetricsWidget widget={widget} data={data} loading={loading} error={error} format={format} />;
    case 'chart':
      return <ChartWidget widget={widget} data={data} loading={loading} error={error} />;
    case 'table':
      return <TableWidget widget={widget} data={data} loading={loading} error={error} format={format} />;
    case 'alert':
      return <AlertWidget widget={widget} data={data} loading={loading} error={error} />;
    default:
      return (
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-medium text-gray-900 mb-2">{widget.title || widget.name}</h3>
          <p className="text-sm text-gray-500">Unknown widget type: {widget.type}</p>
        </div>
      );
  }
};

// Metrics Widget Component
const MetricsWidget: React.FC<any> = ({ widget, data, loading, error, format }) => {
  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border h-full">
        <h3 className="text-lg font-medium text-gray-900 mb-2">{widget.title}</h3>
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  // Render metrics as cards
  const metrics = Array.isArray(data) ? data : data ? [data] : [];
  
  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border h-full">
      <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
      {widget.description && (
        <p className="text-sm text-gray-600 mb-4">{widget.description}</p>
      )}
      {metrics.length === 0 ? (
        <p className="text-sm text-gray-500">No metrics data available</p>
      ) : (
        <div className="space-y-3">
          {metrics.slice(0, widget.configuration?.maxItems || 4).map((metric: any, index: number) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
              <div>
                <p className="text-sm font-medium text-gray-700">{metric.name || 'Metric'}</p>
                <p className={`text-xl font-bold ${metric.color || 'text-gray-900'}`}>
                  {metric.value}{metric.unit || ''}
                </p>
              </div>
              {metric.change !== undefined && (
                <div className={`text-sm ${metric.changeType === 'increase' ? 'text-green-600' : metric.changeType === 'decrease' ? 'text-red-600' : 'text-gray-600'}`}>
                  {metric.changeType === 'increase' ? '+' : ''}{metric.change}%
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Chart Widget Component
const ChartWidget: React.FC<any> = ({ widget, data, loading, error }) => {
  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border h-full">
        <h3 className="text-lg font-medium text-gray-900 mb-2">{widget.title}</h3>
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border h-full">
      <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
      {widget.description && (
        <p className="text-sm text-gray-600 mb-4">{widget.description}</p>
      )}
      <div className="h-full flex items-center justify-center bg-gray-50 rounded">
        {data && Array.isArray(data) && data.length > 0 ? (
          <div className="text-center">
            <div className="text-4xl mb-2">📊</div>
            <p className="text-gray-600">Chart visualization</p>
            <p className="text-sm text-gray-500 mt-2">{data.length} data points available</p>
            <p className="text-xs text-gray-400 mt-1">Chart.js integration needed for visual charts</p>
          </div>
        ) : (
          <p className="text-sm text-gray-500">No chart data available</p>
        )}
      </div>
    </div>
  );
};

// Table Widget Component
const TableWidget: React.FC<any> = ({ widget, data, loading, error, format }) => {
  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border h-full">
        <h3 className="text-lg font-medium text-gray-900 mb-2">{widget.title}</h3>
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  const tableData = Array.isArray(data) ? data : [];
  const pageSize = widget.configuration?.pageSize || 10;
  const displayData = tableData.slice(0, pageSize);

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border h-full flex flex-col">
      <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
      {widget.description && (
        <p className="text-sm text-gray-600 mb-4">{widget.description}</p>
      )}
      {tableData.length === 0 ? (
        <p className="text-sm text-gray-500">No table data available</p>
      ) : (
        <div className="flex-1 overflow-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {displayData.length > 0 && Object.keys(displayData[0]).map((key, idx) => (
                  <th key={idx} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {displayData.map((row: any, rowIdx: number) => (
                <tr key={rowIdx} className="hover:bg-gray-50">
                  {Object.values(row).map((value: any, cellIdx: number) => (
                    <td key={cellIdx} className="px-4 py-2 text-sm text-gray-900">
                      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// Alert Widget Component
const AlertWidget: React.FC<any> = ({ widget, data, loading, error }) => {
  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border h-full">
        <h3 className="text-lg font-medium text-gray-900 mb-2">{widget.title}</h3>
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  const alerts = Array.isArray(data) ? data : data ? [data] : [];
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'High': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Low': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border h-full flex flex-col">
      <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
      {widget.description && (
        <p className="text-sm text-gray-600 mb-4">{widget.description}</p>
      )}
      <div className="flex-1 overflow-auto space-y-2">
        {alerts.length === 0 ? (
          <p className="text-sm text-gray-500">No active alerts</p>
        ) : (
          alerts.slice(0, widget.configuration?.maxAlerts || 10).map((alert: any, index: number) => (
            <div key={index} className={`p-3 rounded border ${getSeverityColor(alert.severity || 'Low')}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium">{alert.severity || 'Info'}</span>
                    {alert.type && (
                      <span className="text-xs px-2 py-0.5 bg-white bg-opacity-50 rounded">
                        {alert.type}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium">{alert.message || 'Alert'}</p>
                  {alert.createdAt && (
                    <p className="text-xs mt-1 opacity-75">
                      {new Date(alert.createdAt).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default WidgetRenderer;


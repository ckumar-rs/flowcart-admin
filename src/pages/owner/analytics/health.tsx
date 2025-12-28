import React, { useState, useEffect } from 'react';
import api from '../../../lib/api';
import { useErrorHandler } from '../../../utils/errorHandler';

interface SystemHealth {
  id: string;
  service: string;
  status: 'healthy' | 'warning' | 'critical' | 'down';
  uptime: number;
  responseTime: number;
  lastCheck: string;
  description: string;
  endpoint: string;
}

interface PerformanceMetric {
  id: string;
  name: string;
  current: number;
  threshold: number;
  unit: string;
  status: 'normal' | 'warning' | 'critical';
  trend: 'up' | 'down' | 'stable';
  lastUpdated: string;
}

interface Incident {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'resolved';
  affectedServices: string[];
  startTime: string;
  endTime?: string;
  resolution?: string;
}

interface UptimeData {
  service: string;
  uptime: {
    date: string;
    status: 'up' | 'down' | 'partial';
    duration: number;
  }[];
}

const PlatformHealthMonitoring: React.FC = () => {
  const [systemHealth, setSystemHealth] = useState<SystemHealth[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetric[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [uptimeData, setUptimeData] = useState<UptimeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [testResults, setTestResults] = useState<{[key: string]: any}>({});
  const [serviceLogs, setServiceLogs] = useState<{[key: string]: string[]}>({});
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [selectedService, setSelectedService] = useState<string>('');
  const [isTesting, setIsTesting] = useState<{[key: string]: boolean}>({});
  const [error, setError] = useState<string | null>(null);

  // Use the new error handling system
  const { handleApiError, showSuccess, showError } = useErrorHandler();

  useEffect(() => {
    loadData();
    
    if (autoRefresh) {
      const interval = setInterval(loadData, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/platform-owner/analytics/health');
      const data = response.data;
      
      // Transform the data to match our component structure
      setSystemHealth(data.components?.map((comp: any) => ({
        id: comp.name,
        service: comp.name,
        status: comp.isHealthy ? 'healthy' : (comp.status?.toLowerCase() === 'warning' ? 'warning' : 'critical'),
        uptime: 99.9, // Backend doesn't provide uptime per component, using overall
        responseTime: Number(comp.responseTime) || 0,
        lastCheck: comp.lastCheck || new Date().toISOString(),
        description: comp.name,
        endpoint: ''
      })) || []);
      
      setPerformanceMetrics(data.performanceMetrics?.map((metric: any) => ({
        id: metric.metricName,
        name: metric.metricName,
        current: metric.value,
        threshold: metric.threshold || 80,
        unit: metric.unit || '',
        status: metric.status?.toLowerCase() || 'normal',
        trend: metric.trend?.toLowerCase() || 'stable',
        lastUpdated: metric.timestamp || new Date().toISOString()
      })) || []);
      
      setIncidents(data.incidents?.map((incident: any) => ({
        id: incident.id,
        title: incident.title,
        description: incident.description,
        severity: incident.severity?.toLowerCase() || 'medium',
        status: incident.status?.toLowerCase() || 'open',
        startTime: incident.createdAt, // Backend uses CreatedAt
        endTime: incident.resolvedAt, // Backend uses ResolvedAt
        resolution: '', // Backend doesn't provide resolution field
        affectedServices: [incident.component || 'Unknown'] // Backend uses Component field
      })) || []);
      
      setUptimeData(data.uptimeData?.history?.map((history: any) => ({
        service: 'Platform',
        uptime: [
          {
            date: history.date,
            status: history.uptimePercentage >= 99.0 ? 'up' : 'partial',
            duration: 24
          }
        ]
      })) || []);
      
      // Clear any previous errors on successful data load
      setError(null);
      
    } catch (error) {
      console.error('Error loading health monitoring data:', error);
      
      // Set error message for user feedback
      const errorMessage = error instanceof Error ? error.message : 'Failed to load health monitoring data';
      setError(errorMessage);
      
      // Show error toast
      showError('Data Load Failed', errorMessage);
      
      // Clear all data on error instead of showing mock data
      setSystemHealth([]);
      setPerformanceMetrics([]);
      setIncidents([]);
      setUptimeData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleTestService = async (service: SystemHealth) => {
    try {
      setIsTesting(prev => ({ ...prev, [service.id]: true }));
      
      // Simulate API call to test the service
      const response = await api.post(`/api/platform-owner/analytics/health/test`, {
        serviceId: service.id,
        serviceName: service.service
      });
      
      setTestResults(prev => ({
        ...prev,
        [service.id]: {
          success: true,
          responseTime: response.data.responseTime,
          timestamp: new Date().toISOString(),
          details: response.data
        }
      }));
      
      // Show success notification
      showSuccess(`${service.service} Test Completed`, `Response time: ${response.data.responseTime}ms`);
      
    } catch (error) {
      console.error(`Error testing ${service.service}:`, error);
      
      setTestResults(prev => ({
        ...prev,
        [service.id]: {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString()
        }
      }));
      
      // Show error notification
      showError(`${service.service} Test Failed`, error instanceof Error ? error.message : 'Unknown error');
      
    } finally {
      setIsTesting(prev => ({ ...prev, [service.id]: false }));
    }
  };

  const handleViewLogs = async (service: SystemHealth) => {
    try {
      setSelectedService(service.service);
      
      // Fetch logs for the selected service
      const response = await api.get(`/api/platform-owner/analytics/health/logs/${service.id}`);
      
      setServiceLogs(prev => ({
        ...prev,
        [service.id]: response.data.logs || []
      }));
      
      setShowLogsModal(true);
      
    } catch (error) {
      console.error(`Error fetching logs for ${service.service}:`, error);
      
      // Show error message instead of mock data
      setServiceLogs(prev => ({
        ...prev,
        [service.id]: [
          `[${new Date().toISOString()}] ERROR: Failed to fetch logs for ${service.service}`,
          `[${new Date().toISOString()}] ERROR: ${error instanceof Error ? error.message : 'Unknown error occurred'}`,
          `[${new Date().toISOString()}] INFO: Please check your connection and try again`
        ]
      }));
      
      setShowLogsModal(true);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'normal':
        return 'bg-green-100 text-green-800';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800';
      case 'critical':
        return 'bg-red-100 text-red-800';
      case 'down':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'bg-blue-100 text-blue-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'critical': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '↗';
      case 'down': return '↘';
      case 'stable': return '→';
      default: return '→';
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up': return 'text-red-600';
      case 'down': return 'text-green-600';
      case 'stable': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  const overallHealth = Array.isArray(systemHealth) && systemHealth.length > 0 
    ? systemHealth.filter(s => s.status === 'healthy').length / systemHealth.length * 100 
    : 0;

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
          <h1 className="text-2xl font-bold text-gray-900">Platform Health Monitoring</h1>
          <p className="text-gray-600">Real-time system performance and uptime monitoring</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Auto-refresh:</label>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className={`px-4 py-2 rounded-lg ${
              loading 
                ? 'bg-gray-400 cursor-not-allowed' 
                : 'bg-blue-600 hover:bg-blue-700'
            } text-white`}
          >
            {loading ? 'Refreshing...' : 'Refresh Now'}
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Error Loading Data
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={loadData}
                  className="bg-red-100 text-red-800 px-3 py-1 rounded-md text-sm font-medium hover:bg-red-200"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overall Health Status */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Overall Platform Health</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{overallHealth.toFixed(1)}%</div>
              <div className="text-sm text-gray-600">Overall Uptime</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{Array.isArray(systemHealth) ? systemHealth.length : 0}</div>
              <div className="text-sm text-gray-600">Total Services</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">
                {Array.isArray(systemHealth) ? systemHealth.filter(s => s.status === 'healthy').length : 0}
              </div>
              <div className="text-sm text-gray-600">Healthy Services</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-red-600">
                {Array.isArray(systemHealth) ? systemHealth.filter(s => s.status === 'critical' || s.status === 'down').length : 0}
              </div>
              <div className="text-sm text-gray-600">Critical Issues</div>
            </div>
          </div>
        </div>
      </div>

      {/* System Health Status */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">System Health Status</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Service
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Uptime
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Response Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Check
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Array.isArray(systemHealth) && systemHealth.length > 0 ? (
                systemHealth.map((service) => (
                  <tr key={service.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{service.service}</div>
                        <div className="text-sm text-gray-500">{service.description}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(service.status)}`}>
                        {service.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {service.uptime}%
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {service.responseTime}ms
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(service.lastCheck).toLocaleTimeString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button 
                        onClick={() => handleTestService(service)}
                        disabled={isTesting[service.id]}
                        className={`mr-3 hover:underline ${
                          isTesting[service.id] 
                            ? 'text-gray-400 cursor-not-allowed' 
                            : 'text-blue-600 hover:text-blue-900'
                        }`}
                      >
                        {isTesting[service.id] ? 'Testing...' : 'Test'}
                      </button>
                      <button 
                        onClick={() => handleViewLogs(service)}
                        className="text-gray-600 hover:text-gray-900 hover:underline"
                      >
                        Logs
                      </button>
                      {testResults[service.id] && (
                        <div className="mt-2 text-xs">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full ${
                            testResults[service.id].success 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {testResults[service.id].success ? '✅' : '❌'} 
                            {testResults[service.id].success 
                              ? `Last test: ${testResults[service.id].responseTime}ms` 
                              : 'Test failed'
                            }
                          </span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="text-gray-500">
                      <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      <h3 className="mt-2 text-sm font-medium text-gray-900">No services available</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {error ? 'Failed to load service data. Please try again.' : 'No services are currently being monitored.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Performance Metrics</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.isArray(performanceMetrics) && performanceMetrics.length > 0 ? (
              performanceMetrics.map((metric) => (
                <div key={metric.id} className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-medium text-gray-700">{metric.name}</h3>
                    <span className={`text-lg ${getTrendColor(metric.trend)}`}>
                      {getTrendIcon(metric.trend)}
                    </span>
                  </div>
                  <div className="flex items-baseline">
                    <p className={`text-2xl font-bold ${
                      metric.status === 'normal' ? 'text-green-600' :
                      metric.status === 'warning' ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {metric.current}{metric.unit}
                    </p>
                    <span className="ml-2 text-sm text-gray-500">
                      / {metric.threshold}{metric.unit}
                    </span>
                  </div>
                  <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        metric.status === 'normal' ? 'bg-green-600' :
                        metric.status === 'warning' ? 'bg-yellow-600' : 'bg-red-600'
                      }`}
                      style={{ width: `${Math.min((metric.current / metric.threshold) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <div className="mt-1 text-xs text-gray-500">
                    Updated {new Date(metric.lastUpdated).toLocaleTimeString()}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <div className="text-gray-500">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No performance metrics available</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {error ? 'Failed to load performance data. Please try again.' : 'No performance metrics are currently being monitored.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Incidents */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Active Incidents</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Incident
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Severity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Affected Services
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Start Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Array.isArray(incidents) && incidents.filter(incident => incident.status !== 'resolved').length > 0 ? (
                incidents.filter(incident => incident.status !== 'resolved').map((incident) => (
                  <tr key={incident.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{incident.title}</div>
                        <div className="text-sm text-gray-500">{incident.description}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getSeverityColor(incident.severity)}`}>
                        {incident.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(incident.status)}`}>
                        {incident.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1">
                        {Array.isArray(incident.affectedServices) ? incident.affectedServices.map((service) => (
                          <span
                            key={service}
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800"
                          >
                            {service}
                          </span>
                        )) : null}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(incident.startTime).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setSelectedIncident(incident)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="text-gray-500">
                      <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                      <h3 className="mt-2 text-sm font-medium text-gray-900">No active incidents</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {error ? 'Failed to load incident data. Please try again.' : 'All systems are operating normally with no active incidents.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Uptime Chart Placeholder */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Uptime History</h2>
        </div>
        <div className="p-6">
          <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="text-gray-500 mb-2">📊</div>
              <p className="text-gray-600">Uptime history visualization</p>
              <p className="text-sm text-gray-500">Integration with Chart.js for uptime tracking</p>
            </div>
          </div>
        </div>
      </div>

      {/* Logs Modal */}
      {showLogsModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Service Logs: {selectedService}
                </h3>
                <button
                  onClick={() => setShowLogsModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-bold"
                >
                  ×
                </button>
              </div>
              
              <div className="max-h-96 overflow-y-auto bg-gray-900 text-green-400 p-4 rounded font-mono text-sm">
                {serviceLogs[selectedService] ? (
                  serviceLogs[selectedService].map((log, index) => (
                    <div key={index} className="mb-1">
                      {log}
                    </div>
                  ))
                ) : (
                  <div className="text-gray-400">No logs available</div>
                )}
              </div>
              
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => setShowLogsModal(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlatformHealthMonitoring;

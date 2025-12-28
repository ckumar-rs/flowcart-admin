import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

interface PowerBIDashboard {
  id: string;
  name: string;
  description: string;
  dashboardId: string;
  embedUrl: string;
  workspaceId: string;
  isActive: boolean;
  lastRefresh: string;
  createdAt: string;
  viewCount: number;
}

interface PowerBIReport {
  id: string;
  name: string;
  description: string;
  embedUrl: string;
  reportId: string;
  workspaceId: string;
  isActive: boolean;
  lastRefresh: string;
  createdAt: string;
}

interface PowerBIConnection {
  id: string;
  name: string;
  description: string;
  connectionString: string;
  dataSource: string;
  isActive: boolean;
  createdAt: string;
  lastSync: string;
  status: string;
}

const PowerBIIntegration: React.FC = () => {
  const [dashboards, setDashboards] = useState<PowerBIDashboard[]>([]);
  const [reports, setReports] = useState<PowerBIReport[]>([]);
  const [connections, setConnections] = useState<PowerBIConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const { format } = useCurrencyFormatter();
  const [showCreateDashboard, setShowCreateDashboard] = useState(false);
  const [showCreateConnection, setShowCreateConnection] = useState(false);
  const [selectedDashboard, setSelectedDashboard] = useState<PowerBIDashboard | null>(null);
  const [newDashboard, setNewDashboard] = useState({
    name: '',
    description: '',
    embedUrl: '',
    reportId: '',
    workspaceId: '',
    refreshSchedule: 'daily'
  });
  const [newConnection, setNewConnection] = useState({
    name: '',
    type: 'directquery' as 'directquery' | 'import' | 'live',
    dataSource: '',
    username: '',
    password: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const businessContext = getCurrentBusinessContext();
      const businessId = businessContext?.businessId;
      
      if (!businessId) {
        console.error('Business ID not found');
        return;
      }

      const [dashboardsRes, reportsRes, connectionsRes] = await Promise.all([
        api.get(`/api/admin/analytics/powerbi/dashboards?businessId=${businessId}`),
        api.get(`/api/admin/analytics/powerbi/reports?businessId=${businessId}`),
        api.get(`/api/admin/analytics/powerbi/connections?businessId=${businessId}`)
      ]);
      
      setDashboards(dashboardsRes.data || []);
      setReports(reportsRes.data || []);
      setConnections(connectionsRes.data || []);
    } catch (error) {
      console.error('Error loading Power BI data:', error);
      // Set empty arrays if API fails
      setDashboards([]);
      setReports([]);
      setConnections([]);
    } finally {
      setLoading(false);
    }
  };

  const createDashboard = async () => {
    try {
      const businessContext = await getCurrentBusinessContext();
      const businessId = businessContext?.businessId;
      
      if (!businessId) {
        console.error('Business ID not found');
        return;
      }

      const response = await api.post(`/api/admin/analytics/powerbi/dashboards?businessId=${businessId}`, {
        name: newDashboard.name,
        description: newDashboard.description,
        embedUrl: newDashboard.embedUrl,
        reportId: newDashboard.reportId,
        workspaceId: newDashboard.workspaceId
      });
      setDashboards([...dashboards, response.data]);
      setShowCreateDashboard(false);
      setNewDashboard({ name: '', description: '', embedUrl: '', reportId: '', workspaceId: '', refreshSchedule: 'daily' });
    } catch (error) {
      console.error('Error creating dashboard:', error);
    }
  };

  const createConnection = async () => {
    try {
      const businessContext = await getCurrentBusinessContext();
      const businessId = businessContext?.businessId;
      
      if (!businessId) {
        console.error('Business ID not found');
        return;
      }

      const response = await api.post(`/api/admin/analytics/powerbi/connections?businessId=${businessId}`, {
        name: newConnection.name,
        connectionString: `${newConnection.dataSource};User Id=${newConnection.username};Password=${newConnection.password}`,
        dataSource: newConnection.dataSource
      });
      setConnections([...connections, response.data]);
      setShowCreateConnection(false);
      setNewConnection({ name: '', type: 'directquery', dataSource: '', username: '', password: '' });
    } catch (error) {
      console.error('Error creating connection:', error);
    }
  };

  const toggleDashboardStatus = async (dashboardId: string) => {
    try {
      await api.patch(`/api/analytics/powerbi/dashboards/${dashboardId}/toggle`);
      setDashboards(dashboards.map(d => 
        d.id === dashboardId ? { ...d, isActive: !d.isActive } : d
      ));
    } catch (error) {
      console.error('Error toggling dashboard status:', error);
    }
  };

  const refreshDashboard = async (dashboardId: string) => {
    try {
      await api.post(`/api/analytics/powerbi/dashboards/${dashboardId}/refresh`);
      setDashboards(dashboards.map(d => 
        d.id === dashboardId ? { ...d, lastRefresh: new Date().toISOString() } : d
      ));
    } catch (error) {
      console.error('Error refreshing dashboard:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'connected':
        return 'bg-green-100 text-green-800';
      case 'inactive':
      case 'disconnected':
        return 'bg-gray-100 text-gray-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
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
          <h1 className="text-2xl font-bold text-gray-900">Power BI Integration</h1>
          <p className="text-gray-600">Advanced reporting and analytics with Power BI</p>
        </div>
        <div className="space-x-3">
          <button
            onClick={() => setShowCreateConnection(true)}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Add Data Source
          </button>
          <button
            onClick={() => setShowCreateDashboard(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Create Dashboard
          </button>
        </div>
      </div>

      {/* Dashboards */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Power BI Dashboards</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Dashboard
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Refresh Schedule
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Refresh
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Permissions
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {dashboards.map((dashboard) => (
                <tr key={dashboard.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{dashboard.name}</div>
                      <div className="text-sm text-gray-500">{dashboard.description}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      dashboard.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {dashboard.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    Daily
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(dashboard.lastRefresh).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        view
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        edit
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => refreshDashboard(dashboard.id)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      Refresh
                    </button>
                    <button
                      onClick={() => toggleDashboardStatus(dashboard.id)}
                      className="text-gray-600 hover:text-gray-900 mr-3"
                    >
                      {dashboard.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => setSelectedDashboard(dashboard)}
                      className="text-gray-600 hover:text-gray-900"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reports */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Power BI Reports</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Report
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Size
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Modified
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Refresh Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{report.name}</div>
                      <div className="text-sm text-gray-500">{report.description}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                      report
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(report.isActive ? 'active' : 'inactive')}`}>
                      {report.isActive ? 'active' : 'inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    1.95 MB
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(report.lastRefresh).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      success
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Connections */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Data Connections</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Connection
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data Source
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Sync
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {connections.map((connection) => (
                <tr key={connection.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{connection.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      directquery
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(connection.status)}`}>
                      {connection.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {connection.dataSource}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(connection.lastSync).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button className="text-blue-600 hover:text-blue-900 mr-3">
                      Test
                    </button>
                    <button className="text-gray-600 hover:text-gray-900">
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Dashboard Modal */}
      {showCreateDashboard && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Dashboard</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Dashboard Name</label>
                  <input
                    type="text"
                    value={newDashboard.name}
                    onChange={(e) => setNewDashboard({...newDashboard, name: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    value={newDashboard.description}
                    onChange={(e) => setNewDashboard({...newDashboard, description: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Embed URL</label>
                  <input
                    type="url"
                    value={newDashboard.embedUrl}
                    onChange={(e) => setNewDashboard({...newDashboard, embedUrl: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    placeholder="https://app.powerbi.com/view?r=..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Report ID</label>
                  <input
                    type="text"
                    value={newDashboard.reportId}
                    onChange={(e) => setNewDashboard({...newDashboard, reportId: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Workspace ID</label>
                  <input
                    type="text"
                    value={newDashboard.workspaceId}
                    onChange={(e) => setNewDashboard({...newDashboard, workspaceId: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Refresh Schedule</label>
                  <select
                    value={newDashboard.refreshSchedule}
                    onChange={(e) => setNewDashboard({...newDashboard, refreshSchedule: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="realtime">Real-time</option>
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateDashboard(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={createDashboard}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Connection Modal */}
      {showCreateConnection && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Add Data Source</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Connection Name</label>
                  <input
                    type="text"
                    value={newConnection.name}
                    onChange={(e) => setNewConnection({...newConnection, name: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Connection Type</label>
                  <select
                    value={newConnection.type}
                    onChange={(e) => setNewConnection({...newConnection, type: e.target.value as 'directquery' | 'import' | 'live'})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="directquery">Direct Query</option>
                    <option value="import">Import</option>
                    <option value="live">Live Connection</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Data Source</label>
                  <input
                    type="text"
                    value={newConnection.dataSource}
                    onChange={(e) => setNewConnection({...newConnection, dataSource: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    placeholder="server:port/database or URL"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Username</label>
                  <input
                    type="text"
                    value={newConnection.username}
                    onChange={(e) => setNewConnection({...newConnection, username: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Password</label>
                  <input
                    type="password"
                    value={newConnection.password}
                    onChange={(e) => setNewConnection({...newConnection, password: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateConnection(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={createConnection}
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

export default PowerBIIntegration;

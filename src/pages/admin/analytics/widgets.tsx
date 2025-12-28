import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '../../../lib/api';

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

const WidgetsManagementPage: React.FC = () => {
  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingWidget, setEditingWidget] = useState<DashboardWidget | null>(null);
  const [newWidget, setNewWidget] = useState<Partial<DashboardWidget>>({
    name: '',
    type: 'metrics',
    title: '',
    description: '',
    positionX: 0,
    positionY: 0,
    width: 6,
    height: 2,
    isVisible: true,
    dataSource: '',
    refreshInterval: '5s',
    configuration: {}
  });

  useEffect(() => {
    loadWidgets();
  }, []);

  const loadWidgets = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const context = getCurrentBusinessContext();
      const businessId = context?.businessId;
      
      if (!businessId) {
        setError('Business ID not found');
        return;
      }

      const response = await api.get(`/api/admin/analytics/realtime/widgets?businessId=${businessId}`);
      setWidgets(response.data || []);
    } catch (err: any) {
      console.error('Error loading widgets:', err);
      setError(err?.response?.data?.message || 'Failed to load widgets');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWidget = async () => {
    try {
      setError(null);
      setSuccess(null);
      
      const context = getCurrentBusinessContext();
      const businessId = context?.businessId;
      
      if (!businessId) {
        setError('Business ID not found');
        return;
      }

      const response = await api.post(`/api/admin/analytics/realtime/widgets?businessId=${businessId}`, newWidget);
      setSuccess('Widget created successfully');
      setShowCreateModal(false);
      setNewWidget({
        name: '',
        type: 'metrics',
        title: '',
        description: '',
        positionX: 0,
        positionY: 0,
        width: 6,
        height: 2,
        isVisible: true,
        dataSource: '',
        refreshInterval: '5s',
        configuration: {}
      });
      loadWidgets();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create widget');
    }
  };

  const handleUpdateWidget = async (widget: DashboardWidget) => {
    try {
      setError(null);
      setSuccess(null);
      
      const context = getCurrentBusinessContext();
      const businessId = context?.businessId;
      
      if (!businessId) {
        setError('Business ID not found');
        return;
      }

      await api.put(`/api/admin/analytics/realtime/widgets/${widget.id}?businessId=${businessId}`, widget);
      setSuccess('Widget updated successfully');
      setEditingWidget(null);
      loadWidgets();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update widget');
    }
  };

  const handleDeleteWidget = async (widgetId: string) => {
    if (!confirm('Are you sure you want to delete this widget?')) {
      return;
    }

    try {
      setError(null);
      setSuccess(null);
      
      const context = getCurrentBusinessContext();
      const businessId = context?.businessId;
      
      if (!businessId) {
        setError('Business ID not found');
        return;
      }

      await api.delete(`/api/admin/analytics/realtime/widgets/${widgetId}?businessId=${businessId}`);
      setSuccess('Widget deleted successfully');
      loadWidgets();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to delete widget');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading widgets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard Widgets</h1>
            <p className="text-gray-600 mt-1">Manage your dashboard widgets and layout</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Widget
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-4">
            <div className="flex">
              <svg className="w-5 h-5 text-red-400 mr-3 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div>
                <h3 className="text-sm font-medium text-red-800">Error</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-lg bg-green-50 border border-green-200 p-4">
            <div className="flex">
              <svg className="w-5 h-5 text-green-400 mr-3 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div>
                <h3 className="text-sm font-medium text-green-800">Success</h3>
                <p className="text-sm text-green-700 mt-1">{success}</p>
              </div>
            </div>
          </div>
        )}

        {/* Widgets Grid */}
        {widgets.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Widgets</h3>
            <p className="text-gray-600 mb-4">Get started by creating your first dashboard widget.</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create Widget
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {widgets.map((widget) => (
              <div key={widget.id} className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-medium text-gray-900">{widget.title || widget.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{widget.description || 'No description'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditingWidget(widget)}
                      className="text-blue-600 hover:text-blue-800"
                      title="Edit widget"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDeleteWidget(widget.id)}
                      className="text-red-600 hover:text-red-800"
                      title="Delete widget"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Type:</span>
                    <span className="font-medium">{widget.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Position:</span>
                    <span className="font-medium">({widget.positionX}, {widget.positionY})</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Size:</span>
                    <span className="font-medium">{widget.width} × {widget.height}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Visible:</span>
                    <span className={`font-medium ${widget.isVisible ? 'text-green-600' : 'text-gray-400'}`}>
                      {widget.isVisible ? 'Yes' : 'No'}
                    </span>
                  </div>
                  {widget.refreshInterval && (
                    <div className="flex justify-between">
                      <span>Refresh:</span>
                      <span className="font-medium">{widget.refreshInterval}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create/Edit Modal */}
        {(showCreateModal || editingWidget) && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">
                  {editingWidget ? 'Edit Widget' : 'Create New Widget'}
                </h2>
              </div>
              <div className="px-6 py-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={editingWidget?.name || newWidget.name || ''}
                    onChange={(e) => {
                      if (editingWidget) {
                        setEditingWidget({ ...editingWidget, name: e.target.value });
                      } else {
                        setNewWidget({ ...newWidget, name: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                  <input
                    type="text"
                    value={editingWidget?.title || newWidget.title || ''}
                    onChange={(e) => {
                      if (editingWidget) {
                        setEditingWidget({ ...editingWidget, title: e.target.value });
                      } else {
                        setNewWidget({ ...newWidget, title: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select
                    value={editingWidget?.type || newWidget.type || 'metrics'}
                    onChange={(e) => {
                      if (editingWidget) {
                        setEditingWidget({ ...editingWidget, type: e.target.value });
                      } else {
                        setNewWidget({ ...newWidget, type: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="metrics">Metrics</option>
                    <option value="chart">Chart</option>
                    <option value="table">Table</option>
                    <option value="alert">Alert</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Position X</label>
                    <input
                      type="number"
                      value={editingWidget?.positionX ?? newWidget.positionX ?? 0}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        if (editingWidget) {
                          setEditingWidget({ ...editingWidget, positionX: val });
                        } else {
                          setNewWidget({ ...newWidget, positionX: val });
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Position Y</label>
                    <input
                      type="number"
                      value={editingWidget?.positionY ?? newWidget.positionY ?? 0}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        if (editingWidget) {
                          setEditingWidget({ ...editingWidget, positionY: val });
                        } else {
                          setNewWidget({ ...newWidget, positionY: val });
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Width</label>
                    <input
                      type="number"
                      value={editingWidget?.width ?? newWidget.width ?? 6}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 6;
                        if (editingWidget) {
                          setEditingWidget({ ...editingWidget, width: val });
                        } else {
                          setNewWidget({ ...newWidget, width: val });
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Height</label>
                    <input
                      type="number"
                      value={editingWidget?.height ?? newWidget.height ?? 2}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 2;
                        if (editingWidget) {
                          setEditingWidget({ ...editingWidget, height: val });
                        } else {
                          setNewWidget({ ...newWidget, height: val });
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Refresh Interval</label>
                  <input
                    type="text"
                    value={editingWidget?.refreshInterval || newWidget.refreshInterval || '5s'}
                    onChange={(e) => {
                      if (editingWidget) {
                        setEditingWidget({ ...editingWidget, refreshInterval: e.target.value });
                      } else {
                        setNewWidget({ ...newWidget, refreshInterval: e.target.value });
                      }
                    }}
                    placeholder="5s, 30s, 1m"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={editingWidget?.isVisible ?? newWidget.isVisible ?? true}
                    onChange={(e) => {
                      if (editingWidget) {
                        setEditingWidget({ ...editingWidget, isVisible: e.target.checked });
                      } else {
                        setNewWidget({ ...newWidget, isVisible: e.target.checked });
                      }
                    }}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-gray-700">Visible</label>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingWidget(null);
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (editingWidget) {
                      handleUpdateWidget(editingWidget);
                    } else {
                      handleCreateWidget();
                    }
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingWidget ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WidgetsManagementPage;


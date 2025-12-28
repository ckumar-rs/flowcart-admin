import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '../../../lib/api';

interface Campaign {
  id: string;
  name: string;
  description: string;
  type: string;
  status: string;
  subject: string;
  content: string;
  templateId: string;
  templateName: string;
  targetSegments: string[];
  targetCount: number;
  sentCount: number;
  openedCount: number;
  clickedCount: number;
  scheduledAt?: string;
  sentAt?: string;
  createdAt: string;
}

interface Template {
  id: string;
  name: string;
  description: string;
  type: string;
  subject: string;
  content: string;
  variables: string;
  isActive: boolean;
  createdAt: string;
  usageCount: number;
  lastUsed: string;
}

interface CommunicationStats {
  totalCampaigns: number;
  activeCampaigns: number;
  totalEmailsSent: number;
  totalOpens: number;
  totalClicks: number;
  openRate: number;
  clickRate: number;
  topCampaigns: CampaignPerformance[];
  totalSmsSent: number;
  emailOpenRate: number;
  emailClickRate: number;
  smsDeliveryRate: number;
}

interface CampaignPerformance {
  campaignId: string;
  campaignName: string;
  sentCount: number;
  openedCount: number;
  clickedCount: number;
  openRate: number;
  clickRate: number;
  sentAt: string;
}

const CustomerCommunication: React.FC = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [stats, setStats] = useState<CommunicationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateCampaign, setShowCreateCampaign] = useState(false);
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    description: '',
    type: 'EMAIL',
    subject: '',
    content: '',
    templateId: '',
    targetSegments: [] as string[],
    scheduledAt: ''
  });
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    type: 'EMAIL',
    subject: '',
    content: '',
    variables: ''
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
        setCampaigns([]);
        setTemplates([]);
        setStats(null);
        return;
      }

      const [campaignsRes, templatesRes, statsRes] = await Promise.all([
        api.get(`/api/admin/customers/communication/campaigns?businessId=${context.businessId}`),
        api.get(`/api/admin/customers/communication/templates?businessId=${context.businessId}`),
        api.get(`/api/admin/customers/communication/stats?businessId=${context.businessId}`)
      ]);
      
      console.log('Communication API responses:', { campaigns: campaignsRes.data, templates: templatesRes.data, stats: statsRes.data });
      
      // Transform backend data to frontend format
      const transformedCampaigns = (campaignsRes.data || []).map((campaign: any) => ({
        id: campaign.id,
        name: campaign.name,
        description: campaign.description,
        type: campaign.type,
        status: campaign.status,
        subject: campaign.subject,
        content: campaign.content,
        templateId: campaign.templateId,
        templateName: campaign.templateName,
        targetSegments: campaign.targetSegments || [],
        targetCount: campaign.targetCount,
        sentCount: campaign.sentCount,
        openedCount: campaign.openedCount,
        clickedCount: campaign.clickedCount,
        scheduledAt: campaign.scheduledAt,
        sentAt: campaign.sentAt,
        createdAt: campaign.createdAt
      }));

      const transformedTemplates = (templatesRes.data || []).map((template: any) => ({
        id: template.id,
        name: template.name,
        description: template.description,
        type: template.type,
        subject: template.subject,
        content: template.content,
        variables: template.variables,
        isActive: template.isActive,
        createdAt: template.createdAt,
        usageCount: template.usageCount,
        lastUsed: template.lastUsed
      }));

      const transformedStats = statsRes.data ? {
        totalCampaigns: statsRes.data.totalCampaigns,
        activeCampaigns: statsRes.data.activeCampaigns,
        totalEmailsSent: statsRes.data.totalEmailsSent,
        totalOpens: statsRes.data.totalOpens,
        totalClicks: statsRes.data.totalClicks,
        openRate: statsRes.data.openRate,
        clickRate: statsRes.data.clickRate,
        topCampaigns: statsRes.data.topCampaigns || [],
        totalSmsSent: statsRes.data.totalSmsSent,
        emailOpenRate: statsRes.data.emailOpenRate,
        emailClickRate: statsRes.data.emailClickRate,
        smsDeliveryRate: statsRes.data.smsDeliveryRate
      } : null;
      
      setCampaigns(transformedCampaigns);
      setTemplates(transformedTemplates);
      setStats(transformedStats);
    } catch (error: any) {
      console.error('Error loading communication data:', error);
      setError('Failed to load communication data. Please try again.');
      setCampaigns([]);
      setTemplates([]);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  const createCampaign = async () => {
    try {
      setError(null);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      // Format the campaign data for the API
      const campaignData = {
        name: newCampaign.name,
        description: newCampaign.description,
        type: newCampaign.type,
        subject: newCampaign.subject,
        content: newCampaign.content,
        templateId: newCampaign.templateId || null,
        targetSegments: newCampaign.targetSegments,
        scheduledAt: newCampaign.scheduledAt ? new Date(newCampaign.scheduledAt).toISOString() : null,
        segmentId: null // We'll handle this later when we have segment selection
      };

      const response = await api.post(`/api/admin/customers/communication/campaigns?businessId=${context.businessId}`, campaignData);
      setCampaigns([...campaigns, response.data]);
      setShowCreateCampaign(false);
      setNewCampaign({ name: '', description: '', type: 'EMAIL', subject: '', content: '', templateId: '', targetSegments: [], scheduledAt: '' });
      setSuccess('Campaign created successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error creating campaign:', error);
      setError('Failed to create campaign. Please try again.');
    }
  };

  const createTemplate = async () => {
    try {
      setError(null);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      // Format the template data for the API
      const templateData = {
        name: newTemplate.name,
        description: newTemplate.description,
        type: newTemplate.type,
        subject: newTemplate.subject,
        content: newTemplate.content,
        variables: newTemplate.variables
      };

      const response = await api.post(`/api/admin/customers/communication/templates?businessId=${context.businessId}`, templateData);
      setTemplates([...templates, response.data]);
      setShowCreateTemplate(false);
      setNewTemplate({ name: '', description: '', type: 'EMAIL', subject: '', content: '', variables: '' });
      setSuccess('Template created successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error creating template:', error);
      setError('Failed to create template. Please try again.');
    }
  };

  const sendCampaign = async (campaignId: string) => {
    try {
      setError(null);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      await api.post(`/api/admin/customers/communication/campaigns/${campaignId}/send?businessId=${context.businessId}`);
      setCampaigns(campaigns.map(c => 
        c.id === campaignId ? { ...c, status: 'SENT', sentAt: new Date().toISOString() } : c
      ));
      setSuccess('Campaign sent successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error sending campaign:', error);
      setError('Failed to send campaign. Please try again.');
    }
  };

  const cancelCampaign = async (campaignId: string) => {
    try {
      setError(null);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      await api.post(`/api/admin/customers/communication/campaigns/${campaignId}/cancel?businessId=${context.businessId}`);
      setCampaigns(campaigns.map(c => 
        c.id === campaignId ? { ...c, status: 'CANCELLED' } : c
      ));
      setSuccess('Campaign cancelled successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error cancelling campaign:', error);
      setError('Failed to cancel campaign. Please try again.');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'sent': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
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
          <h1 className="text-2xl font-bold text-gray-900">Customer Communication</h1>
          <p className="text-gray-600">Manage email and SMS campaigns for your customers</p>
        </div>
        <div className="space-x-3">
          <button
            onClick={() => setShowCreateTemplate(true)}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Create Template
          </button>
          <button
            onClick={() => setShowCreateCampaign(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Create Campaign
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

      {/* Stats Overview */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Campaigns</h3>
            <p className="text-2xl font-bold text-gray-900">{stats.totalCampaigns}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Active Campaigns</h3>
            <p className="text-2xl font-bold text-blue-600">{stats.activeCampaigns}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Emails Sent</h3>
            <p className="text-2xl font-bold text-green-600">{stats.totalEmailsSent}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Avg. Open Rate</h3>
            <p className="text-2xl font-bold text-purple-600">{stats.openRate.toFixed(1)}%</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Avg. Click Rate</h3>
            <p className="text-2xl font-bold text-orange-600">{stats.clickRate.toFixed(1)}%</p>
          </div>
        </div>
      )}

      {/* Campaigns */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Campaigns</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Campaign
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Recipients
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Performance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {campaigns.map((campaign) => (
                <tr key={campaign.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{campaign.name}</div>
                      <div className="text-sm text-gray-500">{campaign.subject}</div>
                      <div className="text-xs text-gray-400">Target: {campaign.targetSegments.join(', ')}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      campaign.type === 'email' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                    }`}>
                      {campaign.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(campaign.status)}`}>
                      {campaign.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {campaign.targetCount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      <div>Sent: {campaign.sentCount}</div>
                      {campaign.type === 'email' && (
                        <>
                          <div>Opened: {campaign.openedCount}</div>
                          <div>Clicked: {campaign.clickedCount}</div>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {campaign.status === 'draft' && (
                      <button
                        onClick={() => sendCampaign(campaign.id)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        Send
                      </button>
                    )}
                    {campaign.status === 'scheduled' && (
                      <button
                        onClick={() => cancelCampaign(campaign.id)}
                        className="text-red-600 hover:text-red-900 mr-3"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      onClick={() => setSelectedCampaign(campaign)}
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

      {/* Templates */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Templates</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Template
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Variables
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
              {templates.map((template) => (
                <tr key={template.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{template.name}</div>
                      <div className="text-sm text-gray-500">{template.subject}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      template.type === 'email' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                    }`}>
                      {template.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1">
                      {template.variables && template.variables.trim() ? 
                        template.variables.split(',').map((variable: string) => (
                          <span
                            key={variable.trim()}
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800"
                          >
                            {variable.trim()}
                          </span>
                        ))
                        : <span className="text-gray-400 text-sm">No variables</span>
                      }
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      template.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {template.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button className="text-blue-600 hover:text-blue-900 mr-3">
                      Edit
                    </button>
                    <button className="text-gray-600 hover:text-gray-900">
                      Duplicate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Campaign Modal */}
      {showCreateCampaign && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Campaign</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Campaign Name</label>
                  <input
                    type="text"
                    value={newCampaign.name}
                    onChange={(e) => setNewCampaign({...newCampaign, name: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    value={newCampaign.description}
                    onChange={(e) => setNewCampaign({...newCampaign, description: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    rows={2}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Type</label>
                  <select
                    value={newCampaign.type}
                    onChange={(e) => setNewCampaign({...newCampaign, type: e.target.value as 'email' | 'sms'})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="email">Email</option>
                    <option value="sms">SMS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Subject</label>
                  <input
                    type="text"
                    value={newCampaign.subject}
                    onChange={(e) => setNewCampaign({...newCampaign, subject: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Content</label>
                  <textarea
                    value={newCampaign.content}
                    onChange={(e) => setNewCampaign({...newCampaign, content: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    rows={4}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Target Segments</label>
                  <select
                    value={newCampaign.targetSegments.join(',')}
                    onChange={(e) => setNewCampaign({...newCampaign, targetSegments: e.target.value.split(',').map(s => s.trim())})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="">Select Segments</option>
                    <option value="All Customers">All Customers</option>
                    <option value="New Customers">New Customers</option>
                    <option value="Active Customers">Active Customers</option>
                    <option value="Inactive Customers">Inactive Customers</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Schedule (Optional)</label>
                  <input
                    type="datetime-local"
                    value={newCampaign.scheduledAt}
                    onChange={(e) => setNewCampaign({...newCampaign, scheduledAt: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateCampaign(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={createCampaign}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Template Modal */}
      {showCreateTemplate && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Template</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Template Name</label>
                  <input
                    type="text"
                    value={newTemplate.name}
                    onChange={(e) => setNewTemplate({...newTemplate, name: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    value={newTemplate.description}
                    onChange={(e) => setNewTemplate({...newTemplate, description: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    rows={2}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Type</label>
                  <select
                    value={newTemplate.type}
                    onChange={(e) => setNewTemplate({...newTemplate, type: e.target.value as 'email' | 'sms'})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="email">Email</option>
                    <option value="sms">SMS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Subject</label>
                  <input
                    type="text"
                    value={newTemplate.subject}
                    onChange={(e) => setNewTemplate({...newTemplate, subject: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    placeholder="Use {{variable}} for dynamic content"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Content</label>
                  <textarea
                    value={newTemplate.content}
                    onChange={(e) => setNewTemplate({...newTemplate, content: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    rows={4}
                    placeholder="Use {{variable}} for dynamic content"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Variables (comma-separated)</label>
                  <input
                    type="text"
                    value={newTemplate.variables}
                    onChange={(e) => setNewTemplate({...newTemplate, variables: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    placeholder="customer_name, order_number, total_amount"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateTemplate(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={createTemplate}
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

export default CustomerCommunication;

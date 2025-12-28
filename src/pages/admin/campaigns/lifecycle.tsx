import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import api, { getCurrentBusinessContext } from '@/lib/api';

interface LifecycleCampaign {
  campaignId: string;
  businessId: string;
  name: string;
  description: string;
  triggerType: string;
  delayMinutes: number;
  messageType: string;
  messageTemplate: string;
  isActive: boolean;
  totalSent: number;
  totalConverted: number;
  conversionRate: number;
  createdAt: string;
}

interface CampaignAnalytics {
  totalScheduled: number;
  totalSent: number;
  totalFailed: number;
  totalOpened: number;
  totalClicked: number;
  totalConverted: number;
  openRate: number;
  clickRate: number;
  conversionRate: number;
}

export default function LifecycleCampaigns() {
  const context = getCurrentBusinessContext();
  const businessId = context?.businessId;
  const [campaigns, setCampaigns] = useState<LifecycleCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<CampaignAnalytics | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    triggerType: 'NewCustomer',
    delayMinutes: 0,
    messageType: 'SMS',
    subject: '',
    messageTemplate: '',
  });

  const triggerTypes = [
    { value: 'NewCustomer', label: '👋 New Customer Welcome', defaultDelay: 0 },
    { value: 'AbandonedCart', label: '🛒 Abandoned Cart', defaultDelay: 60 },
    { value: 'PostPurchase', label: '🎉 Post-Purchase Thank You', defaultDelay: 1440 },
    { value: 'Inactive', label: '😴 Inactive Customer', defaultDelay: 10080 },
    { value: 'Birthday', label: '🎂 Birthday Wishes', defaultDelay: 0 },
    { value: 'Anniversary', label: '🎊 Anniversary', defaultDelay: 0 },
  ];

  const messageTypes = [
    { value: 'SMS', label: '📱 SMS' },
    { value: 'WhatsApp', label: '💬 WhatsApp' },
    { value: 'Email', label: '📧 Email' },
    { value: 'All', label: '🌐 All Channels' },
  ];

  useEffect(() => {
    if (businessId) {
      loadCampaigns();
    }
  }, [businessId]);

  useEffect(() => {
    if (selectedCampaign) {
      loadAnalytics(selectedCampaign);
    }
  }, [selectedCampaign]);

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/api/business/${businessId}/campaigns/lifecycle`);
      setCampaigns(response.data);
    } catch (error) {
      console.error('Error loading campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAnalytics = async (campaignId: string) => {
    try {
      const response = await api.get(
        `/api/business/${businessId}/campaigns/lifecycle/${campaignId}/analytics`
      );
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const handleCreateCampaign = async () => {
    try {
      await api.post(`/api/business/${businessId}/campaigns/lifecycle`, formData);
      alert('Campaign created successfully!');
      setIsCreateDialogOpen(false);
      loadCampaigns();
      resetForm();
    } catch (error) {
      console.error('Error creating campaign:', error);
      alert('Failed to create campaign');
    }
  };

  const handleToggleCampaign = async (campaignId: string, isActive: boolean) => {
    try {
      await api.patch(`/api/business/${businessId}/campaigns/lifecycle/${campaignId}/toggle`, {
        isActive,
      });
      loadCampaigns();
    } catch (error) {
      console.error('Error toggling campaign:', error);
      alert('Failed to toggle campaign');
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    if (!confirm('Are you sure you want to delete this campaign?')) return;

    try {
      await api.delete(`/api/business/${businessId}/campaigns/lifecycle/${campaignId}`);
      alert('Campaign deleted successfully!');
      loadCampaigns();
    } catch (error) {
      console.error('Error deleting campaign:', error);
      alert('Failed to delete campaign');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      triggerType: 'NewCustomer',
      delayMinutes: 0,
      messageType: 'SMS',
      subject: '',
      messageTemplate: '',
    });
  };

  const getDelayDisplay = (minutes: number) => {
    if (minutes === 0) return 'Immediately';
    if (minutes < 60) return `${minutes} minutes`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} hours`;
    return `${Math.floor(minutes / 1440)} days`;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Lifecycle Campaigns</h1>
          <p className="text-gray-600 mt-2">Automate customer journey messages</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button size="lg">+ Create Campaign</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Lifecycle Campaign</DialogTitle>
              <DialogDescription>
                Automatically send messages based on customer actions
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Campaign Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Welcome New Customers"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="What does this campaign do?"
                />
              </div>

              <div>
                <Label htmlFor="triggerType">Trigger Event</Label>
                <Select
                  value={formData.triggerType}
                  onValueChange={(value) => {
                    const trigger = triggerTypes.find((t) => t.value === value);
                    setFormData({
                      ...formData,
                      triggerType: value,
                      delayMinutes: trigger?.defaultDelay || 0,
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {triggerTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="delayMinutes">Delay After Trigger</Label>
                <Input
                  id="delayMinutes"
                  type="number"
                  value={formData.delayMinutes}
                  onChange={(e) =>
                    setFormData({ ...formData, delayMinutes: parseInt(e.target.value) })
                  }
                  placeholder="0"
                />
                <p className="text-xs text-gray-500 mt-1">
                  In minutes. Current: {getDelayDisplay(formData.delayMinutes)}
                </p>
              </div>

              <div>
                <Label htmlFor="messageType">Message Channel</Label>
                <Select
                  value={formData.messageType}
                  onValueChange={(value) => setFormData({ ...formData, messageType: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {messageTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {(formData.messageType === 'Email' || formData.messageType === 'All') && (
                <div>
                  <Label htmlFor="subject">Email Subject</Label>
                  <Input
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="Welcome to our store!"
                  />
                </div>
              )}

              <div>
                <Label htmlFor="messageTemplate">Message Template</Label>
                <Textarea
                  id="messageTemplate"
                  value={formData.messageTemplate}
                  onChange={(e) => setFormData({ ...formData, messageTemplate: e.target.value })}
                  placeholder="Hi {{customer_name}}, welcome to our store!"
                  rows={5}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Available variables: {'{'}
                  {'{'}customer_name{'}'}
                  {'}'}, {'{'}
                  {'{'}customer_email{'}'}
                  {'}'}, {'{'}
                  {'{'}customer_phone{'}'}
                  {'}'}
                </p>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Preview</h4>
                <p className="text-sm">
                  <strong>Trigger:</strong> {triggerTypes.find((t) => t.value === formData.triggerType)?.label}
                </p>
                <p className="text-sm">
                  <strong>Timing:</strong> {getDelayDisplay(formData.delayMinutes)} after trigger
                </p>
                <p className="text-sm">
                  <strong>Channel:</strong> {messageTypes.find((t) => t.value === formData.messageType)?.label}
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateCampaign}>Create Campaign</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Campaign Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Total Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{campaigns.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {campaigns.filter((c) => c.isActive).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Total Sent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {campaigns.reduce((sum, c) => sum + c.totalSent, 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conversions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">
              {campaigns.reduce((sum, c) => sum + c.totalConverted, 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Campaign List */}
      <Card>
        <CardHeader>
          <CardTitle>Your Campaigns</CardTitle>
          <CardDescription>Manage your automated campaigns</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Trigger</TableHead>
                <TableHead>Timing</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Sent</TableHead>
                <TableHead>Conversions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((campaign) => (
                <TableRow key={campaign.campaignId}>
                  <TableCell>
                    <div>
                      <div className="font-semibold">{campaign.name}</div>
                      <div className="text-xs text-gray-500">{campaign.description}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {triggerTypes.find((t) => t.value === campaign.triggerType)?.label}
                    </Badge>
                  </TableCell>
                  <TableCell>{getDelayDisplay(campaign.delayMinutes)}</TableCell>
                  <TableCell>
                    <Badge>{messageTypes.find((t) => t.value === campaign.messageType)?.label}</Badge>
                  </TableCell>
                  <TableCell>{campaign.totalSent}</TableCell>
                  <TableCell>
                    {campaign.totalConverted}{' '}
                    <span className="text-xs text-gray-500">
                      ({campaign.conversionRate.toFixed(1)}%)
                    </span>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={campaign.isActive}
                      onCheckedChange={(checked) =>
                        handleToggleCampaign(campaign.campaignId, checked)
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedCampaign(campaign.campaignId)}
                      >
                        📊 Analytics
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteCampaign(campaign.campaignId)}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Analytics Dialog */}
      {selectedCampaign && analytics && (
        <Dialog open={!!selectedCampaign} onOpenChange={() => setSelectedCampaign(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Campaign Analytics</DialogTitle>
              <DialogDescription>
                Performance metrics for this campaign
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-2xl font-bold">{analytics.totalSent}</div>
                <div className="text-sm text-gray-600">Total Sent</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{analytics.totalFailed}</div>
                <div className="text-sm text-gray-600">Failed</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {analytics.openRate.toFixed(1)}%
                </div>
                <div className="text-sm text-gray-600">Open Rate</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {analytics.clickRate.toFixed(1)}%
                </div>
                <div className="text-sm text-gray-600">Click Rate</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg col-span-2">
                <div className="text-3xl font-bold text-purple-600">
                  {analytics.conversionRate.toFixed(1)}%
                </div>
                <div className="text-sm text-gray-600">Conversion Rate</div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}


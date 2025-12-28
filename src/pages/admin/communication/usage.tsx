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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import RazorpayPayment from '@/components/RazorpayPayment';
import { loadRazorpayScript } from '@/lib/razorpay';

interface CreditBalance {
  businessId: string;
  availableCredits: number;
  totalCreditsUsed: number;
  totalCreditsPurchased: number;
  autoRechargeEnabled: boolean;
  autoRechargeThreshold: number;
  autoRechargeAmount: number;
  billingPlan: string;
  subscriptionTier?: string;
  subscriptionExpiresAt?: string;
  lowBalance: boolean;
  criticalBalance: boolean;
}

interface UsageLog {
  logId: string;
  messageType: string;
  provider: string;
  recipient: string;
  status: string;
  cost: number;
  creditsUsed: number;
  context?: string;
  sentAt: string;
}

interface Transaction {
  transactionId: string;
  transactionType: string;
  creditAmount: number;
  paymentAmount: number;
  status: string;
  createdAt: string;
}

interface UsageSummary {
  monthlyUsage: number;
  monthlyLimit: number;
  remainingForMonth: number;
  resetDate: string;
  estimatedMonthlyCost: number;
}

export default function CommunicationUsage() {
  const context = getCurrentBusinessContext();
  const businessId = context?.businessId;
  const [creditBalance, setCreditBalance] = useState<CreditBalance | null>(null);
  const [usageLogs, setUsageLogs] = useState<UsageLog[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [usageSummary, setUsageSummary] = useState<UsageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchaseAmount, setPurchaseAmount] = useState('1000');
  const [autoRechargeSettings, setAutoRechargeSettings] = useState({
    enabled: false,
    threshold: 100,
    amount: 500,
  });

  useEffect(() => {
    if (businessId) {
      loadData();
      loadRazorpayScript();
    }
  }, [businessId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [balance, logs, txns, summary] = await Promise.all([
        api.get(`/api/business/${businessId}/communication/usage/credits/balance`),
        api.get(`/api/business/${businessId}/communication/usage/logs?pageSize=20`),
        api.get(`/api/business/${businessId}/communication/usage/credits/transactions?pageSize=20`),
        api.get(`/api/business/${businessId}/communication/usage/summary/monthly`),
      ]);

      setCreditBalance(balance.data);
      setUsageLogs(logs.data);
      setTransactions(txns.data);
      setUsageSummary(summary.data);

      if (balance.data) {
        setAutoRechargeSettings({
          enabled: balance.data.autoRechargeEnabled,
          threshold: balance.data.autoRechargeThreshold,
          amount: balance.data.autoRechargeAmount,
        });
      }
    } catch (error) {
      console.error('Error loading usage data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = () => {
    alert('Credits purchased successfully! 🎉');
    loadData();
  };

  const handlePaymentError = (error: string) => {
    alert(`Payment failed: ${error}`);
  };

  const handleUpdateAutoRecharge = async () => {
    try {
      await api.put(`/api/business/${businessId}/communication/usage/credits/auto-recharge`, {
        enabled: autoRechargeSettings.enabled,
        threshold: autoRechargeSettings.threshold,
        amount: autoRechargeSettings.amount,
      });

      alert('Auto-recharge settings updated!');
      loadData();
    } catch (error) {
      console.error('Error updating auto-recharge:', error);
      alert('Failed to update auto-recharge settings');
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      Sent: 'default',
      Delivered: 'secondary',
      Failed: 'destructive',
      Pending: 'outline',
    };
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Communication Usage & Billing</h1>
      </div>

      {/* Credit Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Available Credits</CardTitle>
            <CardDescription>Current balance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-blue-600">
              {creditBalance?.availableCredits || 0}
            </div>
            {creditBalance?.lowBalance && (
              <Alert className="mt-4">
                <AlertDescription>
                  {creditBalance.criticalBalance ? '⚠️ Critical' : '⚠️ Low'} balance. Purchase more credits.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Total Used</CardTitle>
            <CardDescription>All time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-gray-600">
              {creditBalance?.totalCreditsUsed || 0}
            </div>
            <p className="text-sm text-gray-500 mt-2">
              ≈ ₹{((creditBalance?.totalCreditsUsed || 0) * 0.50).toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>This Month</CardTitle>
            <CardDescription>Usage summary</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-green-600">
              {usageSummary?.monthlyUsage || 0}
            </div>
            <p className="text-sm text-gray-500 mt-2">
              Cost: ₹{usageSummary?.estimatedMonthlyCost.toFixed(2) || '0.00'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="purchase" className="space-y-6">
        <TabsList>
          <TabsTrigger value="purchase">Purchase Credits</TabsTrigger>
          <TabsTrigger value="usage">Usage Logs</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="settings">Auto-Recharge</TabsTrigger>
        </TabsList>

        {/* Purchase Credits Tab */}
        <TabsContent value="purchase">
          <Card>
            <CardHeader>
              <CardTitle>Purchase Credits</CardTitle>
              <CardDescription>1 credit = ₹0.50 | SMS: 1 credit | WhatsApp: 2 credits | Email: 1 credit</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="credits">Number of Credits</Label>
                <Input
                  id="credits"
                  type="number"
                  value={purchaseAmount}
                  onChange={(e) => setPurchaseAmount(e.target.value)}
                  placeholder="1000"
                />
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-lg font-semibold">
                  Total Amount: ₹{(parseInt(purchaseAmount || '0') * 0.50).toFixed(2)}
                </p>
                <p className="text-sm text-gray-600 mt-2">
                  You'll get: {purchaseAmount} credits
                </p>
                <p className="text-sm text-gray-600">
                  Can send: {purchaseAmount} SMS or {Math.floor(parseInt(purchaseAmount || '0') / 2)} WhatsApp messages
                </p>
              </div>
              <RazorpayPayment
                businessId={businessId || ''}
                creditAmount={parseInt(purchaseAmount || '0')}
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
              />
              <p className="text-xs text-gray-500 text-center">
                Payment powered by Razorpay. 18% GST will be added.
              </p>
            </CardContent>
          </Card>

          {/* Subscription Plans */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic</CardTitle>
                <CardDescription>For small businesses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-4">₹999/month</div>
                <ul className="space-y-2 text-sm">
                  <li>✓ 500 SMS messages</li>
                  <li>✓ 200 WhatsApp messages</li>
                  <li>✓ Unlimited Email</li>
                  <li>✓ Basic Analytics</li>
                </ul>
                <Button className="w-full mt-4" variant="outline">Upgrade to Basic</Button>
              </CardContent>
            </Card>

            <Card className="border-2 border-blue-500">
              <CardHeader>
                <CardTitle>Pro</CardTitle>
                <CardDescription>Most popular</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-4">₹2,999/month</div>
                <ul className="space-y-2 text-sm">
                  <li>✓ 2000 SMS messages</li>
                  <li>✓ 1000 WhatsApp messages</li>
                  <li>✓ Unlimited Email</li>
                  <li>✓ Lifecycle Campaigns</li>
                  <li>✓ Advanced Analytics</li>
                </ul>
                <Button className="w-full mt-4">Upgrade to Pro</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Enterprise</CardTitle>
                <CardDescription>For large businesses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-4">₹9,999/month</div>
                <ul className="space-y-2 text-sm">
                  <li>✓ Unlimited SMS</li>
                  <li>✓ Unlimited WhatsApp</li>
                  <li>✓ Unlimited Email</li>
                  <li>✓ AI Insights</li>
                  <li>✓ Dedicated Support</li>
                </ul>
                <Button className="w-full mt-4" variant="outline">Contact Sales</Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Usage Logs Tab */}
        <TabsContent value="usage">
          <Card>
            <CardHeader>
              <CardTitle>Recent Usage</CardTitle>
              <CardDescription>Last 20 messages sent</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Context</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usageLogs.map((log) => (
                    <TableRow key={log.logId}>
                      <TableCell>{new Date(log.sentAt).toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{log.messageType}</Badge>
                      </TableCell>
                      <TableCell>{log.provider}</TableCell>
                      <TableCell className="font-mono text-xs">{log.recipient}</TableCell>
                      <TableCell>{getStatusBadge(log.status)}</TableCell>
                      <TableCell>{log.creditsUsed}</TableCell>
                      <TableCell className="text-xs text-gray-500">{log.context || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>Credit purchases and adjustments</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((txn) => (
                    <TableRow key={txn.transactionId}>
                      <TableCell>{new Date(txn.createdAt).toLocaleString()}</TableCell>
                      <TableCell>{txn.transactionType}</TableCell>
                      <TableCell className="font-semibold text-green-600">
                        +{txn.creditAmount}
                      </TableCell>
                      <TableCell>₹{txn.paymentAmount.toFixed(2)}</TableCell>
                      <TableCell>{getStatusBadge(txn.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Auto-Recharge Settings Tab */}
        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Auto-Recharge Settings</CardTitle>
              <CardDescription>Automatically top up when credits run low</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="auto-recharge">Enable Auto-Recharge</Label>
                  <p className="text-sm text-gray-500">Automatically purchase credits when balance is low</p>
                </div>
                <Switch
                  id="auto-recharge"
                  checked={autoRechargeSettings.enabled}
                  onCheckedChange={(checked) =>
                    setAutoRechargeSettings({ ...autoRechargeSettings, enabled: checked })
                  }
                />
              </div>

              {autoRechargeSettings.enabled && (
                <>
                  <div>
                    <Label htmlFor="threshold">Recharge When Below (credits)</Label>
                    <Input
                      id="threshold"
                      type="number"
                      value={autoRechargeSettings.threshold}
                      onChange={(e) =>
                        setAutoRechargeSettings({
                          ...autoRechargeSettings,
                          threshold: parseInt(e.target.value),
                        })
                      }
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Trigger recharge when credits fall below this amount
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="amount">Recharge Amount (credits)</Label>
                    <Input
                      id="amount"
                      type="number"
                      value={autoRechargeSettings.amount}
                      onChange={(e) =>
                        setAutoRechargeSettings({
                          ...autoRechargeSettings,
                          amount: parseInt(e.target.value),
                        })
                      }
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      How many credits to add (Cost: ₹{(autoRechargeSettings.amount * 0.50).toFixed(2)})
                    </p>
                  </div>
                </>
              )}

              <Button onClick={handleUpdateAutoRecharge} className="w-full">
                Save Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}


import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '../../../lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

interface LoyaltyTier {
  id: string;
  name: string;
  description: string;
  minimumPoints: number;
  discountPercentage: number;
  isActive: boolean;
  createdAt: string;
  customerCount: number;
}

interface LoyaltyCustomer {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  tierId: string;
  tierName: string;
  points: number;
  totalPointsEarned: number;
  totalPointsRedeemed: number;
  joinedAt: string;
  lastActivity: string;
  rewards: LoyaltyReward[];
}

interface LoyaltyReward {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  discountAmount: number;
  type: string;
  isActive: boolean;
  createdAt: string;
  redemptionCount: number;
}

const CustomerLoyaltyPage: React.FC = () => {
  const [tiers, setTiers] = useState<LoyaltyTier[]>([]);
  const [customers, setCustomers] = useState<LoyaltyCustomer[]>([]);
  const [rewards, setRewards] = useState<LoyaltyReward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { format } = useCurrencyFormatter();
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'tiers' | 'customers' | 'rewards'>('overview');
  
  // Modal states
  const [showAddTierModal, setShowAddTierModal] = useState(false);
  const [showAddRewardModal, setShowAddRewardModal] = useState(false);
  
  // Form states
  const [tierForm, setTierForm] = useState({
    name: '',
    description: '',
    minimumPoints: 0,
    discountPercentage: 0
  });
  
  const [rewardForm, setRewardForm] = useState({
    name: '',
    description: '',
    pointsCost: 0,
    discountAmount: 0,
    type: 'DISCOUNT'
  });



  useEffect(() => {
    loadLoyaltyData();
  }, []);

  const loadLoyaltyData = async () => {
    try {
      setLoading(true);
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        console.error('No business context available');
        setTiers([]);
        setCustomers([]);
        setRewards([]);
        return;
      }

      const [tiersRes, customersRes, rewardsRes] = await Promise.all([
        api.get(`/api/admin/customers/loyalty/tiers?businessId=${context.businessId}`),
        api.get(`/api/admin/customers/loyalty/customers?businessId=${context.businessId}`),
        api.get(`/api/admin/customers/loyalty/rewards?businessId=${context.businessId}`)
      ]);
      
      console.log('Loyalty API responses:', { tiers: tiersRes.data, customers: customersRes.data, rewards: rewardsRes.data });
      
      setTiers(tiersRes.data || []);
      setCustomers(customersRes.data || []);
      setRewards(rewardsRes.data || []);
    } catch (err) {
      console.error('Error loading loyalty data:', err);
      setTiers([]);
      setCustomers([]);
      setRewards([]);
    } finally {
      setLoading(false);
    }
  };

  const getTierColor = (tierName: string) => {
    // Map tier names to colors since we don't have color in the backend DTO
    const colorMap: { [key: string]: string } = {
      'Bronze': '#CD7F32',
      'Silver': '#C0C0C0', 
      'Gold': '#FFD700',
      'Platinum': '#E5E4E2'
    };
    return colorMap[tierName] || '#6B7280';
  };

  const handleCreateTier = async () => {
    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      if (!tierForm.name || !tierForm.description) {
        setError('Please fill in all required fields');
        return;
      }

      const response = await api.post(`/api/admin/customers/loyalty/tiers?businessId=${context.businessId}`, tierForm);
      setSuccess('Loyalty tier created successfully');
      setShowAddTierModal(false);
      setTierForm({ name: '', description: '', minimumPoints: 0, discountPercentage: 0 });
      loadLoyaltyData(); // Reload data
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create loyalty tier');
    }
  };

  const handleCreateReward = async () => {
    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      if (!rewardForm.name || !rewardForm.description) {
        setError('Please fill in all required fields');
        return;
      }

      const response = await api.post(`/api/admin/customers/loyalty/rewards?businessId=${context.businessId}`, rewardForm);
      setSuccess('Loyalty reward created successfully');
      setShowAddRewardModal(false);
      setRewardForm({ name: '', description: '', pointsCost: 0, discountAmount: 0, type: 'DISCOUNT' });
      loadLoyaltyData(); // Reload data
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create loyalty reward');
    }
  };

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
        <h1 className="text-2xl font-bold text-gray-900">Customer Loyalty Program</h1>
                 <div className="flex space-x-2">
           <button 
             onClick={() => setShowAddTierModal(true)}
             className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
           >
             Add Tier
           </button>
           <button 
             onClick={() => setShowAddRewardModal(true)}
             className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
           >
             Add Reward
           </button>
         </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Overview' },
            { id: 'tiers', name: 'Loyalty Tiers' },
            { id: 'customers', name: 'Customers' },
            { id: 'rewards', name: 'Rewards' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Members</p>
                <p className="text-2xl font-semibold text-gray-900">{customers.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Points Issued</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {customers.reduce((sum, customer) => sum + customer.totalPointsEarned, 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Active Rewards</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {rewards.filter(r => r.isActive).length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Revenue</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {format(customers.reduce((sum, customer) => sum + (customer.totalPointsEarned * 0.01), 0))}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tiers Tab */}
      {activeTab === 'tiers' && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Loyalty Tiers</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tiers.map((tier) => (
                <div key={tier.id} className="border rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center">
                                             <div 
                         className="w-4 h-4 rounded-full mr-3"
                         style={{ backgroundColor: getTierColor(tier.name) }}
                       ></div>
                      <h3 className="text-lg font-semibold text-gray-900">{tier.name}</h3>
                    </div>
                    <span className={`px-3 py-1 rounded text-sm ${
                      tier.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {tier.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-gray-600 mb-4">{tier.description}</p>
                  <div className="space-y-2">
                                         <p className="text-sm text-gray-500">
                       Points Required: {tier.minimumPoints.toLocaleString()}
                     </p>
                     <p className="text-sm text-gray-500">
                       Discount: {tier.discountPercentage}%
                     </p>
                     <p className="text-sm text-gray-500">
                       Customers: {tier.customerCount}
                     </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Customers Tab */}
      {activeTab === 'customers' && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Loyalty Customers</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tier
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Points
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Spent
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{customer.customerName}</div>
                          <div className="text-sm text-gray-500">{customer.customerEmail}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                                                 <span 
                           className="inline-flex px-2 py-1 text-xs font-semibold rounded-full text-white"
                           style={{ backgroundColor: getTierColor(customer.tierName) }}
                         >
                           {customer.tierName}
                         </span>
                       </td>
                       <td className="px-6 py-4 whitespace-nowrap">
                         <div>
                           <div className="text-sm text-gray-900">{customer.points.toLocaleString()} available</div>
                           <div className="text-sm text-gray-500">{customer.totalPointsEarned.toLocaleString()} total earned</div>
                         </div>
                       </td>
                       <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                         {format(customer.totalPointsEarned * 0.01)}
                       </td>
                       <td className="px-6 py-4 whitespace-nowrap">
                         <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full text-green-600 bg-green-100">
                           Active
                         </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Rewards Tab */}
      {activeTab === 'rewards' && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Loyalty Rewards</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rewards.map((reward) => (
                <div key={reward.id} className="border rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">{reward.name}</h3>
                    <span className={`px-3 py-1 rounded text-sm ${
                      reward.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {reward.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-gray-600 mb-4">{reward.description}</p>
                  <div className="space-y-2">
                    <p className="text-sm text-gray-500">
                      Points Cost: {reward.pointsCost.toLocaleString()}
                    </p>
                                         {reward.discountAmount > 0 && (
                       <p className="text-sm text-gray-500">
                         Discount: ${reward.discountAmount}
                       </p>
                     )}
                     <p className="text-sm text-gray-500">
                       Type: {reward.type}
                     </p>
                     <p className="text-sm text-gray-500">
                       Redemptions: {reward.redemptionCount}
                     </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

             {/* Add Tier Modal */}
       {showAddTierModal && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
           <div className="bg-white p-6 rounded-lg w-full max-w-md">
             <h3 className="text-lg font-semibold mb-4">Add Loyalty Tier</h3>
             <div className="space-y-4">
               <div>
                 <label className="block text-sm font-medium text-gray-700">Tier Name *</label>
                 <input
                   type="text"
                   value={tierForm.name}
                   onChange={(e) => setTierForm({...tierForm, name: e.target.value})}
                   className="mt-1 block w-full border rounded-md px-3 py-2"
                   placeholder="e.g., Bronze, Silver, Gold"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700">Description *</label>
                 <textarea
                   value={tierForm.description}
                   onChange={(e) => setTierForm({...tierForm, description: e.target.value})}
                   className="mt-1 block w-full border rounded-md px-3 py-2"
                   rows={3}
                   placeholder="Describe the tier benefits"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700">Minimum Points Required</label>
                 <input
                   type="number"
                   value={tierForm.minimumPoints}
                   onChange={(e) => setTierForm({...tierForm, minimumPoints: parseInt(e.target.value) || 0})}
                   className="mt-1 block w-full border rounded-md px-3 py-2"
                   min="0"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700">Discount Percentage (%)</label>
                 <input
                   type="number"
                   value={tierForm.discountPercentage}
                   onChange={(e) => setTierForm({...tierForm, discountPercentage: parseFloat(e.target.value) || 0})}
                   className="mt-1 block w-full border rounded-md px-3 py-2"
                   min="0"
                   max="100"
                   step="0.1"
                 />
               </div>
             </div>
             <div className="flex justify-end space-x-3 mt-6">
               <button
                 onClick={() => {
                   setShowAddTierModal(false);
                   setTierForm({ name: '', description: '', minimumPoints: 0, discountPercentage: 0 });
                 }}
                 className="px-4 py-2 border rounded-md hover:bg-gray-50"
               >
                 Cancel
               </button>
               <button
                 onClick={handleCreateTier}
                 className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
               >
                 Create Tier
               </button>
             </div>
           </div>
         </div>
       )}

       {/* Add Reward Modal */}
       {showAddRewardModal && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
           <div className="bg-white p-6 rounded-lg w-full max-w-md">
             <h3 className="text-lg font-semibold mb-4">Add Loyalty Reward</h3>
             <div className="space-y-4">
               <div>
                 <label className="block text-sm font-medium text-gray-700">Reward Name *</label>
                 <input
                   type="text"
                   value={rewardForm.name}
                   onChange={(e) => setRewardForm({...rewardForm, name: e.target.value})}
                   className="mt-1 block w-full border rounded-md px-3 py-2"
                   placeholder="e.g., 10% Off Next Purchase"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700">Description *</label>
                 <textarea
                   value={rewardForm.description}
                   onChange={(e) => setRewardForm({...rewardForm, description: e.target.value})}
                   className="mt-1 block w-full border rounded-md px-3 py-2"
                   rows={3}
                   placeholder="Describe the reward"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700">Points Cost</label>
                 <input
                   type="number"
                   value={rewardForm.pointsCost}
                   onChange={(e) => setRewardForm({...rewardForm, pointsCost: parseInt(e.target.value) || 0})}
                   className="mt-1 block w-full border rounded-md px-3 py-2"
                   min="0"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700">Reward Type</label>
                 <select
                   value={rewardForm.type}
                   onChange={(e) => setRewardForm({...rewardForm, type: e.target.value})}
                   className="mt-1 block w-full border rounded-md px-3 py-2"
                 >
                   <option value="DISCOUNT">Discount</option>
                   <option value="FREE_SHIPPING">Free Shipping</option>
                   <option value="FREE_PRODUCT">Free Product</option>
                   <option value="STORE_CREDIT">Store Credit</option>
                 </select>
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700">Discount Amount ($)</label>
                 <input
                   type="number"
                   value={rewardForm.discountAmount}
                   onChange={(e) => setRewardForm({...rewardForm, discountAmount: parseFloat(e.target.value) || 0})}
                   className="mt-1 block w-full border rounded-md px-3 py-2"
                   min="0"
                   step="0.01"
                 />
               </div>
             </div>
             <div className="flex justify-end space-x-3 mt-6">
               <button
                 onClick={() => {
                   setShowAddRewardModal(false);
                   setRewardForm({ name: '', description: '', pointsCost: 0, discountAmount: 0, type: 'DISCOUNT' });
                 }}
                 className="px-4 py-2 border rounded-md hover:bg-gray-50"
               >
                 Cancel
               </button>
               <button
                 onClick={handleCreateReward}
                 className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
               >
                 Create Reward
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

export default CustomerLoyaltyPage;

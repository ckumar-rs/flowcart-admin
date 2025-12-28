import React, { useState, useEffect } from 'react';
import { getCurrentBusinessContext } from '../../lib/api';
import VersionInfoComponent from '../../components/VersionInfo';
import { 
  getServerVersionInfo, 
  getClientVersion, 
  checkVersionCompatibility,
  logClientVersion,
  WEB_ADMIN_VERSION
} from '../../lib/version';
import type { VersionInfo, VersionCompatibility } from '../../lib/version';

const VersionPage: React.FC = () => {
  const [serverVersion, setServerVersion] = useState<VersionInfo | null>(null);
  const [compatibility, setCompatibility] = useState<VersionCompatibility | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [clientVersion, setClientVersion] = useState(getClientVersion());
  const context = getCurrentBusinessContext();

  useEffect(() => {
    loadVersionInfo();
  }, []);

  const loadVersionInfo = async () => {
    setIsLoading(true);
    try {
      // Get server version info
      const serverInfo = await getServerVersionInfo();
      setServerVersion(serverInfo);

      // Check compatibility
      const compat = await checkVersionCompatibility();
      setCompatibility(compat);

      // Log client version
      await logClientVersion();
      setLastChecked(new Date());
    } catch (error) {
      console.error('Failed to load version information:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (isCompatible: boolean) => {
    return isCompatible ? 'text-green-600' : 'text-red-600';
  };

  const getStatusIcon = (isCompatible: boolean) => {
    return isCompatible ? (
      <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ) : (
      <svg className="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
      </svg>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-600">Loading version information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Version Information</h1>
          <p className="mt-2 text-gray-600">
            Monitor and manage version compatibility across the FlowCart platform
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Client Version Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Client Information</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Application:</span>
                <span className="text-sm text-gray-900">{WEB_ADMIN_VERSION.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Version:</span>
                <span className="text-sm text-gray-900">{WEB_ADMIN_VERSION.version}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Build Number:</span>
                <span className="text-sm text-gray-900">{WEB_ADMIN_VERSION.buildNumber}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Environment:</span>
                <span className="text-sm text-gray-900">{WEB_ADMIN_VERSION.environment}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Deployment ID:</span>
                <span className="text-sm text-gray-900 font-mono">{WEB_ADMIN_VERSION.deploymentId}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Device Info:</span>
                <span className="text-sm text-gray-900">{clientVersion.deviceInfo}</span>
              </div>
            </div>
          </div>

          {/* Server Version Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Server Information</h2>
            {serverVersion ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Application:</span>
                  <span className="text-sm text-gray-900">{serverVersion.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Version:</span>
                  <span className="text-sm text-gray-900">{serverVersion.version}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Build Number:</span>
                  <span className="text-sm text-gray-900">{serverVersion.buildNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Environment:</span>
                  <span className="text-sm text-gray-900">{serverVersion.environment}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">API Version:</span>
                  <span className="text-sm text-gray-900">{serverVersion.apiVersion}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Database Version:</span>
                  <span className="text-sm text-gray-900">{serverVersion.databaseVersion}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Server Time:</span>
                  <span className="text-sm text-gray-900">
                    {serverVersion.serverTime
                      ? new Date(serverVersion.serverTime).toLocaleString()
                      : 'Not Available'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <svg className="h-12 w-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-gray-500">Unable to fetch server information</p>
              </div>
            )}
          </div>

          {/* Compatibility Status Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Compatibility Status</h2>
            {compatibility ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Status:</span>
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(compatibility.isCompatible)}
                    <span className={`text-sm font-medium ${getStatusColor(compatibility.isCompatible)}`}>
                      {compatibility.isCompatible ? 'Compatible' : 'Incompatible'}
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Current Version:</span>
                  <span className="text-sm text-gray-900">{compatibility.currentVersion}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Minimum Version:</span>
                  <span className="text-sm text-gray-900">{compatibility.minimumVersion}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Recommended Version:</span>
                  <span className="text-sm text-gray-900">{compatibility.recommendedVersion}</span>
                </div>
                {compatibility.updateMessage && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                    <p className="text-sm text-blue-800">{compatibility.updateMessage}</p>
                  </div>
                )}
                {compatibility.forceUpdate && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-800 font-medium">Update Required</p>
                    <p className="text-sm text-red-700 mt-1">
                      This version is no longer supported. Please update immediately.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <svg className="h-12 w-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-gray-500">Unable to check compatibility</p>
              </div>
            )}
          </div>

          {/* System Information Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">System Information</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">User Agent:</span>
                <span className="text-sm text-gray-900 max-w-xs truncate" title={clientVersion.userAgent}>
                  {clientVersion.userAgent}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Platform:</span>
                <span className="text-sm text-gray-900">{clientVersion.platform}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Last Check:</span>
                <span className="text-sm text-gray-900">
                  {lastChecked ? lastChecked.toLocaleString() : 'Never'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Business ID:</span>
                <span className="text-sm text-gray-900 font-mono">
                  {context?.businessId || 'Not Available'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Version Info Component */}
        <div className="mt-8">
          <VersionInfoComponent showDetails={true} showCompatibility={true} />
        </div>

        {/* Actions */}
        <div className="mt-8 flex justify-center">
          <button
            onClick={loadVersionInfo}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh Version Information
          </button>
        </div>
      </div>
    </div>
  );
};

export default VersionPage;

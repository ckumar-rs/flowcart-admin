import React, { useState, useEffect } from 'react';
import { 
  VersionInfo, 
  ClientVersion, 
  VersionCompatibility, 
  WEB_ADMIN_VERSION,
  getClientVersion,
  checkVersionCompatibility,
  getServerVersionInfo,
  logClientVersion,
  isUpdateRequired,
  getVersionDisplay,
  getFullVersionInfo
} from '../lib/version';

interface VersionInfoProps {
  showDetails?: boolean;
  showCompatibility?: boolean;
  className?: string;
}

const VersionInfoComponent: React.FC<VersionInfoProps> = ({ 
  showDetails = false, 
  showCompatibility = true,
  className = "" 
}) => {
  const [serverVersion, setServerVersion] = useState<VersionInfo | null>(null);
  const [compatibility, setCompatibility] = useState<VersionCompatibility | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  useEffect(() => {
    checkVersions();
  }, []);

  const checkVersions = async () => {
    setIsLoading(true);
    try {
      // Get server version info
      const serverInfo = await getServerVersionInfo();
      setServerVersion(serverInfo);

      // Check compatibility
      if (showCompatibility) {
        const compat = await checkVersionCompatibility();
        setCompatibility(compat);
      }

      // Log client version
      await logClientVersion();
      setLastChecked(new Date());
    } catch (error) {
      console.error('Version check failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getCompatibilityIcon = () => {
    if (!compatibility) return (
      <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    );
    
    if (isUpdateRequired(compatibility)) {
      return (
        <svg className="h-4 w-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      );
    }
    
    return (
      <svg className="h-4 w-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    );
  };

  const getCompatibilityText = () => {
    if (!compatibility) return "Checking compatibility...";
    
    if (isUpdateRequired(compatibility)) {
      return compatibility.forceUpdate ? "Update Required" : "Version Incompatible";
    }
    
    return "Up to Date";
  };

  const getCompatibilityColor = () => {
    if (!compatibility) return "text-gray-500";
    
    if (isUpdateRequired(compatibility)) {
      return "text-red-600";
    }
    
    return "text-green-600";
  };

  return (
    <div className={`bg-white rounded-lg border p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Version Information</h3>
        <button
          onClick={checkVersions}
          disabled={isLoading}
          className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
        >
          <svg className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>Refresh</span>
        </button>
      </div>

      {/* Client Version */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Client Version:</span>
          <span className="text-sm text-gray-900">{getVersionDisplay()}</span>
        </div>

        {/* Server Version */}
        {serverVersion && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Server Version:</span>
            <span className="text-sm text-gray-900">
              {serverVersion.version} ({serverVersion.buildNumber})
            </span>
          </div>
        )}

        {/* Compatibility Status */}
        {showCompatibility && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Status:</span>
            <div className="flex items-center space-x-2">
              {getCompatibilityIcon()}
              <span className={`text-sm font-medium ${getCompatibilityColor()}`}>
                {getCompatibilityText()}
              </span>
            </div>
          </div>
        )}

        {/* Last Checked */}
        {lastChecked && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Last Checked:</span>
            <span className="text-sm text-gray-500">
              {lastChecked.toLocaleTimeString()}
            </span>
          </div>
        )}
      </div>

      {/* Detailed Information */}
      {showDetails && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <h4 className="text-sm font-medium text-gray-900 mb-2">Details</h4>
          <div className="space-y-2 text-xs text-gray-600">
            <div>
              <span className="font-medium">Client:</span> {getFullVersionInfo()}
            </div>
            {serverVersion && (
              <div>
                <span className="font-medium">Server:</span> {serverVersion.name} v{serverVersion.version} - {serverVersion.environment}
              </div>
            )}
            {compatibility && (
              <div>
                <span className="font-medium">Minimum Version:</span> {compatibility.minimumVersion}
              </div>
            )}
            {compatibility && compatibility.updateMessage && (
              <div>
                <span className="font-medium">Message:</span> {compatibility.updateMessage}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Update Warning */}
      {compatibility && isUpdateRequired(compatibility) && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="flex items-start space-x-2">
            <svg className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <div className="text-sm">
              <p className="font-medium text-red-800">
                {compatibility.forceUpdate ? 'Update Required' : 'Version Incompatible'}
              </p>
              <p className="text-red-700 mt-1">
                {compatibility.updateMessage || 'Please update to the latest version for optimal performance and security.'}
              </p>
              {compatibility.updateUrl && (
                <a
                  href={compatibility.updateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-2 text-sm font-medium text-red-800 hover:text-red-900 underline"
                >
                  Download Update
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VersionInfoComponent;

import api from './api';

export interface VersionInfo {
  name: string;
  version: string;
  buildNumber: string;
  releaseDate: string;
  environment: string;
  deploymentId: string;
  serverTime?: string;
  apiVersion?: string;
  databaseVersion?: string;
  isCompatible?: boolean;
  minimumClientVersion?: string;
  recommendedClientVersion?: string;
  updateMessage?: string;
  forceUpdate?: boolean;
  updateUrl?: string;
}

export interface ClientVersion {
  platform: string;
  version: string;
  buildNumber: string;
  deviceInfo: string;
  userAgent: string;
  lastCheck: Date;
}

export interface VersionCompatibility {
  isCompatible: boolean;
  currentVersion: string;
  minimumVersion: string;
  recommendedVersion: string;
  updateMessage: string;
  forceUpdate: boolean;
  updateUrl: string;
  supportedVersions: string[];
}

// Web Admin Version Configuration
export const WEB_ADMIN_VERSION: VersionInfo = {
  name: "FlowCart Web Admin",
  version: "1.0.0",
  buildNumber: "2024.1.1",
  releaseDate: "2024-01-01",
  environment: process.env.NODE_ENV || "development",
  deploymentId: "flowcart-web-v1.0.0-20240101"
};

// Get client version information
export function getClientVersion(): ClientVersion {
  return {
    platform: "Web",
    version: WEB_ADMIN_VERSION.version,
    buildNumber: WEB_ADMIN_VERSION.buildNumber,
    deviceInfo: getDeviceInfo(),
    userAgent: navigator.userAgent,
    lastCheck: new Date()
  };
}

// Get device information
function getDeviceInfo(): string {
  const screen = window.screen;
  const viewport = {
    width: window.innerWidth,
    height: window.innerHeight
  };
  
  return `${screen.width}x${screen.height} (${viewport.width}x${viewport.height})`;
}

// Check version compatibility with server
export async function checkVersionCompatibility(): Promise<VersionCompatibility> {
  try {
    const clientVersion = getClientVersion();
    const response = await api.post<VersionCompatibility>('/api/version/check-compatibility', clientVersion);
    return response.data;
  } catch (error) {
    console.error('Version compatibility check failed:', error);
    return {
      isCompatible: true,
      currentVersion: WEB_ADMIN_VERSION.version,
      minimumVersion: "1.0.0",
      recommendedVersion: "1.0.0",
      updateMessage: "Version check failed",
      forceUpdate: false,
      updateUrl: "",
      supportedVersions: ["1.0.0"]
    };
  }
}

// Get server version information
export async function getServerVersionInfo(): Promise<VersionInfo | null> {
  try {
    const response = await api.get<VersionInfo>('/api/version');
    return response.data;
  } catch (error) {
    console.error('Failed to get server version info:', error);
    return null;
  }
}

// Log client version to server
export async function logClientVersion(): Promise<boolean> {
  try {
    const clientVersion = getClientVersion();
    await api.post('/api/version/log-version', clientVersion);
    return true;
  } catch (error) {
    console.error('Failed to log client version:', error);
    return false;
  }
}

// Check if update is required
export function isUpdateRequired(compatibility: VersionCompatibility): boolean {
  return compatibility.forceUpdate || !compatibility.isCompatible;
}

// Get version display string
export function getVersionDisplay(): string {
  return `${WEB_ADMIN_VERSION.version} (${WEB_ADMIN_VERSION.buildNumber})`;
}

// Get full version info for display
export function getFullVersionInfo(): string {
  return `${WEB_ADMIN_VERSION.name} v${WEB_ADMIN_VERSION.version} - Build ${WEB_ADMIN_VERSION.buildNumber} - ${WEB_ADMIN_VERSION.environment}`;
}

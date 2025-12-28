import React from 'react';
import { getVersionDisplay } from '../lib/version';

interface VersionDisplayProps {
  className?: string;
}

const VersionDisplay: React.FC<VersionDisplayProps> = ({ className = "" }) => {
  return (
    <div className={`text-xs text-gray-500 ${className}`}>
      v{getVersionDisplay()}
    </div>
  );
};

export default VersionDisplay;

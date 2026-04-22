'use client';
import { AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useState } from 'react';

interface AlertBannerProps {
  type: 'error' | 'warning' | 'info' | 'success';
  message: string;
  onClose?: () => void;
}

const config = {
  error:   { icon: XCircle,       bg: 'bg-red-50',    border: 'border-red-300',  text: 'text-red-800',   iconColor: 'text-red-500' },
  warning: { icon: AlertTriangle, bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-orange-800', iconColor: 'text-orange-500' },
  info:    { icon: Info,          bg: 'bg-blue-50',   border: 'border-blue-300', text: 'text-blue-800',  iconColor: 'text-blue-500' },
  success: { icon: Info,          bg: 'bg-green-50',  border: 'border-green-300', text: 'text-green-800', iconColor: 'text-green-500' },
};

export default function AlertBanner({ type, message, onClose }: AlertBannerProps) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  const { icon: Icon, bg, border, text, iconColor } = config[type];

  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border ${bg} ${border} animate-slide-in`}>
      <Icon size={16} className={`${iconColor} mt-0.5 flex-shrink-0`} />
      <p className={`flex-1 text-sm ${text}`}>{message}</p>
      {onClose && (
        <button
          onClick={() => { setVisible(false); onClose(); }}
          className={`${iconColor} hover:opacity-70 transition-opacity`}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

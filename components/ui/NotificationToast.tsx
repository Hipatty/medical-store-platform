"use client";

import { useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

interface NotificationToastProps {
  isOpen: boolean;
  type?: ToastType;
  title?: string;
  message: string;
  onClose: () => void;
  duration?: number;
}

export default function NotificationToast({
  isOpen,
  type = "success",
  title,
  message,
  onClose,
  duration = 4000,
}: NotificationToastProps) {
  useEffect(() => {
    if (!isOpen || duration <= 0) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [isOpen, duration, onClose]);

  if (!isOpen) return null;

  const styles = {
    success: {
      container: "border-medical-green-200 bg-medical-green-50 text-medical-green-900",
      icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-medical-green-600" />,
    },
    error: {
      container: "border-red-200 bg-red-50 text-red-900",
      icon: <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />,
    },
    info: {
      container: "border-medical-blue-200 bg-medical-blue-50 text-medical-blue-900",
      icon: <Info className="h-5 w-5 shrink-0 text-medical-blue-600" />,
    },
  };

  const current = styles[type];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md sm:left-auto sm:right-6 sm:bottom-6"
    >
      <div
        className={`flex items-start gap-3 rounded-2xl border p-4 shadow-lg ${current.container}`}
      >
        <div className="mt-0.5">{current.icon}</div>
        <div className="min-w-0 flex-1">
          {title && <p className="text-sm font-semibold">{title}</p>}
          <p className="text-xs leading-relaxed sm:text-sm">{message}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="rounded-lg p-1 opacity-70 transition-opacity hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
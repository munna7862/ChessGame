import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_TOAST_DURATION_MS,
  MAX_VISIBLE_TOASTS,
  ToastContext,
  type ToastContextValue,
  type ToastItem,
  type ToastOptions,
} from "./toastContext";
import { usePhoneLayout } from "../hooks/usePhoneLayout";
import "./Toast.css";

interface ToastMessageProps {
  readonly toast: ToastItem;
  readonly onDismiss: (id: number) => void;
}

const ToastMessage: React.FC<ToastMessageProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), toast.durationMs);
    return () => clearTimeout(timer);
  }, [toast.id, toast.durationMs, onDismiss]);

  return (
    <div
      className={`toast toast--${toast.variant}`}
      data-testid="toast"
      data-variant={toast.variant}
    >
      <span className="toast__message">{toast.message}</span>
      <button
        type="button"
        className="toast__close"
        aria-label="Dismiss notification"
        data-testid="toast-close"
        onClick={() => onDismiss(toast.id)}
      >
        ×
      </button>
    </div>
  );
};

export interface ToastContainerProps {
  /** At the top: on a phone the buttons are at the bottom. */
  readonly atTop?: boolean | undefined;
  readonly toasts: readonly ToastItem[];
  readonly onDismiss: (id: number) => void;
  readonly reducedMotion?: boolean | undefined;
}

/**
 * Fixed-position live region. It is always mounted so screen readers register
 * the region before the first announcement, and it never shifts page layout.
 */
export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
  reducedMotion = false,
  atTop = false,
}) => (
  <div
    className={`toast-container ${
      reducedMotion ? "toast-container--reduced-motion" : ""
    }${atTop ? " toast-container--top" : ""}`}
    data-testid="toast-container"
    role="status"
    aria-live="polite"
    aria-atomic="false"
  >
    {toasts.map((toast) => (
      <ToastMessage key={toast.id} toast={toast} onDismiss={onDismiss} />
    ))}
  </div>
);

export interface ToastProviderProps {
  readonly children: React.ReactNode;
  readonly reducedMotion?: boolean | undefined;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({
  children,
  reducedMotion = false,
}) => {
  const [toasts, setToasts] = useState<readonly ToastItem[]>([]);
  const nextIdRef = useRef<number>(1);
  const isPhone = usePhoneLayout();

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message: string, options?: ToastOptions) => {
    const trimmed = message.trim();
    if (!trimmed) return;
    const id = nextIdRef.current++;
    const durationMs =
      options?.durationMs !== undefined && options.durationMs > 0
        ? options.durationMs
        : DEFAULT_TOAST_DURATION_MS;
    const item: ToastItem = {
      id,
      message: trimmed,
      variant: options?.variant ?? "success",
      durationMs,
    };
    setToasts((prev) => [...prev, item].slice(-MAX_VISIBLE_TOASTS));
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
        reducedMotion={reducedMotion}
        atTop={isPhone}
      />
    </ToastContext.Provider>
  );
};

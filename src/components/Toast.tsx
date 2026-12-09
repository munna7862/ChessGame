import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  CheckCircleIcon,
  CloseIcon,
  InfoIcon,
  WarningIcon,
} from "./icons/AppIcons";
import {
  ToastContext,
  type ToastContextValue,
  type ToastItem,
  type ToastOptions,
  type ToastVariant,
} from "./toastContext";
import "./Toast.css";

export interface ToastProviderProps {
  readonly children: React.ReactNode;
  readonly defaultDurationMs?: number | undefined;
  readonly maxToasts?: number | undefined;
  readonly reducedMotion?: boolean | undefined;
}

const DEFAULT_TOAST_DURATION_MS = 3200;
const DEFAULT_MAX_TOASTS = 4;

const renderVariantIcon = (variant: ToastVariant): React.ReactNode => {
  switch (variant) {
    case "success":
      return <CheckCircleIcon size={16} />;
    case "warning":
    case "error":
      return <WarningIcon size={16} />;
    case "info":
    default:
      return <InfoIcon size={16} />;
  }
};

export interface ToastContainerProps {
  readonly toasts: readonly ToastItem[];
  readonly onDismiss: (id: string) => void;
  readonly reducedMotion?: boolean | undefined;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
  reducedMotion = false,
}) => {
  return (
    <div
      className={`toast-container ${
        reducedMotion ? "toast-container--reduced-motion" : ""
      }`}
      data-testid="toast-container"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast-item toast-item--${toast.variant}`}
          data-testid={`toast-item-${toast.variant}`}
          data-toast-id={toast.id}
          role="status"
        >
          <span className="toast-item__icon" aria-hidden="true">
            {renderVariantIcon(toast.variant)}
          </span>
          <span className="toast-item__message" data-testid="toast-message">
            {toast.message}
          </span>
          <button
            type="button"
            className="toast-item__close"
            data-testid="btn-dismiss-toast"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(toast.id)}
          >
            <CloseIcon size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};

export const ToastProvider: React.FC<ToastProviderProps> = ({
  children,
  defaultDurationMs = DEFAULT_TOAST_DURATION_MS,
  maxToasts = DEFAULT_MAX_TOASTS,
  reducedMotion = false,
}) => {
  const [toasts, setToasts] = useState<readonly ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const counterRef = useRef<number>(0);

  const clearTimer = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing !== undefined) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
  }, []);

  const dismissToast = useCallback(
    (id: string) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    },
    [clearTimer]
  );

  const clearToasts = useCallback(() => {
    for (const timer of timersRef.current.values()) {
      clearTimeout(timer);
    }
    timersRef.current.clear();
    setToasts([]);
  }, []);

  const showToast = useCallback(
    (message: string, options?: ToastOptions): string => {
      const trimmed = message.trim();
      if (!trimmed) {
        return "";
      }

      counterRef.current += 1;
      const id = `toast-${counterRef.current}`;
      const variant: ToastVariant = options?.variant ?? "info";
      const durationMs =
        options?.durationMs !== undefined
          ? Math.max(0, options.durationMs)
          : defaultDurationMs;

      const nextToast: ToastItem = {
        id,
        message: trimmed,
        variant,
        durationMs,
      };

      setToasts((prev) => {
        const nextList = [...prev, nextToast];
        if (nextList.length > maxToasts) {
          const evicted = nextList.slice(0, nextList.length - maxToasts);
          for (const item of evicted) {
            clearTimer(item.id);
          }
          return nextList.slice(nextList.length - maxToasts);
        }
        return nextList;
      });

      if (durationMs > 0) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [clearTimer, defaultDurationMs, maxToasts]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toasts,
      showToast,
      dismissToast,
      clearToasts,
    }),
    [toasts, showToast, dismissToast, clearToasts]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
        reducedMotion={reducedMotion}
      />
    </ToastContext.Provider>
  );
};

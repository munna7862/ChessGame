import { createContext, useContext } from "react";

export type ToastVariant = "info" | "success" | "warning" | "error";

export interface ToastOptions {
  readonly variant?: ToastVariant | undefined;
  readonly durationMs?: number | undefined;
}

export interface ToastItem {
  readonly id: string;
  readonly message: string;
  readonly variant: ToastVariant;
  readonly durationMs: number;
}

export interface ToastContextValue {
  readonly toasts: readonly ToastItem[];
  readonly showToast: (message: string, options?: ToastOptions) => string;
  readonly dismissToast: (id: string) => void;
  readonly clearToasts: () => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

const NOOP_TOAST_CONTEXT: ToastContextValue = Object.freeze({
  toasts: [],
  showToast: () => "",
  dismissToast: () => {},
  clearToasts: () => {},
});

/**
 * Returns the active Toast context; throws if used outside ToastProvider.
 */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

/**
 * Returns the active Toast context or a safe no-op fallback when rendered standalone.
 */
export function useOptionalToast(): ToastContextValue {
  return useContext(ToastContext) ?? NOOP_TOAST_CONTEXT;
}

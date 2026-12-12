import { createContext, useContext } from "react";

export type ToastVariant = "success" | "info" | "warning";

export interface ToastOptions {
  readonly variant?: ToastVariant | undefined;
  /** Auto-dismiss delay in milliseconds. Defaults to DEFAULT_TOAST_DURATION_MS. */
  readonly durationMs?: number | undefined;
}

export interface ToastItem {
  readonly id: number;
  readonly message: string;
  readonly variant: ToastVariant;
  readonly durationMs: number;
}

export interface ToastContextValue {
  readonly showToast: (message: string, options?: ToastOptions) => void;
  readonly dismissToast: (id: number) => void;
}

export const DEFAULT_TOAST_DURATION_MS = 2600;
/** Maximum number of toasts kept on screen; older ones are dropped first. */
export const MAX_VISIBLE_TOASTS = 3;

const noopToastContext: ToastContextValue = {
  showToast: () => {},
  dismissToast: () => {},
};

export const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Returns the toast API. Outside a ToastProvider it returns a no-op API so that
 * components (modals, panels) stay usable and testable in isolation.
 */
export function useToast(): ToastContextValue {
  return useContext(ToastContext) ?? noopToastContext;
}

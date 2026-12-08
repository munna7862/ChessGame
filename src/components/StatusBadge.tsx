import React from "react";

export interface StatusBadgeProps {
  label: string;
  status?: "online" | "idle" | "evaluating" | "ready";
  "data-testid"?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  status = "ready",
  "data-testid": testId = "status-badge",
}) => {
  const getStatusColor = () => {
    switch (status) {
      case "online":
      case "ready":
        return "var(--color-success, #34d399)";
      case "evaluating":
        return "var(--accent-primary, #38bdf8)";
      case "idle":
      default:
        return "var(--color-warning, #fbbf24)";
    }
  };

  return (
    <div
      data-testid={testId}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.25rem 0.75rem",
        borderRadius: "9999px",
        backgroundColor: "var(--surface-pill, rgba(30, 41, 59, 0.8))",
        border: "1px solid var(--border-default, rgba(148, 163, 184, 0.2))",
        fontSize: "0.75rem",
        fontWeight: 500,
        color: "var(--text-primary, #f8fafc)",
      }}
    >
      <span
        style={{
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          backgroundColor: getStatusColor(),
          boxShadow: `0 0 8px ${getStatusColor()}`,
        }}
      />
      <span>{label}</span>
    </div>
  );
};

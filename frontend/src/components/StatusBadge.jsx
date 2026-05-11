import React from "react";

const STATUS_LABELS = {
  pending: "Pending",
  review: "In Review",
  interview: "Interview",
  accepted: "Accepted",
  rejected: "Rejected",
};

const STATUS_CLASSES = {
  pending: "badge-pending",
  review: "badge-review",
  interview: "badge-interview",
  accepted: "badge-accepted",
  rejected: "badge-rejected",
};

export default function StatusBadge({ status }) {
  const label = STATUS_LABELS[status] || status;
  const cls = STATUS_CLASSES[status] || "bg-gray-100 text-gray-800";
  return (
    <span
      data-testid={`status-badge-${status}`}
      className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${cls}`}
    >
      {label}
    </span>
  );
}

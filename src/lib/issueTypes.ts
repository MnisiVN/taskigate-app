import { DollarSign, RefreshCw, Clock, AlertCircle } from "lucide-react";

export type IssueType = "discount" | "rework" | "extend_inspection";

export interface IssueTypeConfig {
  value: IssueType;
  label: string;
  shortLabel: string;
  description: string;
  icon: typeof DollarSign;
  colorClass: string;
  bgClass: string;
  borderClass: string;
}

export const ISSUE_TYPE_CONFIG: Record<IssueType, IssueTypeConfig> = {
  discount: {
    value: "discount",
    label: "Discount Requested",
    shortLabel: "Discount",
    description: "Reduce payment due to incomplete or poor quality work",
    icon: DollarSign,
    colorClass: "text-amber-500",
    bgClass: "bg-amber-500/[0.08]",
    borderClass: "border-amber-500",
  },
  rework: {
    value: "rework",
    label: "Rework Requested",
    shortLabel: "Rework",
    description: "Ask tasker to fix issues within a new timeframe",
    icon: RefreshCw,
    colorClass: "text-blue-500",
    bgClass: "bg-blue-500/[0.08]",
    borderClass: "border-blue-500",
  },
  extend_inspection: {
    value: "extend_inspection",
    label: "Extension Requested",
    shortLabel: "Extend Time",
    description: "Need more time to review the deliverables",
    icon: Clock,
    colorClass: "text-purple-500",
    bgClass: "bg-purple-500/[0.08]",
    borderClass: "border-purple-500",
  },
};

// Fallback config for unknown or null issue types
export const FALLBACK_ISSUE_CONFIG: IssueTypeConfig = {
  value: "discount" as IssueType,
  label: "Issue Raised",
  shortLabel: "Issue",
  description: "An issue was raised with this task",
  icon: AlertCircle,
  colorClass: "text-warning",
  bgClass: "bg-warning/[0.08]",
  borderClass: "border-warning",
};

/**
 * Infer issue type from amendment data for legacy records
 */
export function inferIssueType(amendment: {
  issue_type?: string | null;
  proposed_refund?: number | null;
  proposed_changes?: string | null;
  proposed_days_to_deliver?: number | null;
  proposed_days_to_inspect?: number | null;
}): IssueType {
  // If issue_type is already set, use it
  if (amendment.issue_type && amendment.issue_type in ISSUE_TYPE_CONFIG) {
    return amendment.issue_type as IssueType;
  }

  // Infer from data for legacy amendments
  const hasProposedDaysToInspect = amendment.proposed_days_to_inspect != null && amendment.proposed_days_to_inspect > 0;
  const hasProposedChanges = amendment.proposed_changes && amendment.proposed_changes.trim() !== '';
  const hasProposedDaysToDeliver = amendment.proposed_days_to_deliver != null && amendment.proposed_days_to_deliver > 0;
  const hasProposedRefund = amendment.proposed_refund != null && amendment.proposed_refund > 0;

  // Check for extend_inspection first (most specific)
  if (hasProposedDaysToInspect && !hasProposedChanges && !hasProposedRefund) {
    return "extend_inspection";
  }

  // Check for rework (has changes or days to deliver)
  if (hasProposedChanges || hasProposedDaysToDeliver) {
    return "rework";
  }

  // Default to discount
  return "discount";
}

/**
 * Get issue type configuration, with inference for legacy data
 */
export function getIssueTypeConfig(amendment: {
  issue_type?: string | null;
  proposed_refund?: number | null;
  proposed_changes?: string | null;
  proposed_days_to_deliver?: number | null;
  proposed_days_to_inspect?: number | null;
}): IssueTypeConfig {
  const issueType = inferIssueType(amendment);
  return ISSUE_TYPE_CONFIG[issueType] || FALLBACK_ISSUE_CONFIG;
}

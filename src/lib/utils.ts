import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format name as "FirstName S." (first name + surname initial)
 */
export function formatName(firstName?: string | null, lastName?: string | null): string {
  const first = firstName?.trim() || '';
  const last = lastName?.trim() || '';
  
  if (!first && !last) return 'User';
  if (!last) return first;
  if (!first) return `${last.charAt(0).toUpperCase()}.`;
  
  return `${first} ${last.charAt(0).toUpperCase()}.`;
}

/**
 * Format a full name string as "FirstName S."
 */
export function formatFullName(fullName?: string | null): string {
  if (!fullName?.trim()) return 'User';
  const parts = fullName.trim().split(' ').filter(Boolean);
  if (parts.length === 1) return parts[0];
  const firstName = parts[0];
  const surnameInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${firstName} ${surnameInitial}.`;
}

/**
 * Format task budget for display based on budget type
 * - Fixed with range: "R200 - R500"
 * - Hourly rate: "R200/hr × 3hrs"
 * - Accepted bid: Shows accepted amount
 * - Fallback: Single budget value
 */
export interface TaskBudgetData {
  budget?: number | null;
  budget_type?: string | null;
  min_budget?: number | null;
  max_budget?: number | null;
  hourly_rate?: number | null;
  estimated_hours?: number | null;
}

export function formatTaskBudget(
  task: TaskBudgetData,
  acceptedBidAmount?: number | null
): string {
  // If there's an accepted bid, show that amount
  if (acceptedBidAmount != null && acceptedBidAmount > 0) {
    return `R${acceptedBidAmount.toLocaleString()}`;
  }
  
  // For fixed budget with min/max range
  if (task.budget_type === 'fixed' && task.min_budget != null && task.max_budget != null) {
    if (task.min_budget === task.max_budget) {
      return `R${task.min_budget.toLocaleString()}`;
    }
    return `R${task.min_budget.toLocaleString()} - R${task.max_budget.toLocaleString()}`;
  }
  
  // For hourly rate
  if (task.budget_type === 'hourly' && task.hourly_rate != null) {
    if (task.estimated_hours != null && task.estimated_hours > 0) {
      return `R${task.hourly_rate.toLocaleString()}/hr × ${task.estimated_hours}hrs`;
    }
    return `R${task.hourly_rate.toLocaleString()}/hr`;
  }
  
  // Fallback to legacy budget field
  if (task.budget != null) {
    return `R${task.budget.toLocaleString()}`;
  }
  
  return 'Budget TBD';
}

/**
 * Format currency amount for display (ZAR)
 * Uses South African locale with thousand separators and 2 decimal places
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

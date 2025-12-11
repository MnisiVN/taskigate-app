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

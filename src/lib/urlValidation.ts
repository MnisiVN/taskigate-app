/**
 * URL validation utilities for preventing XSS attacks via javascript: and data: URIs
 * Used to sanitize user-controlled URLs before rendering in href/src attributes
 */

// List of allowed protocols for different contexts
const SAFE_LINK_PROTOCOLS = ['https:', 'http:'];
const SAFE_IMAGE_PROTOCOLS = ['https:', 'http:', 'blob:'];
const SAFE_DATA_IMAGE_PREFIXES = ['data:image/jpeg', 'data:image/png', 'data:image/gif', 'data:image/webp', 'data:image/svg+xml'];

/**
 * Validates that a URL uses safe protocols for rendering in href attributes
 * Prevents javascript:, vbscript:, data:text/html, and other XSS vectors
 * 
 * @param url - The URL to validate
 * @returns true if the URL is safe for use in href attributes
 */
export const isSafeUrl = (url: string): boolean => {
  if (!url || typeof url !== 'string') return false;
  
  const trimmedUrl = url.trim();
  if (!trimmedUrl) return false;
  
  try {
    // Handle blob URLs (from client-side file uploads)
    if (trimmedUrl.startsWith('blob:')) return true;
    
    // Parse and validate protocol
    const parsed = new URL(trimmedUrl);
    return SAFE_LINK_PROTOCOLS.includes(parsed.protocol);
  } catch {
    // Invalid URL format - could be relative URL or malformed
    // Reject to be safe
    return false;
  }
};

/**
 * Validates that a URL is safe for use in img src attributes
 * Allows blob: and data:image/* in addition to https/http
 * 
 * @param url - The URL to validate
 * @returns true if the URL is safe for use in img src attributes
 */
export const isSafeImageUrl = (url: string): boolean => {
  if (!url || typeof url !== 'string') return false;
  
  const trimmedUrl = url.trim();
  if (!trimmedUrl) return false;
  
  try {
    // Handle blob URLs (from client-side file uploads)
    if (trimmedUrl.startsWith('blob:')) return true;
    
    // Allow safe data URIs for images only
    if (trimmedUrl.startsWith('data:')) {
      return SAFE_DATA_IMAGE_PREFIXES.some(prefix => 
        trimmedUrl.toLowerCase().startsWith(prefix)
      );
    }
    
    // Parse and validate protocol
    const parsed = new URL(trimmedUrl);
    return SAFE_IMAGE_PROTOCOLS.includes(parsed.protocol);
  } catch {
    // Invalid URL format
    return false;
  }
};

/**
 * Sanitizes a URL for use in href attributes
 * Returns the original URL if safe, otherwise returns a fallback
 * 
 * @param url - The URL to sanitize
 * @param fallback - The fallback value if URL is unsafe (default: '#')
 * @returns The sanitized URL
 */
export const sanitizeUrl = (url: string, fallback = '#'): string => {
  return isSafeUrl(url) ? url : fallback;
};

/**
 * Sanitizes a URL for use in img src attributes
 * Returns the original URL if safe, otherwise returns a fallback
 * 
 * @param url - The URL to sanitize
 * @param fallback - The fallback value if URL is unsafe (default: placeholder)
 * @returns The sanitized URL
 */
export const sanitizeImageUrl = (url: string, fallback = '/placeholder.svg'): string => {
  return isSafeImageUrl(url) ? url : fallback;
};

/**
 * Filters an array of URLs to only include safe URLs for images
 * 
 * @param urls - Array of URLs to filter
 * @returns Array containing only safe image URLs
 */
export const filterSafeImageUrls = (urls: string[] | null | undefined): string[] => {
  if (!urls || !Array.isArray(urls)) return [];
  return urls.filter(url => isSafeImageUrl(url));
};

/**
 * Filters an array of URLs to only include safe URLs for links
 * 
 * @param urls - Array of URLs to filter
 * @returns Array containing only safe link URLs
 */
export const filterSafeUrls = (urls: string[] | null | undefined): string[] => {
  if (!urls || !Array.isArray(urls)) return [];
  return urls.filter(url => isSafeUrl(url));
};

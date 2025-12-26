/**
 * Shared validation utilities for Edge Functions
 * Uses Zod for schema validation
 */
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

// Re-export z for convenience
export { z };

/**
 * Validate and parse input against a Zod schema
 * Throws a ValidationError if validation fails
 */
export function validateInput<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const errorMessages = result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
    throw new ValidationError(`Validation failed: ${errorMessages}`);
  }
  return result.data;
}

/**
 * Custom error class for validation failures
 */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Create a JSON response with CORS headers
 */
export function jsonResponse(payload: unknown, status = 200, corsHeaders: Record<string, string>) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// ============= Common Validation Schemas =============

/**
 * UUID v4 schema
 */
export const uuidSchema = z.string().uuid('Invalid UUID format');

/**
 * Task ID schema
 */
export const taskIdSchema = z.object({
  taskId: uuidSchema,
});

/**
 * Bid ID schema
 */
export const bidIdSchema = z.object({
  bidId: uuidSchema,
});

/**
 * Schema for cancel-task endpoint
 */
export const cancelTaskSchema = z.object({
  taskId: uuidSchema,
  reason: z.string().min(1, 'Reason is required').max(2000, 'Reason must be less than 2000 characters').optional(),
});

/**
 * Schema for create-dispute endpoint
 */
export const createDisputeSchema = z.object({
  taskId: uuidSchema,
  reason: z.string().min(10, 'Reason must be at least 10 characters').max(2000, 'Reason must be less than 2000 characters'),
  evidenceUrls: z.array(z.string().url('Invalid URL format')).max(20, 'Maximum 20 evidence URLs allowed').optional(),
});

/**
 * Schema for complete-task endpoint
 */
export const completeTaskSchema = z.object({
  taskId: uuidSchema,
});

/**
 * Schema for resolve-dispute endpoint
 */
export const resolveDisputeSchema = z.object({
  disputeId: uuidSchema,
  resolution: z.string().min(10, 'Resolution must be at least 10 characters').max(5000, 'Resolution must be less than 5000 characters'),
  action: z.enum(['refund_client', 'release_to_tasker', 'split_funds'], {
    errorMap: () => ({ message: 'Action must be refund_client, release_to_tasker, or split_funds' })
  }),
});

/**
 * Schema for request-completion endpoint
 */
export const requestCompletionSchema = z.object({
  taskId: uuidSchema,
  evidence: z.array(z.object({
    url: z.string().url('Invalid URL format').optional(),
    type: z.string().max(50).optional(),
    description: z.string().max(500).optional(),
  })).max(20, 'Maximum 20 evidence items allowed').optional(),
});

/**
 * Schema for start-task endpoint
 */
export const startTaskSchema = z.object({
  taskId: uuidSchema,
});

/**
 * Schema for accept-bid endpoint
 */
export const acceptBidSchema = z.object({
  bidId: uuidSchema,
  platformFeePercent: z.number().min(6, 'Platform fee must be at least 6%').max(14, 'Platform fee must be at most 14%').optional().nullable(),
});

/**
 * Schema for respond-to-amendment endpoint
 */
export const respondToAmendmentSchema = z.object({
  amendmentId: uuidSchema,
  accepted: z.boolean(),
  response: z.string().max(2000, 'Response must be less than 2000 characters').optional(),
});

/**
 * Schema for create-amendment endpoint
 */
export const createAmendmentSchema = z.object({
  taskId: uuidSchema,
  proposedRefund: z.number().min(0, 'Proposed refund must be positive').max(1000000, 'Proposed refund exceeds maximum'),
  reasonCategory: z.string().min(1, 'Reason category is required').max(100),
  reasonDetails: z.string().min(10, 'Reason details must be at least 10 characters').max(2000, 'Reason details must be less than 2000 characters'),
  proposedChanges: z.string().max(2000, 'Proposed changes must be less than 2000 characters').optional(),
});

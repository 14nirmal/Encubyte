import { z } from 'zod';

/**
 * Creates a reusable Zod schema for positive whole numbers (e.g., ticket or seat counts).
 */
export function positiveWholeNumber(fieldName: string) {
  return z
    .number({ invalid_type_error: `${fieldName} must be a whole number` })
    .int(`${fieldName} must be a whole number`)
    .min(1, `${fieldName} must be at least 1`);
}

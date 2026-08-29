import type { ValueTransformer } from 'typeorm';

/**
 * Postgres `numeric` comes back from the driver as a string to avoid float
 * precision loss. Money is small enough here that a JS number is safe, and the
 * API contract is a number, so convert on the way out.
 */
export const numericTransformer: ValueTransformer = {
  to: (value: number | null): number | null => value,
  from: (value: string | null): number | null =>
    value === null ? null : Number(value),
};

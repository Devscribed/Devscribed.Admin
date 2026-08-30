import { Column, Entity, PrimaryColumn } from 'typeorm';
import { numericTransformer } from '../common/numeric.transformer';

/**
 * A single row, like settings: the office expense is one number for the whole
 * business, not a list. The fixed primary key makes creating it idempotent.
 */
export const OFFICE_EXPENSE_ID = '00000000-0000-4000-8000-000000000002';

@Entity('office_expense')
export class OfficeExpense {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: numericTransformer,
  })
  actualCost!: number;
}

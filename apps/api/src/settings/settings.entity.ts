import { Column, Entity, PrimaryColumn } from 'typeorm';
import { DEFAULT_WORKING_HOURS } from 'shared';
import { numericTransformer } from '../common/numeric.transformer';

/**
 * There is only ever one settings row. It carries a fixed primary key so
 * creating it is idempotent: a second attempt collides rather than quietly
 * leaving the system with two sets of settings.
 */
export const SETTINGS_ID = '00000000-0000-4000-8000-000000000001';

const money = {
  type: 'numeric' as const,
  precision: 12,
  scale: 2,
  default: 0,
  transformer: numericTransformer,
};

@Entity('settings')
export class Settings {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Column({ type: 'int', default: DEFAULT_WORKING_HOURS })
  workingHoursPerMonth!: number;

  @Column(money)
  averagePerMemberExpense!: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 0, transformer: numericTransformer })
  vacationSavingsPercent!: number;

  @Column(money)
  staffBudgetPerBillableMember!: number;

  @Column(money)
  officeBudgetPerBillableMember!: number;

  @Column(money)
  designBudgetPerBillableMember!: number;

  @Column(money)
  managementBudgetPerBillableMember!: number;
}

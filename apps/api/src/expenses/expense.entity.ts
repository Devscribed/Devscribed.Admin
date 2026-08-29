import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { ExpenseCoverage, ExpenseKind } from 'shared';
import { numericTransformer } from '../common/numeric.transformer';

@Entity('expenses')
export class Expense {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 200 })
  name!: string;

  /** USD. Per month for a monthly expense, per member for a per-member one. */
  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: numericTransformer,
  })
  cost!: number;

  @Column({ type: 'enum', enum: ExpenseKind })
  kind!: ExpenseKind;

  /** Null for a monthly expense: coverage only applies per member. */
  @Column({ type: 'enum', enum: ExpenseCoverage, nullable: true })
  coverage!: ExpenseCoverage | null;
}

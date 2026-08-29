import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ExpenseCoverage, ExpenseKind } from 'shared';
import type { ExpenseInput } from 'shared';

export class ExpenseInputDto implements ExpenseInput {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(200)
  name!: string;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Cost must be a number with at most 2 decimals' },
  )
  @Min(0, { message: 'Cost cannot be negative' })
  @Max(999_999_999.99)
  cost!: number;

  @IsEnum(ExpenseKind)
  kind!: ExpenseKind;

  /**
   * Required for a per-member expense, ignored for a monthly one — coverage
   * describes which budgeting models carry the cost of a person.
   */
  @ValidateIf((dto: ExpenseInputDto) => dto.kind === ExpenseKind.PerMember)
  @IsEnum(ExpenseCoverage, {
    message: 'Coverage is required for a per-member expense',
  })
  coverage: ExpenseCoverage | null = null;
}

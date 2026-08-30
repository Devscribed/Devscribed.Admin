import { IsNumber, Max, Min } from 'class-validator';
import type { OfficeExpenseInput } from 'shared';

export class OfficeExpenseInputDto implements OfficeExpenseInput {
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Office expense must be a number with at most 2 decimals' },
  )
  @Min(0, { message: 'Office expense cannot be negative' })
  @Max(999_999_999.99)
  actualCost!: number;
}

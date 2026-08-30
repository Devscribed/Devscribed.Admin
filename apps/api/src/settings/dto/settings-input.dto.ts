import { IsIn, IsNumber, Max, Min } from 'class-validator';
import { WORKING_HOURS_OPTIONS } from 'shared';
import type { SettingsInput } from 'shared';

const money = { maxDecimalPlaces: 2 } as const;

export class SettingsInputDto implements SettingsInput {
  @IsIn(WORKING_HOURS_OPTIONS, {
    message: `Working hours must be one of ${WORKING_HOURS_OPTIONS.join(', ')}`,
  })
  workingHoursPerMonth!: number;

  @IsNumber(money, { message: 'Average per member expense must be a number' })
  @Min(0, { message: 'Average per member expense cannot be negative' })
  @Max(999_999_999.99)
  averagePerMemberExpense!: number;

  @IsNumber(money, { message: 'Vacation savings percent must be a number' })
  @Min(0, { message: 'Vacation savings percent cannot be negative' })
  @Max(100, { message: 'Vacation savings percent cannot be above 100' })
  vacationSavingsPercent!: number;

  @IsNumber(money, { message: 'Staff budget must be a number' })
  @Min(0, { message: 'Staff budget cannot be negative' })
  @Max(999_999_999.99)
  staffBudgetPerBillableMember!: number;

  @IsNumber(money, { message: 'Office budget must be a number' })
  @Min(0, { message: 'Office budget cannot be negative' })
  @Max(999_999_999.99)
  officeBudgetPerBillableMember!: number;

  @IsNumber(money, { message: 'Design budget must be a number' })
  @Min(0, { message: 'Design budget cannot be negative' })
  @Max(999_999_999.99)
  designBudgetPerBillableMember!: number;

  @IsNumber(money, { message: 'Management budget must be a number' })
  @Min(0, { message: 'Management budget cannot be negative' })
  @Max(999_999_999.99)
  managementBudgetPerBillableMember!: number;
}

import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  BudgetingModel,
  EmploymentType,
  MemberType,
  UnbillableType,
} from 'shared';
import type { MemberInput } from 'shared';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class MemberInputDto implements MemberInput {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'First name is required' })
  @MaxLength(100)
  firstName!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Last name is required' })
  @MaxLength(100)
  lastName!: string;

  @IsEnum(MemberType)
  memberType!: MemberType;

  @IsEnum(EmploymentType)
  employmentType!: EmploymentType;

  /** Kept only for a Billable member; the service nulls it otherwise. */
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsEnum(BudgetingModel)
  @IsOptional()
  budgetingModel: BudgetingModel | null = null;

  /** Kept only for an Unbillable member; the service nulls it otherwise. */
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsEnum(UnbillableType)
  @IsOptional()
  unbillableType: UnbillableType | null = null;

  /** Gross monthly salary in USD. */
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Monthly salary must be a number with at most 2 decimals' },
  )
  @Min(0, { message: 'Monthly salary cannot be negative' })
  @Max(99_999_999.99)
  monthlySalary!: number;

  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsUUID('4', { message: 'Project must be a valid project' })
  @IsOptional()
  projectId: string | null = null;
}

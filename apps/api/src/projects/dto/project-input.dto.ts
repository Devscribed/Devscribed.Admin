import {
  IsArray,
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
import type { ProjectInput } from 'shared';

export class ProjectInputDto implements ProjectInput {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(200)
  name!: string;

  /** Monthly revenue in USD. Optional: empty until someone fills it in. */
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Revenue must be a number with at most 2 decimals' },
  )
  @Min(0, { message: 'Revenue cannot be negative' })
  @Max(999_999_999.99)
  @IsOptional()
  revenue: number | null = null;

  /** Members that should be on this project after saving. */
  @IsArray()
  @IsUUID('4', { each: true, message: 'Members must be valid member ids' })
  @IsOptional()
  memberIds: string[] = [];
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DEFAULT_WORKING_HOURS } from 'shared';
import type { SettingsDto } from 'shared';
import { SETTINGS_ID, Settings } from './settings.entity';
import type { SettingsInputDto } from './dto/settings-input.dto';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(Settings)
    private readonly settings: Repository<Settings>,
  ) {}

  async get(): Promise<SettingsDto> {
    return this.toDto(await this.ensureRow());
  }

  async update(input: SettingsInputDto): Promise<SettingsDto> {
    const row = await this.ensureRow();
    Object.assign(row, input);
    return this.toDto(await this.settings.save(row));
  }

  /**
   * Returns the single settings row, creating it with defaults the first time.
   * A concurrent create loses the race on the fixed primary key rather than
   * inserting a second row, so we simply re-read after a failed insert.
   */
  private async ensureRow(): Promise<Settings> {
    const existing = await this.settings.findOne({
      where: { id: SETTINGS_ID },
    });
    if (existing) {
      return existing;
    }

    const defaults = this.settings.create({
      id: SETTINGS_ID,
      workingHoursPerMonth: DEFAULT_WORKING_HOURS,
      averagePerMemberExpense: 0,
      vacationSavingsPercent: 0,
      staffBudgetPerBillableMember: 0,
      officeBudgetPerBillableMember: 0,
      designBudgetPerBillableMember: 0,
      managementBudgetPerBillableMember: 0,
    });

    try {
      return await this.settings.save(defaults);
    } catch {
      const raced = await this.settings.findOne({ where: { id: SETTINGS_ID } });
      if (!raced) {
        throw new Error('Could not create the settings record');
      }
      return raced;
    }
  }

  private toDto(row: Settings): SettingsDto {
    return {
      workingHoursPerMonth: Number(row.workingHoursPerMonth),
      averagePerMemberExpense: Number(row.averagePerMemberExpense),
      vacationSavingsPercent: Number(row.vacationSavingsPercent),
      staffBudgetPerBillableMember: Number(row.staffBudgetPerBillableMember),
      officeBudgetPerBillableMember: Number(row.officeBudgetPerBillableMember),
      designBudgetPerBillableMember: Number(row.designBudgetPerBillableMember),
      managementBudgetPerBillableMember: Number(
        row.managementBudgetPerBillableMember,
      ),
    };
  }
}

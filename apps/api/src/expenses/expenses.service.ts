import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExpenseKind } from 'shared';
import type { ExpenseDto, OfficeExpenseDto } from 'shared';
import { Expense } from './expense.entity';
import { OFFICE_EXPENSE_ID, OfficeExpense } from './office-expense.entity';
import type { ExpenseInputDto } from './dto/expense-input.dto';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private readonly expenses: Repository<Expense>,
    @InjectRepository(OfficeExpense)
    private readonly office: Repository<OfficeExpense>,
  ) {}

  async getOffice(): Promise<OfficeExpenseDto> {
    const row = await this.ensureOfficeRow();
    return { actualCost: Number(row.actualCost) };
  }

  async updateOffice(actualCost: number): Promise<OfficeExpenseDto> {
    const row = await this.ensureOfficeRow();
    row.actualCost = actualCost;
    const saved = await this.office.save(row);
    return { actualCost: Number(saved.actualCost) };
  }

  /** Creates the single office row on first use, as settings does. */
  private async ensureOfficeRow(): Promise<OfficeExpense> {
    const existing = await this.office.findOne({
      where: { id: OFFICE_EXPENSE_ID },
    });
    if (existing) {
      return existing;
    }
    try {
      return await this.office.save(
        this.office.create({ id: OFFICE_EXPENSE_ID, actualCost: 0 }),
      );
    } catch {
      const raced = await this.office.findOne({
        where: { id: OFFICE_EXPENSE_ID },
      });
      if (!raced) {
        throw new Error('Could not create the office expense record');
      }
      return raced;
    }
  }

  async findAll(): Promise<ExpenseDto[]> {
    const rows = await this.expenses.find({
      order: { kind: 'ASC', name: 'ASC' },
    });
    return rows.map((row) => this.toDto(row));
  }

  async create(input: ExpenseInputDto): Promise<ExpenseDto> {
    const saved = await this.expenses.save(
      this.expenses.create(this.fromInput(input)),
    );
    return this.toDto(saved);
  }

  async update(id: string, input: ExpenseInputDto): Promise<ExpenseDto> {
    const expense = await this.expenses.findOne({ where: { id } });
    if (!expense) {
      throw new NotFoundException(`Expense ${id} not found`);
    }
    Object.assign(expense, this.fromInput(input));
    const saved = await this.expenses.save(expense);
    return this.toDto(saved);
  }

  async remove(id: string): Promise<void> {
    const result = await this.expenses.delete({ id });
    if (!result.affected) {
      throw new NotFoundException(`Expense ${id} not found`);
    }
  }

  /** Coverage only means something per member, so never store it on a monthly row. */
  private fromInput(input: ExpenseInputDto) {
    return {
      name: input.name,
      cost: input.cost,
      kind: input.kind,
      coverage:
        input.kind === ExpenseKind.PerMember ? input.coverage : null,
    };
  }

  private toDto(row: Expense): ExpenseDto {
    return {
      id: row.id,
      name: row.name,
      cost: Number(row.cost),
      kind: row.kind,
      coverage: row.coverage,
    };
  }
}

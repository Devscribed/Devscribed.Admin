import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExpenseKind } from 'shared';
import type { ExpenseDto } from 'shared';
import { Expense } from './expense.entity';
import type { ExpenseInputDto } from './dto/expense-input.dto';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private readonly expenses: Repository<Expense>,
  ) {}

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

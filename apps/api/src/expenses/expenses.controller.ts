import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import type { ExpenseDto, OfficeExpenseDto } from 'shared';
import { ExpenseInputDto } from './dto/expense-input.dto';
import { OfficeExpenseInputDto } from './dto/office-expense-input.dto';
import { ExpensesService } from './expenses.service';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  findAll(): Promise<ExpenseDto[]> {
    return this.expenses.findAll();
  }

  // Declared before the :id routes: otherwise "office" is taken as an id and
  // rejected by ParseUUIDPipe.
  @Get('office')
  getOffice(): Promise<OfficeExpenseDto> {
    return this.expenses.getOffice();
  }

  @Put('office')
  updateOffice(
    @Body() input: OfficeExpenseInputDto,
  ): Promise<OfficeExpenseDto> {
    return this.expenses.updateOffice(input.actualCost);
  }

  @Post()
  create(@Body() input: ExpenseInputDto): Promise<ExpenseDto> {
    return this.expenses.create(input);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: ExpenseInputDto,
  ): Promise<ExpenseDto> {
    return this.expenses.update(id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.expenses.remove(id);
  }
}

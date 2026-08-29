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
import type { ExpenseDto } from 'shared';
import { ExpenseInputDto } from './dto/expense-input.dto';
import { ExpensesService } from './expenses.service';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  findAll(): Promise<ExpenseDto[]> {
    return this.expenses.findAll();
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

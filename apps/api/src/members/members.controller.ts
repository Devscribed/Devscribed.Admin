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
import type { MemberDto } from 'shared';
import { MemberInputDto } from './dto/member-input.dto';
import { MembersService } from './members.service';

@Controller('members')
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @Get()
  findAll(): Promise<MemberDto[]> {
    return this.members.findAll();
  }

  @Post()
  create(@Body() input: MemberInputDto): Promise<MemberDto> {
    return this.members.create(input);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: MemberInputDto,
  ): Promise<MemberDto> {
    return this.members.update(id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.members.remove(id);
  }
}

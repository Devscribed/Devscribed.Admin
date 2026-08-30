import { Body, Controller, Get, Put } from '@nestjs/common';
import type { SettingsDto } from 'shared';
import { SettingsInputDto } from './dto/settings-input.dto';
import { SettingsService } from './settings.service';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  get(): Promise<SettingsDto> {
    return this.settings.get();
  }

  @Put()
  update(@Body() input: SettingsInputDto): Promise<SettingsDto> {
    return this.settings.update(input);
  }
}

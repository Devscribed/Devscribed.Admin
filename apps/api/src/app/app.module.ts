import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExpensesModule } from '../expenses/expenses.module';
import { MembersModule } from '../members/members.module';
import { SettingsModule } from '../settings/settings.module';
import { ProjectsModule } from '../projects/projects.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DATABASE_HOST', 'localhost'),
        port: Number(config.get<string>('DATABASE_PORT', '5433')),
        username: config.get<string>('DATABASE_USER', 'devscribed'),
        password: config.get<string>('DATABASE_PASSWORD', 'devscribed'),
        database: config.get<string>('DATABASE_NAME', 'devscribed_admin'),
        autoLoadEntities: true,
        // Local tool with a snapshot data model: no migrations yet.
        // See specs/00-tech-stack.md.
        synchronize: true,
      }),
    }),
    ProjectsModule,
    MembersModule,
    ExpensesModule,
    SettingsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}

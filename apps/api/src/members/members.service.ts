import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  DEFAULT_UNBILLABLE_TYPE,
  MemberType,
  type BudgetingModel,
  type MemberDto,
  type UnbillableType,
} from 'shared';
import { Member } from './member.entity';
import { Project } from '../projects/project.entity';
import type { MemberInputDto } from './dto/member-input.dto';

@Injectable()
export class MembersService {
  constructor(
    @InjectRepository(Member)
    private readonly members: Repository<Member>,
    @InjectRepository(Project)
    private readonly projects: Repository<Project>,
  ) {}

  async findAll(): Promise<MemberDto[]> {
    const rows = await this.members.find({
      relations: { project: true },
      // Highest paid first. Name is the tie-break so equal salaries keep a
      // stable, predictable order rather than whatever the database returns.
      order: { monthlySalary: 'DESC', lastName: 'ASC', firstName: 'ASC' },
    });
    return rows.map((row) => this.toDto(row));
  }

  async create(input: MemberInputDto): Promise<MemberDto> {
    await this.assertProjectExists(input.projectId);
    const saved = await this.members.save(
      this.members.create(this.normalise(input)),
    );
    return this.findOneOrFail(saved.id);
  }

  async update(id: string, input: MemberInputDto): Promise<MemberDto> {
    const member = await this.members.findOne({ where: { id } });
    if (!member) {
      throw new NotFoundException(`Member ${id} not found`);
    }
    await this.assertProjectExists(input.projectId);
    Object.assign(member, this.normalise(input));
    await this.members.save(member);
    return this.findOneOrFail(id);
  }

  async remove(id: string): Promise<void> {
    const result = await this.members.delete({ id });
    if (!result.affected) {
      throw new NotFoundException(`Member ${id} not found`);
    }
  }

  private async findOneOrFail(id: string): Promise<MemberDto> {
    const row = await this.members.findOne({
      where: { id },
      relations: { project: true },
    });
    if (!row) {
      throw new NotFoundException(`Member ${id} not found`);
    }
    return this.toDto(row);
  }

  private async assertProjectExists(projectId: string | null): Promise<void> {
    if (!projectId) {
      return;
    }
    const exists = await this.projects.exists({ where: { id: projectId } });
    if (!exists) {
      throw new BadRequestException(`Project ${projectId} does not exist`);
    }
  }

  /**
   * A budgeting model only means something for a Billable member, and an
   * unbillable type only for an Unbillable one. Rather than trusting the
   * caller, clear whichever does not apply and default the unbillable type,
   * so the stored row can never contradict the member's type.
   */
  private normalise(input: MemberInputDto) {
    return {
      ...input,
      budgetingModel: this.budgetingModelFor(
        input.memberType,
        input.budgetingModel,
      ),
      unbillableType: this.unbillableTypeFor(
        input.memberType,
        input.unbillableType,
      ),
    };
  }

  private budgetingModelFor(
    memberType: MemberType,
    value: BudgetingModel | null,
  ): BudgetingModel | null {
    return memberType === MemberType.Billable ? value : null;
  }

  private unbillableTypeFor(
    memberType: MemberType,
    value: UnbillableType | null,
  ): UnbillableType | null {
    if (memberType !== MemberType.Unbillable) {
      return null;
    }
    // Rows written before this field existed come back null; treat them as the
    // default rather than as a missing value.
    return value ?? DEFAULT_UNBILLABLE_TYPE;
  }

  private toDto(row: Member): MemberDto {
    return {
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      memberType: row.memberType,
      employmentType: row.employmentType,
      budgetingModel: this.budgetingModelFor(
        row.memberType,
        row.budgetingModel,
      ),
      unbillableType: this.unbillableTypeFor(
        row.memberType,
        row.unbillableType,
      ),
      monthlySalary: Number(row.monthlySalary),
      project: row.project
        ? { id: row.project.id, name: row.project.name }
        : null,
    };
  }
}

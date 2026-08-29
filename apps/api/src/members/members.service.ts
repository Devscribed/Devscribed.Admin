import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { MemberDto } from 'shared';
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
    const saved = await this.members.save(this.members.create({ ...input }));
    return this.findOneOrFail(saved.id);
  }

  async update(id: string, input: MemberInputDto): Promise<MemberDto> {
    const member = await this.members.findOne({ where: { id } });
    if (!member) {
      throw new NotFoundException(`Member ${id} not found`);
    }
    await this.assertProjectExists(input.projectId);
    Object.assign(member, input);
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

  private toDto(row: Member): MemberDto {
    return {
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      memberType: row.memberType,
      employmentType: row.employmentType,
      budgetingModel: row.budgetingModel,
      monthlySalary: Number(row.monthlySalary),
      project: row.project
        ? { id: row.project.id, name: row.project.name }
        : null,
    };
  }
}

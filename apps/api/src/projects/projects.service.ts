import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import type { ProjectDto } from 'shared';
import { Project } from './project.entity';
import { Member } from '../members/member.entity';
import type { ProjectInputDto } from './dto/project-input.dto';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projects: Repository<Project>,
    @InjectRepository(Member)
    private readonly members: Repository<Member>,
  ) {}

  async findAll(): Promise<ProjectDto[]> {
    const [rows, counts] = await Promise.all([
      this.projects.find({ order: { name: 'ASC' } }),
      this.memberCounts(),
    ]);
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      revenue: row.revenue,
      memberCount: counts.get(row.id) ?? 0,
    }));
  }

  async create(input: ProjectInputDto): Promise<ProjectDto> {
    await this.assertNameIsFree(input.name);
    const saved = await this.projects.save(
      this.projects.create({ name: input.name, revenue: input.revenue }),
    );
    return {
      id: saved.id,
      name: saved.name,
      revenue: saved.revenue,
      memberCount: 0,
    };
  }

  async update(id: string, input: ProjectInputDto): Promise<ProjectDto> {
    const project = await this.projects.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project ${id} not found`);
    }
    await this.assertNameIsFree(input.name, id);
    project.name = input.name;
    project.revenue = input.revenue;
    const saved = await this.projects.save(project);
    return {
      id: saved.id,
      name: saved.name,
      revenue: saved.revenue,
      memberCount: await this.members.count({ where: { projectId: saved.id } }),
    };
  }

  /**
   * Members assigned to the project are unassigned, not deleted. The database
   * does this through ON DELETE SET NULL on the member's project column.
   */
  async remove(id: string): Promise<void> {
    const result = await this.projects.delete({ id });
    if (!result.affected) {
      throw new NotFoundException(`Project ${id} not found`);
    }
  }

  /** projectId -> number of members assigned, for projects that have any. */
  private async memberCounts(): Promise<Map<string, number>> {
    const rows = await this.members
      .createQueryBuilder('member')
      .select('member.projectId', 'projectId')
      .addSelect('COUNT(*)', 'count')
      .where('member.projectId IS NOT NULL')
      .groupBy('member.projectId')
      .getRawMany<{ projectId: string; count: string }>();

    return new Map(rows.map((row) => [row.projectId, Number(row.count)]));
  }

  private async assertNameIsFree(
    name: string,
    exceptId?: string,
  ): Promise<void> {
    const clash = await this.projects.findOne({
      where: exceptId ? { name, id: Not(exceptId) } : { name },
    });
    if (clash) {
      throw new ConflictException(`A project named "${name}" already exists`);
    }
  }
}

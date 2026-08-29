import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository, type EntityManager } from 'typeorm';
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
    await this.assertMembersExist(input.memberIds);

    const saved = await this.projects.save(
      this.projects.create({ name: input.name, revenue: input.revenue }),
    );
    await this.setMembers(saved.id, input.memberIds);

    return {
      id: saved.id,
      name: saved.name,
      revenue: saved.revenue,
      memberCount: input.memberIds.length,
    };
  }

  async update(id: string, input: ProjectInputDto): Promise<ProjectDto> {
    const project = await this.projects.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project ${id} not found`);
    }
    await this.assertNameIsFree(input.name, id);
    await this.assertMembersExist(input.memberIds);

    project.name = input.name;
    project.revenue = input.revenue;
    const saved = await this.projects.save(project);
    await this.setMembers(saved.id, input.memberIds);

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

  /**
   * Makes the project's membership exactly `memberIds`.
   *
   * A member holds at most one project, so assigning someone here removes them
   * from whichever project they were on before — that falls out of overwriting
   * the single project column, no extra bookkeeping needed. Both writes run in
   * one transaction so a failure cannot leave a half-applied assignment.
   */
  private async setMembers(
    projectId: string,
    memberIds: string[],
  ): Promise<void> {
    await this.projects.manager.transaction(async (tx: EntityManager) => {
      const members = tx.getRepository(Member);

      // Drop anyone currently on this project who is no longer selected.
      await members.update(
        {
          projectId,
          ...(memberIds.length > 0 ? { id: Not(In(memberIds)) } : {}),
        },
        { projectId: null },
      );

      if (memberIds.length > 0) {
        await members.update({ id: In(memberIds) }, { projectId });
      }
    });
  }

  private async assertMembersExist(memberIds: string[]): Promise<void> {
    if (memberIds.length === 0) {
      return;
    }
    const found = await this.members.count({ where: { id: In(memberIds) } });
    if (found !== new Set(memberIds).size) {
      throw new BadRequestException('One or more members do not exist');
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

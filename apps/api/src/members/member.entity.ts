import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import {
  BudgetingModel,
  EmploymentType,
  MemberType,
  UnbillableType,
} from 'shared';
import { numericTransformer } from '../common/numeric.transformer';
import { Project } from '../projects/project.entity';

@Entity('members')
export class Member {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 100 })
  firstName!: string;

  @Column({ type: 'varchar', length: 100 })
  lastName!: string;

  @Column({ type: 'enum', enum: MemberType })
  memberType!: MemberType;

  @Column({ type: 'enum', enum: EmploymentType })
  employmentType!: EmploymentType;

  /** Only meaningful for a Billable member; null for every other type. */
  @Column({ type: 'enum', enum: BudgetingModel, nullable: true })
  budgetingModel!: BudgetingModel | null;

  /** Only meaningful for an Unbillable member; null for every other type. */
  @Column({ type: 'enum', enum: UnbillableType, nullable: true })
  unbillableType!: UnbillableType | null;

  /** Gross monthly salary in USD. */
  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: numericTransformer,
  })
  monthlySalary!: number;

  /**
   * At most one project. Deleting a project unassigns its members rather than
   * deleting them, which the database enforces via ON DELETE SET NULL.
   */
  @ManyToOne(() => Project, (project) => project.members, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'projectId' })
  project!: Project | null;

  @Column({ type: 'uuid', nullable: true })
  projectId!: string | null;
}

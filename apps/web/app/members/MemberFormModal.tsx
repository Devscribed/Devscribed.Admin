'use client';

import { useState, type FormEvent } from 'react';
import {
  BUDGETING_MODELS,
  BUDGETING_MODEL_LABELS,
  EMPLOYMENT_TYPES,
  EMPLOYMENT_TYPE_LABELS,
  MEMBER_TYPES,
  MEMBER_TYPE_LABELS,
  UNBILLABLE_TYPES,
  UNBILLABLE_TYPE_LABELS,
  DEFAULT_UNBILLABLE_TYPE,
  MemberType as MemberTypeEnum,
  type BudgetingModel,
  type EmploymentType,
  type MemberDto,
  type MemberInput,
  type MemberType,
  type ProjectDto,
  type UnbillableType,
} from 'shared';
import { Button } from '../_components/Button';
import { Field } from '../_components/Field';
import { Modal } from '../_components/Modal';
import { hasMoreThanTwoDecimals } from '../_lib/money';
import styles from './MemberFormModal.module.scss';

interface MemberFormModalProps {
  member: MemberDto | null;
  projects: ProjectDto[];
  onSubmit: (input: MemberInput) => Promise<void>;
  onClose: () => void;
}

type Errors = Partial<Record<keyof MemberInput | 'form', string>>;

export function MemberFormModal({
  member,
  projects,
  onSubmit,
  onClose,
}: MemberFormModalProps) {
  const [firstName, setFirstName] = useState(member?.firstName ?? '');
  const [lastName, setLastName] = useState(member?.lastName ?? '');
  const [memberType, setMemberType] = useState<MemberType>(
    member?.memberType ?? MEMBER_TYPES[0],
  );
  const [employmentType, setEmploymentType] = useState<EmploymentType>(
    member?.employmentType ?? EMPLOYMENT_TYPES[0],
  );
  const [budgetingModel, setBudgetingModel] = useState<BudgetingModel | ''>(
    member?.budgetingModel ?? '',
  );
  const [unbillableType, setUnbillableType] = useState<UnbillableType>(
    member?.unbillableType ?? DEFAULT_UNBILLABLE_TYPE,
  );
  const [monthlySalary, setMonthlySalary] = useState(
    member ? String(member.monthlySalary) : '',
  );
  const [projectId, setProjectId] = useState(member?.project?.id ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const isBillable = memberType === MemberTypeEnum.Billable;
  const isUnbillable = memberType === MemberTypeEnum.Unbillable;

  const validate = (): Errors => {
    const next: Errors = {};
    if (!firstName.trim()) {
      next.firstName = 'First name is required';
    }
    if (!lastName.trim()) {
      next.lastName = 'Last name is required';
    }
    const salary = Number(monthlySalary);
    if (monthlySalary.trim() === '' || Number.isNaN(salary)) {
      next.monthlySalary = 'Monthly salary is required';
    } else if (salary < 0) {
      next.monthlySalary = 'Monthly salary cannot be negative';
    } else if (hasMoreThanTwoDecimals(monthlySalary)) {
      next.monthlySalary = 'At most 2 decimal places';
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate();
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setBusy(true);
    setErrors({});
    try {
      await onSubmit({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        memberType,
        employmentType,
        // Each of these belongs to exactly one member type; send null for the
        // others so the record cannot contradict itself.
        budgetingModel: isBillable && budgetingModel !== '' ? budgetingModel : null,
        unbillableType: isUnbillable ? unbillableType : null,
        monthlySalary: Number(monthlySalary),
        projectId: projectId === '' ? null : projectId,
      });
    } catch (submitError) {
      setErrors({
        form:
          submitError instanceof Error ? submitError.message : 'Failed to save',
      });
      setBusy(false);
    }
  };

  return (
    <Modal
      title={member ? 'Edit member' : 'Add member'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={busy}
            data-testid="save-member"
          >
            {busy ? 'Saving...' : 'Save'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        {errors.form ? (
          <p className={styles.formError} role="alert">
            {errors.form}
          </p>
        ) : null}

        <div className={styles.row}>
          <Field
            label="First name"
            htmlFor="firstName"
            error={errors.firstName}
          >
            <input
              id="firstName"
              name="firstName"
              value={firstName}
              autoComplete="off"
              aria-invalid={errors.firstName ? 'true' : undefined}
              onChange={(event) => setFirstName(event.target.value)}
            />
          </Field>
          <Field label="Last name" htmlFor="lastName" error={errors.lastName}>
            <input
              id="lastName"
              name="lastName"
              value={lastName}
              autoComplete="off"
              aria-invalid={errors.lastName ? 'true' : undefined}
              onChange={(event) => setLastName(event.target.value)}
            />
          </Field>
        </div>

        <div className={styles.row}>
          <Field label="Member type" htmlFor="memberType">
            <select
              id="memberType"
              name="memberType"
              value={memberType}
              onChange={(event) =>
                setMemberType(event.target.value as MemberType)
              }
            >
              {MEMBER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {MEMBER_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Employment type" htmlFor="employmentType">
            <select
              id="employmentType"
              name="employmentType"
              value={employmentType}
              onChange={(event) =>
                setEmploymentType(event.target.value as EmploymentType)
              }
            >
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {EMPLOYMENT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className={styles.row}>
          <Field
            label="Monthly salary (USD)"
            htmlFor="monthlySalary"
            error={errors.monthlySalary}
          >
            <input
              id="monthlySalary"
              name="monthlySalary"
              type="number"
              min="0"
              step="0.01"
              value={monthlySalary}
              aria-invalid={errors.monthlySalary ? 'true' : undefined}
              onChange={(event) => setMonthlySalary(event.target.value)}
            />
          </Field>
          {isBillable ? (
            <Field
              label="Budgeting model"
              htmlFor="budgetingModel"
              hint="Only applies to billable members."
            >
              <select
                id="budgetingModel"
                name="budgetingModel"
                value={budgetingModel}
                onChange={(event) =>
                  setBudgetingModel(event.target.value as BudgetingModel | '')
                }
              >
                <option value="">None</option>
                {BUDGETING_MODELS.map((model) => (
                  <option key={model} value={model}>
                    {BUDGETING_MODEL_LABELS[model]}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          {isUnbillable ? (
            <Field
              label="Unbillable type"
              htmlFor="unbillableType"
              hint="Only applies to unbillable members."
            >
              <select
                id="unbillableType"
                name="unbillableType"
                value={unbillableType}
                onChange={(event) =>
                  setUnbillableType(event.target.value as UnbillableType)
                }
              >
                {UNBILLABLE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {UNBILLABLE_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </div>

        <Field
          label="Project"
          htmlFor="projectId"
          hint="A member can hold at most one project."
        >
          <select
            id="projectId"
            name="projectId"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">Unassigned</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </Field>

        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

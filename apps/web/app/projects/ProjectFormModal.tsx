'use client';

import { useState, type FormEvent } from 'react';
import type { ProjectDto, ProjectInput } from 'shared';
import { Button } from '../_components/Button';
import { Field } from '../_components/Field';
import { Modal } from '../_components/Modal';
import styles from './ProjectFormModal.module.scss';

interface ProjectFormModalProps {
  project: ProjectDto | null;
  onSubmit: (input: ProjectInput) => Promise<void>;
  onClose: () => void;
}

export function ProjectFormModal({
  project,
  onSubmit,
  onClose,
}: ProjectFormModalProps) {
  const [name, setName] = useState(project?.name ?? '');
  const [revenue, setRevenue] = useState(
    project?.revenue === null || project?.revenue === undefined
      ? ''
      : String(project.revenue),
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [revenueError, setRevenueError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    let invalid = false;
    if (!name.trim()) {
      setNameError('Name is required');
      invalid = true;
    } else {
      setNameError(null);
    }

    // Revenue is optional; only validate it when something was typed.
    const trimmedRevenue = revenue.trim();
    const parsedRevenue = trimmedRevenue === '' ? null : Number(trimmedRevenue);
    if (parsedRevenue !== null) {
      if (Number.isNaN(parsedRevenue)) {
        setRevenueError('Revenue must be a number');
        invalid = true;
      } else if (parsedRevenue < 0) {
        setRevenueError('Revenue cannot be negative');
        invalid = true;
      } else if (Math.round(parsedRevenue * 100) !== parsedRevenue * 100) {
        setRevenueError('At most 2 decimal places');
        invalid = true;
      } else {
        setRevenueError(null);
      }
    } else {
      setRevenueError(null);
    }

    if (invalid) {
      return;
    }

    setBusy(true);
    setFormError(null);
    try {
      await onSubmit({ name: name.trim(), revenue: parsedRevenue });
    } catch (submitError) {
      setFormError(
        submitError instanceof Error ? submitError.message : 'Failed to save',
      );
      setBusy(false);
    }
  };

  return (
    <Modal
      title={project ? 'Edit project' : 'Add project'}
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
            data-testid="save-project"
          >
            {busy ? 'Saving...' : 'Save'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        {formError ? (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        ) : null}

        <Field label="Name" htmlFor="project-name" error={nameError ?? undefined}>
          <input
            id="project-name"
            name="name"
            value={name}
            autoComplete="off"
            aria-invalid={nameError ? 'true' : undefined}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>

        <Field
          label="Revenue (USD)"
          htmlFor="project-revenue"
          error={revenueError ?? undefined}
          hint="Optional. Leave empty if it is not known yet."
        >
          <input
            id="project-revenue"
            name="revenue"
            type="number"
            min="0"
            step="0.01"
            value={revenue}
            aria-invalid={revenueError ? 'true' : undefined}
            onChange={(event) => setRevenue(event.target.value)}
          />
        </Field>

        {/* Allows Enter to submit without a visible duplicate button. */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

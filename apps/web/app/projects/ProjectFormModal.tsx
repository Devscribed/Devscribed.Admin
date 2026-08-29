'use client';

import { useState, type FormEvent } from 'react';
import type { ProjectDto, ProjectInput } from 'shared';
import { Button } from '../_components/Button';
import { Field } from '../_components/Field';
import { Modal } from '../_components/Modal';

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
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ name: name.trim() });
    } catch (submitError) {
      setError(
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
      <form onSubmit={handleSubmit}>
        <Field label="Name" htmlFor="project-name" error={error ?? undefined}>
          <input
            id="project-name"
            name="name"
            value={name}
            autoComplete="off"
            aria-invalid={error ? 'true' : undefined}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        {/* Allows Enter to submit without a visible duplicate button. */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

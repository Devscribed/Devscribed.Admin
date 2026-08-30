'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { MemberDto } from 'shared';
import { api, usd } from '../_lib/api';
import { hasMoreThanTwoDecimals } from '../_lib/money';
import styles from './EditableSalary.module.scss';

interface EditableSalaryProps {
  member: MemberDto;
  onSaved: (member: MemberDto) => void;
}

/**
 * A member's salary, editable in place (spec 04 section 1).
 *
 * Unlike the exclusion checkboxes on this page, saving here really does change
 * the member record — this is the same value the Members page shows.
 */
export function EditableSalary({ member, onSaved }: EditableSalaryProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(member.monthlySalary));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Escape also fires a blur; without this the blur would save what Escape
  // just discarded.
  const cancelled = useRef(false);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const startEditing = () => {
    setValue(String(member.monthlySalary));
    setError(null);
    setEditing(true);
  };

  const cancel = () => {
    cancelled.current = true;
    setEditing(false);
    setError(null);
  };

  const commit = async () => {
    const parsed = Number(value);
    if (value.trim() === '' || Number.isNaN(parsed)) {
      setError('Salary is required');
      return;
    }
    if (parsed < 0) {
      setError('Salary cannot be negative');
      return;
    }
    if (hasMoreThanTwoDecimals(value)) {
      setError('At most 2 decimal places');
      return;
    }
    if (parsed === member.monthlySalary) {
      setEditing(false);
      setError(null);
      return;
    }

    setBusy(true);
    try {
      const updated = await api.updateMember(member.id, {
        firstName: member.firstName,
        lastName: member.lastName,
        memberType: member.memberType,
        employmentType: member.employmentType,
        budgetingModel: member.budgetingModel,
        unbillableType: member.unbillableType,
        monthlySalary: parsed,
        projectId: member.project?.id ?? null,
      });
      onSaved(updated);
      setEditing(false);
      setError(null);
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'Failed to save',
      );
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void commit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      // Do not let the dialog-style Escape handling elsewhere pick this up.
      event.stopPropagation();
      cancel();
    }
  };

  if (!editing) {
    return (
      <button
        type="button"
        className={styles.display}
        onDoubleClick={startEditing}
        // Double-click alone would leave this unreachable from the keyboard.
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            startEditing();
          }
        }}
        aria-label={`Salary for ${member.firstName} ${member.lastName}, ${usd.format(
          member.monthlySalary,
        )}. Double-click or press Enter to edit`}
      >
        {usd.format(member.monthlySalary)}
      </button>
    );
  }

  return (
    <span className={styles.editor}>
      <input
        ref={inputRef}
        className={styles.input}
        type="number"
        min="0"
        step="0.01"
        value={value}
        disabled={busy}
        aria-invalid={error ? 'true' : undefined}
        aria-label={`Salary for ${member.firstName} ${member.lastName}`}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => {
          if (cancelled.current) {
            cancelled.current = false;
            return;
          }
          void commit();
        }}
      />
      {error ? (
        <span className={styles.error} role="alert">
          {error}
        </span>
      ) : null}
    </span>
  );
}

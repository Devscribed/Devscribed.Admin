'use client';

import { useState, type FormEvent } from 'react';
import {
  EXPENSE_COVERAGES,
  EXPENSE_COVERAGE_LABELS,
  ExpenseCoverage,
  ExpenseKind,
  type ExpenseDto,
  type ExpenseInput,
} from 'shared';
import { Button } from '../_components/Button';
import { Field } from '../_components/Field';
import { Modal } from '../_components/Modal';
import { hasMoreThanTwoDecimals } from '../_lib/money';
import styles from './ExpenseFormModal.module.scss';

interface ExpenseFormModalProps {
  /** Which table this expense belongs to. Fixed by the button that opened the form. */
  kind: ExpenseKind;
  expense: ExpenseDto | null;
  onSubmit: (input: ExpenseInput) => Promise<void>;
  onClose: () => void;
}

const KIND_TITLES: Record<ExpenseKind, string> = {
  [ExpenseKind.Monthly]: 'monthly expense',
  [ExpenseKind.PerMember]: 'per-member expense',
};

export function ExpenseFormModal({
  kind,
  expense,
  onSubmit,
  onClose,
}: ExpenseFormModalProps) {
  const [name, setName] = useState(expense?.name ?? '');
  const [cost, setCost] = useState(
    expense ? String(expense.cost) : '',
  );
  const [coverage, setCoverage] = useState<ExpenseCoverage>(
    expense?.coverage ?? ExpenseCoverage.AllModels,
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [costError, setCostError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isPerMember = kind === ExpenseKind.PerMember;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    let invalid = false;
    if (!name.trim()) {
      setNameError('Name is required');
      invalid = true;
    } else {
      setNameError(null);
    }

    const parsedCost = Number(cost);
    if (cost.trim() === '' || Number.isNaN(parsedCost)) {
      setCostError('Cost is required');
      invalid = true;
    } else if (parsedCost < 0) {
      setCostError('Cost cannot be negative');
      invalid = true;
    } else if (hasMoreThanTwoDecimals(cost)) {
      setCostError('At most 2 decimal places');
      invalid = true;
    } else {
      setCostError(null);
    }

    if (invalid) {
      return;
    }

    setBusy(true);
    setFormError(null);
    try {
      await onSubmit({
        name: name.trim(),
        cost: parsedCost,
        kind,
        coverage: isPerMember ? coverage : null,
      });
    } catch (submitError) {
      setFormError(
        submitError instanceof Error ? submitError.message : 'Failed to save',
      );
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`${expense ? 'Edit' : 'Add'} ${KIND_TITLES[kind]}`}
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
            data-testid="save-expense"
          >
            {busy ? 'Saving...' : 'Save'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        {formError ? (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        ) : null}

        <Field label="Name" htmlFor="expense-name" error={nameError ?? undefined}>
          <input
            id="expense-name"
            name="name"
            value={name}
            autoComplete="off"
            aria-invalid={nameError ? 'true' : undefined}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>

        <Field
          label={isPerMember ? 'Cost per member (USD)' : 'Cost per month (USD)'}
          htmlFor="expense-cost"
          error={costError ?? undefined}
          hint={
            isPerMember
              ? 'Spent for each member, so it grows with the team.'
              : 'Does not change when members are added or removed.'
          }
        >
          <input
            id="expense-cost"
            name="cost"
            type="number"
            min="0"
            step="0.01"
            value={cost}
            aria-invalid={costError ? 'true' : undefined}
            onChange={(event) => setCost(event.target.value)}
          />
        </Field>

        {isPerMember ? (
          <Field
            label="Covered by"
            htmlFor="expense-coverage"
            hint="Some per-member costs are only carried on outsource work."
          >
            <select
              id="expense-coverage"
              name="coverage"
              value={coverage}
              onChange={(event) =>
                setCoverage(event.target.value as ExpenseCoverage)
              }
            >
              {EXPENSE_COVERAGES.map((value) => (
                <option key={value} value={value}>
                  {EXPENSE_COVERAGE_LABELS[value]}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        {/* Allows Enter to submit without a visible duplicate button. */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

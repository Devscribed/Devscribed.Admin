'use client';

import { useState, type FormEvent } from 'react';
import { usd } from '../_lib/api';
import { hasMoreThanTwoDecimals } from '../_lib/money';
import { Button } from '../_components/Button';
import { Field } from '../_components/Field';
import styles from './OfficeExpenseSection.module.scss';

interface OfficeExpenseSectionProps {
  actualCost: number;
  /** Computed by the page, so the headline tile cannot drift from this. */
  availableBudget: number;
  /** Office Budget Per Billable Member, from settings. Shown as the formula. */
  budgetPerBillableMember: number;
  billableCount: number;
  onSave: (actualCost: number) => Promise<void>;
}

export function OfficeExpenseSection({
  actualCost,
  availableBudget,
  budgetPerBillableMember,
  billableCount,
  onSave,
}: OfficeExpenseSectionProps) {
  const [value, setValue] = useState(String(actualCost));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const difference = actualCost - availableBudget;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const parsed = Number(value);
    if (value.trim() === '' || Number.isNaN(parsed)) {
      setError('Office expense is required');
      return;
    }
    if (parsed < 0) {
      setError('Office expense cannot be negative');
      return;
    }
    if (hasMoreThanTwoDecimals(value)) {
      setError('At most 2 decimal places');
      return;
    }

    setError(null);
    setBusy(true);
    try {
      await onSave(parsed);
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Failed to save');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.section} data-testid="office-section">
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Office</h2>
          <p className={styles.note}>
            Tracked on its own because it is far larger than the other
            per-member costs.
          </p>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.row}>
          <div className={styles.budget}>
            <span className={styles.label}>Available budget</span>
            <span className={styles.amount} data-testid="office-budget">
              {usd.format(availableBudget)}
            </span>
            <span className={styles.formula}>
              {billableCount} billable &times;{' '}
              {usd.format(budgetPerBillableMember)} from settings
            </span>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <Field
              label="Actual expense (USD)"
              htmlFor="office-actual"
              error={error ?? undefined}
            >
              <input
                id="office-actual"
                name="actualCost"
                type="number"
                min="0"
                step="0.01"
                value={value}
                aria-invalid={error ? 'true' : undefined}
                onChange={(event) => {
                  setValue(event.target.value);
                  setSaved(false);
                }}
              />
            </Field>
            <div className={styles.actions}>
              {saved ? (
                <span className={styles.saved} role="status">
                  Saved
                </span>
              ) : null}
              <Button
                variant="primary"
                type="submit"
                disabled={busy}
                data-testid="save-office"
              >
                {busy ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </form>
        </div>

        <p
          className={
            difference > 0 ? `${styles.status} ${styles.over}` : styles.status
          }
          data-testid="office-status"
        >
          {difference > 0
            ? `Over budget by ${usd.format(difference)}`
            : difference < 0
              ? `${usd.format(-difference)} of budget left`
              : 'Exactly on budget'}
        </p>
      </div>
    </section>
  );
}

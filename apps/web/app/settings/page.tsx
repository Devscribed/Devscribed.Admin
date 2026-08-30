'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ExpenseKind,
  WORKING_HOURS_OPTIONS,
  type ExpenseDto,
  type SettingsInput,
} from 'shared';
import { api, usd } from '../_lib/api';
import { hasMoreThanTwoDecimals } from '../_lib/money';
import { Button } from '../_components/Button';
import { Field } from '../_components/Field';
import styles from './settings.module.scss';

type Draft = Record<keyof SettingsInput, string>;
type Errors = Partial<Record<keyof SettingsInput, string>>;

const MONEY_FIELDS: {
  key: keyof SettingsInput;
  label: string;
  hint: string;
}[] = [
  {
    key: 'staffBudgetPerBillableMember',
    label: 'Staff budget per billable member (USD)',
    hint: 'Budget for hiring additional supporting members.',
  },
  {
    key: 'officeBudgetPerBillableMember',
    label: 'Office budget per billable member (USD)',
    hint: 'Budget for office space.',
  },
  {
    key: 'designBudgetPerBillableMember',
    label: 'Design budget per billable member (USD)',
    hint: 'Budget for designers.',
  },
  {
    key: 'managementBudgetPerBillableMember',
    label: 'Management budget per billable member (USD)',
    hint: 'Budget for unbillable management.',
  },
];

export default function SettingsPage() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [perMemberExpenses, setPerMemberExpenses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [settings, expenses] = await Promise.all([
        api.getSettings(),
        api.listExpenses(),
      ]);
      setDraft({
        workingHoursPerMonth: String(settings.workingHoursPerMonth),
        averagePerMemberExpense: String(settings.averagePerMemberExpense),
        vacationSavingsPercent: String(settings.vacationSavingsPercent),
        staffBudgetPerBillableMember: String(
          settings.staffBudgetPerBillableMember,
        ),
        officeBudgetPerBillableMember: String(
          settings.officeBudgetPerBillableMember,
        ),
        designBudgetPerBillableMember: String(
          settings.designBudgetPerBillableMember,
        ),
        managementBudgetPerBillableMember: String(
          settings.managementBudgetPerBillableMember,
        ),
      });
      setPerMemberExpenses(
        (expenses as ExpenseDto[])
          .filter((expense) => expense.kind === ExpenseKind.PerMember)
          .reduce((sum, expense) => sum + expense.cost, 0),
      );
      setFormError(null);
    } catch (loadError) {
      setFormError(
        loadError instanceof Error ? loadError.message : 'Failed to load',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const set = (key: keyof SettingsInput, value: string) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
    setSaved(false);
  };

  const validateNumber = (
    raw: string,
    label: string,
    max?: number,
  ): string | undefined => {
    const value = Number(raw);
    if (raw.trim() === '' || Number.isNaN(value)) {
      return `${label} is required`;
    }
    if (value < 0) {
      return `${label} cannot be negative`;
    }
    if (max !== undefined && value > max) {
      return `${label} cannot be above ${max}`;
    }
    if (hasMoreThanTwoDecimals(raw)) {
      return 'At most 2 decimal places';
    }
    return undefined;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft) {
      return;
    }

    const found: Errors = {};
    const percent = validateNumber(
      draft.vacationSavingsPercent,
      'Vacation savings percent',
      100,
    );
    if (percent) {
      found.vacationSavingsPercent = percent;
    }
    const average = validateNumber(
      draft.averagePerMemberExpense,
      'Average per member expense',
    );
    if (average) {
      found.averagePerMemberExpense = average;
    }
    for (const field of MONEY_FIELDS) {
      const message = validateNumber(draft[field.key], 'Budget');
      if (message) {
        found[field.key] = message;
      }
    }

    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setErrors({});
    setBusy(true);
    setFormError(null);
    try {
      await api.updateSettings({
        workingHoursPerMonth: Number(draft.workingHoursPerMonth),
        averagePerMemberExpense: Number(draft.averagePerMemberExpense),
        vacationSavingsPercent: Number(draft.vacationSavingsPercent),
        staffBudgetPerBillableMember: Number(
          draft.staffBudgetPerBillableMember,
        ),
        officeBudgetPerBillableMember: Number(
          draft.officeBudgetPerBillableMember,
        ),
        designBudgetPerBillableMember: Number(
          draft.designBudgetPerBillableMember,
        ),
        managementBudgetPerBillableMember: Number(
          draft.managementBudgetPerBillableMember,
        ),
      });
      setSaved(true);
    } catch (submitError) {
      setFormError(
        submitError instanceof Error ? submitError.message : 'Failed to save',
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading || !draft) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.loading}>Loading...</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.subtitle}>
          Predefined values that budget calculations are based on.
        </p>
      </div>

      {formError ? (
        <div className={styles.banner} role="alert">
          {formError}
        </div>
      ) : null}

      {/* noValidate: min/max on the inputs would otherwise make the browser
          block submission with its own transient bubble, so the inline errors
          below each field would never appear. */}
      <form className={styles.card} onSubmit={handleSubmit} noValidate>
        <div className={styles.grid}>
          <Field
            label="Average working hours per month"
            htmlFor="workingHoursPerMonth"
            hint="Used as the month length in rate calculations."
          >
            <select
              id="workingHoursPerMonth"
              name="workingHoursPerMonth"
              value={draft.workingHoursPerMonth}
              onChange={(event) =>
                set('workingHoursPerMonth', event.target.value)
              }
            >
              {WORKING_HOURS_OPTIONS.map((hours) => (
                <option key={hours} value={hours}>
                  {hours}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Vacation savings (% of salary)"
            htmlFor="vacationSavingsPercent"
            error={errors.vacationSavingsPercent}
            hint="Put aside monthly to cover unbillable vacation time."
          >
            <input
              id="vacationSavingsPercent"
              name="vacationSavingsPercent"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={draft.vacationSavingsPercent}
              aria-invalid={errors.vacationSavingsPercent ? 'true' : undefined}
              onChange={(event) =>
                set('vacationSavingsPercent', event.target.value)
              }
            />
          </Field>
        </div>

        <Field
          label="Average per member expense (USD)"
          htmlFor="averagePerMemberExpense"
          error={errors.averagePerMemberExpense}
        >
          <input
            id="averagePerMemberExpense"
            name="averagePerMemberExpense"
            type="number"
            min="0"
            step="0.01"
            value={draft.averagePerMemberExpense}
            aria-invalid={errors.averagePerMemberExpense ? 'true' : undefined}
            onChange={(event) =>
              set('averagePerMemberExpense', event.target.value)
            }
          />
        </Field>

        {/* The recorded expenses are a suggestion only: this field is set by
            hand and deliberately independent of them. */}
        <p className={styles.suggestion} data-testid="per-member-suggestion">
          Recorded per-member expenses come to{' '}
          <strong>{usd.format(perMemberExpenses)}</strong> per member.
          <button
            type="button"
            className={styles.useValue}
            onClick={() =>
              set('averagePerMemberExpense', String(perMemberExpenses))
            }
          >
            Use this value
          </button>
        </p>

        <div className={styles.grid}>
          {MONEY_FIELDS.map((field) => (
            <Field
              key={field.key}
              label={field.label}
              htmlFor={field.key}
              error={errors[field.key]}
              hint={field.hint}
            >
              <input
                id={field.key}
                name={field.key}
                type="number"
                min="0"
                step="0.01"
                value={draft[field.key]}
                aria-invalid={errors[field.key] ? 'true' : undefined}
                onChange={(event) => set(field.key, event.target.value)}
              />
            </Field>
          ))}
        </div>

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
            data-testid="save-settings"
          >
            {busy ? 'Saving...' : 'Save settings'}
          </Button>
        </div>
      </form>
    </div>
  );
}

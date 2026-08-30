'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  EXPENSE_COVERAGE_LABELS,
  ExpenseKind,
  MemberType,
  type ExpenseDto,
  type ExpenseInput,
} from 'shared';
import { api, usd } from '../_lib/api';
import { Button } from '../_components/Button';
import { ConfirmDialog } from '../_components/ConfirmDialog';
import { StatRow, StatTile } from '../_components/StatTile';
import styles from '../_components/Table.module.scss';
import { ExpenseFormModal } from './ExpenseFormModal';
import { OfficeExpenseSection } from './OfficeExpenseSection';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [officeCost, setOfficeCost] = useState(0);
  const [officeBudgetPerMember, setOfficeBudgetPerMember] = useState(0);
  const [billableCount, setBillableCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formKind, setFormKind] = useState<ExpenseKind | null>(null);
  const [editing, setEditing] = useState<ExpenseDto | null>(null);
  const [deleting, setDeleting] = useState<ExpenseDto | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      // The office budget is derived from settings and the billable headcount,
      // so this page needs all three.
      const [nextExpenses, office, settings, members] = await Promise.all([
        api.listExpenses(),
        api.getOfficeExpense(),
        api.getSettings(),
        api.listMembers(),
      ]);
      setExpenses(nextExpenses);
      setOfficeCost(office.actualCost);
      setOfficeBudgetPerMember(settings.officeBudgetPerBillableMember);
      setBillableCount(
        members.filter((member) => member.memberType === MemberType.Billable)
          .length,
      );
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'Failed to load',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const closeForm = () => {
    setFormKind(null);
    setEditing(null);
  };

  const handleSubmit = async (input: ExpenseInput) => {
    if (editing) {
      await api.updateExpense(editing.id, input);
    } else {
      await api.createExpense(input);
    }
    closeForm();
    await load();
  };

  const handleDelete = async () => {
    if (!deleting) {
      return;
    }
    setDeleteBusy(true);
    try {
      await api.deleteExpense(deleting.id);
      setDeleting(null);
      await load();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : 'Failed to delete',
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  const monthly = expenses.filter(
    (expense) => expense.kind === ExpenseKind.Monthly,
  );
  const perMember = expenses.filter(
    (expense) => expense.kind === ExpenseKind.PerMember,
  );
  const monthlyTotal = monthly.reduce((sum, e) => sum + e.cost, 0);
  const perMemberTotal = perMember.reduce((sum, e) => sum + e.cost, 0);
  const officeBudget = officeBudgetPerMember * billableCount;
  const officeDifference = officeCost - officeBudget;

  const renderSection = (
    kind: ExpenseKind,
    title: string,
    note: string,
    rows: ExpenseDto[],
    total: number,
    totalLabel: string,
    testId: string,
  ) => (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>{title}</h2>
          <p className={styles.sectionNote}>{note}</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setFormKind(kind)}
          data-testid={`add-${testId}`}
        >
          Add expense
        </Button>
      </div>

      <div className={styles.card}>
        {rows.length === 0 ? (
          <p className={styles.empty}>Nothing here yet.</p>
        ) : (
          <div className={styles.scroll}>
            <table className={styles.table} data-testid={`${testId}-table`}>
              <thead>
                <tr>
                  <th>Name</th>
                  {kind === ExpenseKind.PerMember ? <th>Covered by</th> : null}
                  <th className={styles.numeric}>Cost</th>
                  <th className={styles.actions}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((expense) => (
                  <tr key={expense.id}>
                    <td>{expense.name}</td>
                    {kind === ExpenseKind.PerMember ? (
                      <td>
                        {expense.coverage
                          ? EXPENSE_COVERAGE_LABELS[expense.coverage]
                          : null}
                      </td>
                    ) : null}
                    <td className={styles.numeric}>{usd.format(expense.cost)}</td>
                    <td className={styles.actions}>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setEditing(expense);
                          setFormKind(kind);
                        }}
                        aria-label={`Edit ${expense.name}`}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setDeleting(expense)}
                        aria-label={`Delete ${expense.name}`}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr data-testid={`${testId}-total`}>
                  <td colSpan={kind === ExpenseKind.PerMember ? 2 : 1}>
                    {totalLabel}
                  </td>
                  <td className={styles.numeric}>{usd.format(total)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>Expenses</h1>
        </div>
      </div>

      {!loading ? (
        <StatRow>
          <StatTile
            label="Monthly expenses"
            value={usd.format(monthlyTotal)}
            testId="stat-monthly"
            hint={`${monthly.length} fixed, independent of headcount`}
          />
          <StatTile
            label="Per member"
            value={usd.format(perMemberTotal)}
            testId="stat-per-member"
            hint={`${perMember.length} costs, for every member`}
          />
          <StatTile
            label="Office"
            value={usd.format(officeCost)}
            testId="stat-office"
            hint={
              officeDifference > 0
                ? `${usd.format(officeBudget)} budget · over by ${usd.format(
                    officeDifference,
                  )}`
                : officeDifference < 0
                  ? `${usd.format(officeBudget)} budget · ${usd.format(
                      -officeDifference,
                    )} left`
                  : `${usd.format(officeBudget)} budget · exactly on budget`
            }
          />
        </StatRow>
      ) : null}

      {error ? (
        <div className={styles.banner} role="alert">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className={styles.card}>
          <p className={styles.loading}>Loading...</p>
        </div>
      ) : (
        <>
          {renderSection(
            ExpenseKind.Monthly,
            'Monthly expenses',
            'Do not increase or decrease when members are added or removed.',
            monthly,
            monthlyTotal,
            'Total per month',
            'monthly',
          )}
          {renderSection(
            ExpenseKind.PerMember,
            'Per-member expenses',
            'Spent for each member, so they must be covered by rates.',
            perMember,
            perMemberTotal,
            'Total per member',
            'per-member',
          )}
          <OfficeExpenseSection
            actualCost={officeCost}
            availableBudget={officeBudget}
            budgetPerBillableMember={officeBudgetPerMember}
            billableCount={billableCount}
            onSave={async (actualCost) => {
              const updated = await api.updateOfficeExpense({ actualCost });
              setOfficeCost(updated.actualCost);
            }}
          />
        </>
      )}

      {formKind !== null ? (
        <ExpenseFormModal
          kind={formKind}
          expense={editing}
          onSubmit={handleSubmit}
          onClose={closeForm}
        />
      ) : null}

      {deleting ? (
        <ConfirmDialog
          title="Delete expense"
          message={`Delete "${deleting.name}"? This cannot be undone.`}
          confirmLabel="Delete"
          busy={deleteBusy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </div>
  );
}

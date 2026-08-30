'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  ExpenseKind,
  MemberType,
  type ExpenseDto,
  type MemberDto,
  type ProjectDto,
  type SettingsDto,
} from 'shared';
import { api, usd } from '../_lib/api';
import { computeTotals, groupMembers } from '../_lib/dashboard';
import {
  pruneExclusions,
  useExclusions,
  type ExclusionKind,
} from '../_lib/exclusions';
import { StatRow, StatTile } from '../_components/StatTile';
import { EditableSalary } from './EditableSalary';
import styles from './dashboard.module.scss';

export default function DashboardPage() {
  const [members, setMembers] = useState<MemberDto[]>([]);
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [settings, setSettings] = useState<SettingsDto | null>(null);
  const [officeExpense, setOfficeExpense] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { excluded, toggle, includeAll } = useExclusions();

  const load = useCallback(async () => {
    try {
      const [nextMembers, nextProjects, nextExpenses, nextSettings, office] =
        await Promise.all([
          api.listMembers(),
          api.listProjects(),
          api.listExpenses(),
          api.getSettings(),
          api.getOfficeExpense(),
        ]);
      setMembers(nextMembers);
      setProjects(nextProjects);
      setExpenses(nextExpenses);
      setSettings(nextSettings);
      setOfficeExpense(office.actualCost);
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

  if (loading) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Dashboard</h1>
        <p className={styles.loading}>Loading...</p>
      </div>
    );
  }

  const excludedMembers = pruneExclusions(members, excluded.members);
  const excludedExpenses = pruneExclusions(expenses, excluded.expenses);
  const excludedProjects = pruneExclusions(projects, excluded.projects);

  const includedMembers = members.filter((m) => !excludedMembers.has(m.id));
  const includedExpenses = expenses.filter((e) => !excludedExpenses.has(e.id));
  const includedProjects = projects.filter((p) => !excludedProjects.has(p.id));

  const groups = groupMembers(members, excludedMembers, settings);
  const totals = computeTotals(
    includedMembers,
    includedProjects,
    includedExpenses,
    officeExpense,
  );
  const billable =
    groups.find((group) => group.type === MemberType.Billable)?.count ?? 0;

  // Listed in full so an excluded row can be brought back; every number above
  // comes from the included set only.
  const monthlyExpenses = expenses.filter(
    (expense) => expense.kind === ExpenseKind.Monthly,
  );

  const panelHeader = (title: string, kind: ExclusionKind, count: number) => (
    <div className={styles.panelHeader}>
      <h2 className={styles.cardTitle}>{title}</h2>
      {count > 0 ? (
        <button
          type="button"
          className={styles.includeAll}
          onClick={() => includeAll(kind)}
          data-testid={`include-all-${kind}`}
        >
          {count} excluded &middot; include all
        </button>
      ) : null}
    </div>
  );

  const toggleRow = ({
    kind,
    id,
    isExcluded,
    label,
    note,
    amount,
    ariaLabel,
  }: {
    kind: ExclusionKind;
    id: string;
    isExcluded: boolean;
    label: string;
    /** Secondary detail shown after the label, e.g. a member's project. */
    note?: string | null;
    amount: ReactNode;
    ariaLabel: string;
  }) => (
    <li
      key={id}
      className={isExcluded ? `${styles.row} ${styles.excludedRow}` : styles.row}
    >
      <label className={styles.memberLabel}>
        <input
          type="checkbox"
          className={styles.checkbox}
          checked={!isExcluded}
          onChange={() => toggle(kind, id)}
          aria-label={ariaLabel}
        />
        <span className={styles.rowLabel}>{label}</span>
        {note ? <span className={styles.rowNote}>{note}</span> : null}
      </label>
      <span className={styles.amount}>{amount}</span>
    </li>
  );

  const memberRow = (member: MemberDto) =>
    toggleRow({
      kind: 'members',
      id: member.id,
      isExcluded: excludedMembers.has(member.id),
      label: `${member.firstName} ${member.lastName}`,
      note: member.project?.name ?? null,
      amount: (
        <EditableSalary
          member={member}
          onSaved={(updated) =>
            setMembers((current) =>
              current.map((row) => (row.id === updated.id ? updated : row)),
            )
          }
        />
      ),
      ariaLabel: `Include ${member.firstName} ${member.lastName} in calculations`,
    });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Dashboard</h1>

      {error ? (
        <div className={styles.banner} role="alert">
          {error}
        </div>
      ) : null}

      <StatRow>
        <StatTile
          label="Members"
          value={String(totals.memberCount)}
          testId="stat-members"
          hint={
            excludedMembers.size > 0
              ? `${billable} billable · ${excludedMembers.size} excluded`
              : `${billable} billable`
          }
        />
        <StatTile
          label="Salaries"
          value={usd.format(totals.totalSalaries)}
          testId="stat-salaries"
          hint="Gross, per month"
        />
        <StatTile
          label="Expenses"
          value={usd.format(totals.totalExpenses)}
          testId="stat-expenses"
          hint={`${usd.format(
            totals.monthlyExpenseTotal,
          )} monthly + ${usd.format(
            totals.perMemberExpenseForAll,
          )} per member + ${usd.format(totals.officeExpense)} office`}
        />
      </StatRow>

      <div className={styles.columns}>
        <section className={styles.card} data-testid="members-panel">
          {panelHeader('Members', 'members', excludedMembers.size)}

          {groups.map((group) => (
            <div key={group.type} className={styles.group}>
              <div
                className={styles.groupHeader}
                data-testid={`group-${group.type}`}
              >
                <span className={styles.groupName}>{group.label}</span>
                <span className={styles.groupCount}>{group.count}</span>
                {group.projectedBudget !== null ? (
                  <span
                    className={styles.projected}
                    data-testid={`projected-${group.type}`}
                  >
                    Projected {usd.format(group.projectedBudget)}
                  </span>
                ) : null}
                <span className={styles.groupTotal}>
                  {usd.format(group.totalSalary)}
                </span>
              </div>
              {group.members.length === 0 ? (
                <p className={styles.groupEmpty}>None</p>
              ) : group.subgroups ? (
                group.subgroups.map((subgroup) => (
                  <div key={subgroup.type} className={styles.subgroup}>
                    <div
                      className={styles.subgroupHeader}
                      data-testid={`subgroup-${subgroup.type}`}
                    >
                      <span className={styles.subgroupName}>
                        {subgroup.label}
                      </span>
                      <span className={styles.groupCount}>
                        {subgroup.count}
                      </span>
                      {subgroup.projectedBudget !== null ? (
                        <span
                          className={styles.projected}
                          data-testid={`projected-${subgroup.type}`}
                        >
                          Projected {usd.format(subgroup.projectedBudget)}
                        </span>
                      ) : null}
                      <span className={styles.subgroupTotal}>
                        {usd.format(subgroup.totalSalary)}
                      </span>
                    </div>
                    {subgroup.members.length === 0 ? (
                      <p className={styles.groupEmpty}>None</p>
                    ) : (
                      <ul className={styles.list}>
                        {subgroup.members.map((member) => memberRow(member))}
                      </ul>
                    )}
                  </div>
                ))
              ) : (
                <ul className={styles.list}>
                  {group.members.map((member) => memberRow(member))}
                </ul>
              )}
            </div>
          ))}

          <div className={styles.total} data-testid="members-total">
            <span>All members ({totals.memberCount})</span>
            <span className={styles.amount}>
              {usd.format(totals.totalSalaries)}
            </span>
          </div>
        </section>

        <div className={styles.rightColumn}>
          <section className={styles.card} data-testid="expenses-panel">
            {panelHeader('Expenses', 'expenses', excludedExpenses.size)}

            {monthlyExpenses.length === 0 ? (
              <p className={styles.groupEmpty}>No monthly expenses yet</p>
            ) : (
              <ul className={styles.list}>
                {monthlyExpenses.map((expense) =>
                  toggleRow({
                    kind: 'expenses',
                    id: expense.id,
                    isExcluded: excludedExpenses.has(expense.id),
                    label: expense.name,
                    amount: usd.format(expense.cost),
                    ariaLabel: `Include ${expense.name} in calculations`,
                  }),
                )}
              </ul>
            )}

            <div className={styles.subtotal} data-testid="monthly-total">
              <span>Monthly expenses</span>
              <span className={styles.amount}>
                {usd.format(totals.monthlyExpenseTotal)}
              </span>
            </div>

            <div className={styles.subtotal} data-testid="per-member-total">
              <span>
                Per member
                <span className={styles.formula}>
                  {usd.format(totals.perMemberExpenseTotal)} &times;{' '}
                  {totals.memberCount} members
                </span>
              </span>
              <span className={styles.amount}>
                {usd.format(totals.perMemberExpenseForAll)}
              </span>
            </div>

            <div className={styles.subtotal} data-testid="office-total">
              <span>Office</span>
              <span className={styles.amount}>
                {usd.format(totals.officeExpense)}
              </span>
            </div>

            <div className={styles.total} data-testid="expenses-total">
              <span>All expenses</span>
              <span className={styles.amount}>
                {usd.format(totals.totalExpenses)}
              </span>
            </div>
          </section>

          <section className={styles.card} data-testid="projects-panel">
            {panelHeader('Projects', 'projects', excludedProjects.size)}

            {projects.length === 0 ? (
              <p className={styles.groupEmpty}>No projects yet</p>
            ) : (
              <ul className={styles.list}>
                {projects.map((project) =>
                  toggleRow({
                    kind: 'projects',
                    id: project.id,
                    isExcluded: excludedProjects.has(project.id),
                    label: project.name,
                    amount:
                      project.revenue === null ? (
                        <span className={styles.muted}>&mdash;</span>
                      ) : (
                        usd.format(project.revenue)
                      ),
                    ariaLabel: `Include ${project.name} in calculations`,
                  }),
                )}
              </ul>
            )}

            <div className={styles.total} data-testid="revenue-total">
              <span>Total revenue</span>
              <span className={styles.amount}>
                {usd.format(totals.totalRevenue)}
              </span>
            </div>
          </section>
        </div>
      </div>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Profitability</h2>
        <div className={styles.scroll}>
          <table className={styles.profitTable} data-testid="profitability">
            <thead>
              <tr>
                <th>Total revenue</th>
                <th>Total salaries</th>
                <th>Total expenses</th>
                <th>Profitability</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{usd.format(totals.totalRevenue)}</td>
                <td>&minus;{usd.format(totals.totalSalaries)}</td>
                <td>&minus;{usd.format(totals.totalExpenses)}</td>
                <td
                  className={
                    totals.profitability < 0
                      ? `${styles.profit} ${styles.negative}`
                      : styles.profit
                  }
                  data-testid="profit-value"
                >
                  {usd.format(totals.profitability)}
                  {totals.profitability < 0 ? (
                    <span className={styles.lossTag}>Loss</span>
                  ) : null}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

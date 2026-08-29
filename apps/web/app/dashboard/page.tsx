'use client';

import { useCallback, useEffect, useState } from 'react';
import { MemberType, type ExpenseDto, type MemberDto, type ProjectDto } from 'shared';
import { api, usd } from '../_lib/api';
import { computeTotals, groupMembers } from '../_lib/dashboard';
import { StatRow, StatTile } from '../_components/StatTile';
import styles from './dashboard.module.scss';

const EXCLUDED_STORAGE_KEY = 'devscribed-admin.dashboard.excluded-members';

/**
 * Excluding someone is a what-if on this page only: it is never sent to the
 * API and changes nothing about the member record. Keeping it in localStorage
 * means a refresh does not silently drop the scenario being modelled.
 */
function persistExcluded(ids: ReadonlySet<string>): void {
  try {
    window.localStorage.setItem(
      EXCLUDED_STORAGE_KEY,
      JSON.stringify([...ids]),
    );
  } catch {
    // Storage being unavailable must not break the toggle itself.
  }
}

export default function DashboardPage() {
  const [members, setMembers] = useState<MemberDto[]>([]);
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      const [nextMembers, nextProjects, nextExpenses] = await Promise.all([
        api.listMembers(),
        api.listProjects(),
        api.listExpenses(),
      ]);
      setMembers(nextMembers);
      setProjects(nextProjects);
      setExpenses(nextExpenses);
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

  // Read after mount, never during render: these pages are prerendered and
  // localStorage does not exist at build time.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(EXCLUDED_STORAGE_KEY);
      if (stored) {
        setExcluded(new Set(JSON.parse(stored) as string[]));
      }
    } catch {
      // A blocked or unreadable store just means nothing is excluded.
    }
  }, []);

  const toggleMember = (id: string) => {
    setExcluded((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      persistExcluded(next);
      return next;
    });
  };

  const includeAll = () => {
    const empty = new Set<string>();
    persistExcluded(empty);
    setExcluded(empty);
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Dashboard</h1>
        <p className={styles.loading}>Loading...</p>
      </div>
    );
  }

  // Stale ids (a member deleted since) must not count as exclusions.
  const activeExcluded = new Set(
    members.filter((member) => excluded.has(member.id)).map((m) => m.id),
  );
  const includedMembers = members.filter(
    (member) => !activeExcluded.has(member.id),
  );

  const groups = groupMembers(members, activeExcluded);
  const totals = computeTotals(includedMembers, projects, expenses);
  const billable =
    groups.find((group) => group.type === MemberType.Billable)?.count ?? 0;
  const excludedCount = activeExcluded.size;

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
            excludedCount > 0
              ? `${billable} billable · ${excludedCount} excluded`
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
          hint={`${usd.format(totals.monthlyExpenseTotal)} monthly + ${usd.format(
            totals.perMemberExpenseForAll,
          )} per member`}
        />
      </StatRow>

      <div className={styles.columns}>
        <section className={styles.card} data-testid="members-panel">
          <div className={styles.panelHeader}>
            <h2 className={styles.cardTitle}>Members</h2>
            {excludedCount > 0 ? (
              <button
                type="button"
                className={styles.includeAll}
                onClick={includeAll}
                data-testid="include-all"
              >
                {excludedCount} excluded &middot; include all
              </button>
            ) : null}
          </div>

          {groups.map((group) => (
            <div key={group.type} className={styles.group}>
              <div
                className={styles.groupHeader}
                data-testid={`group-${group.type}`}
              >
                <span className={styles.groupName}>{group.label}</span>
                <span className={styles.groupCount}>{group.count}</span>
                <span className={styles.groupTotal}>
                  {usd.format(group.totalSalary)}
                </span>
              </div>
              {group.members.length === 0 ? (
                <p className={styles.groupEmpty}>None</p>
              ) : (
                <ul className={styles.list}>
                  {group.members.map((member) => {
                    const isExcluded = activeExcluded.has(member.id);
                    return (
                      <li
                        key={member.id}
                        className={
                          isExcluded
                            ? `${styles.row} ${styles.excludedRow}`
                            : styles.row
                        }
                      >
                        <label className={styles.memberLabel}>
                          <input
                            type="checkbox"
                            className={styles.checkbox}
                            checked={!isExcluded}
                            onChange={() => toggleMember(member.id)}
                            aria-label={`Include ${member.firstName} ${member.lastName} in calculations`}
                          />
                          <span>
                            {member.firstName} {member.lastName}
                          </span>
                        </label>
                        <span className={styles.amount}>
                          {usd.format(member.monthlySalary)}
                        </span>
                      </li>
                    );
                  })}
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
            <h2 className={styles.cardTitle}>Expenses</h2>

            {totals.monthlyExpenses.length === 0 ? (
              <p className={styles.groupEmpty}>No monthly expenses yet</p>
            ) : (
              <ul className={styles.list}>
                {totals.monthlyExpenses.map((expense) => (
                  <li key={expense.id} className={styles.row}>
                    <span>{expense.name}</span>
                    <span className={styles.amount}>
                      {usd.format(expense.cost)}
                    </span>
                  </li>
                ))}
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

            <div className={styles.total} data-testid="expenses-total">
              <span>All expenses</span>
              <span className={styles.amount}>
                {usd.format(totals.totalExpenses)}
              </span>
            </div>
          </section>

          <section className={styles.card} data-testid="projects-panel">
            <h2 className={styles.cardTitle}>Projects</h2>

            {projects.length === 0 ? (
              <p className={styles.groupEmpty}>No projects yet</p>
            ) : (
              <ul className={styles.list}>
                {projects.map((project) => (
                  <li key={project.id} className={styles.row}>
                    <span>{project.name}</span>
                    <span className={styles.amount}>
                      {project.revenue === null ? (
                        <span className={styles.muted}>&mdash;</span>
                      ) : (
                        usd.format(project.revenue)
                      )}
                    </span>
                  </li>
                ))}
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

'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BUDGETING_MODEL_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  MEMBER_TYPE_LABELS,
  UNBILLABLE_TYPE_LABELS,
  type MemberDto,
  type MemberInput,
  type ProjectDto,
} from 'shared';
import { api, usd } from '../_lib/api';
import { Button } from '../_components/Button';
import { ConfirmDialog } from '../_components/ConfirmDialog';
import { StatRow, StatTile } from '../_components/StatTile';
import styles from '../_components/Table.module.scss';
import { MemberFormModal } from './MemberFormModal';

export default function MembersPage() {
  const [members, setMembers] = useState<MemberDto[]>([]);
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MemberDto | null>(null);
  const [deleting, setDeleting] = useState<MemberDto | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [nextMembers, nextProjects] = await Promise.all([
        api.listMembers(),
        api.listProjects(),
      ]);
      setMembers(nextMembers);
      setProjects(nextProjects);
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
    setFormOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (input: MemberInput) => {
    if (editing) {
      await api.updateMember(editing.id, input);
    } else {
      await api.createMember(input);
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
      await api.deleteMember(deleting.id);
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

  const totalSalary = members.reduce(
    (sum, member) => sum + member.monthlySalary,
    0,
  );
  const assignedCount = members.filter((member) => member.project).length;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>Members</h1>
        </div>
        <Button
          variant="primary"
          onClick={() => setFormOpen(true)}
          data-testid="add-member"
        >
          Add member
        </Button>
      </div>

      {!loading ? (
        <StatRow>
          <StatTile
            label="Members"
            value={String(members.length)}
            testId="stat-members"
            hint={
              assignedCount > 0
                ? `${assignedCount} on a project`
                : 'None on a project'
            }
          />
          <StatTile
            label="Total per month"
            value={usd.format(totalSalary)}
            testId="stat-total"
            hint="Gross salaries, USD"
          />
        </StatRow>
      ) : null}

      {error ? (
        <div className={styles.banner} role="alert">
          {error}
        </div>
      ) : null}

      <div className={styles.card}>
        {loading ? (
          <p className={styles.loading}>Loading...</p>
        ) : members.length === 0 ? (
          <p className={styles.empty}>
            No members yet. Add one to start building the budget.
          </p>
        ) : (
          <div className={styles.scroll}>
            <table className={styles.table} data-testid="members-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Member type</th>
                  <th>Employment type</th>
                  <th>Budgeting model</th>
                  <th>Project</th>
                  <th className={styles.numeric}>Monthly salary</th>
                  <th className={styles.actions}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id}>
                    <td>
                      {member.firstName} {member.lastName}
                    </td>
                    <td>
                      {MEMBER_TYPE_LABELS[member.memberType]}
                      {member.unbillableType ? (
                        <span className={styles.muted}>
                          {' '}
                          &middot; {UNBILLABLE_TYPE_LABELS[member.unbillableType]}
                        </span>
                      ) : null}
                    </td>
                    <td>{EMPLOYMENT_TYPE_LABELS[member.employmentType]}</td>
                    <td>
                      {member.budgetingModel ? (
                        BUDGETING_MODEL_LABELS[member.budgetingModel]
                      ) : (
                        <span className={styles.muted}>&mdash;</span>
                      )}
                    </td>
                    <td>
                      {member.project ? (
                        member.project.name
                      ) : (
                        <span className={styles.muted}>Unassigned</span>
                      )}
                    </td>
                    <td className={styles.numeric}>
                      {usd.format(member.monthlySalary)}
                    </td>
                    <td className={styles.actions}>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setEditing(member);
                          setFormOpen(true);
                        }}
                        aria-label={`Edit ${member.firstName} ${member.lastName}`}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setDeleting(member)}
                        aria-label={`Delete ${member.firstName} ${member.lastName}`}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formOpen ? (
        <MemberFormModal
          member={editing}
          projects={projects}
          onSubmit={handleSubmit}
          onClose={closeForm}
        />
      ) : null}

      {deleting ? (
        <ConfirmDialog
          title="Delete member"
          message={`Delete ${deleting.firstName} ${deleting.lastName}? This cannot be undone.`}
          confirmLabel="Delete"
          busy={deleteBusy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </div>
  );
}

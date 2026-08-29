'use client';

import { useCallback, useEffect, useState } from 'react';
import type { MemberDto, ProjectDto, ProjectInput } from 'shared';
import { api, usd } from '../_lib/api';
import { Button } from '../_components/Button';
import { ConfirmDialog } from '../_components/ConfirmDialog';
import { StatRow, StatTile } from '../_components/StatTile';
import styles from '../_components/Table.module.scss';
import { ProjectFormModal } from './ProjectFormModal';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [members, setMembers] = useState<MemberDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectDto | null>(null);
  const [deleting, setDeleting] = useState<ProjectDto | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      // Members are needed to populate the picker on the project form.
      const [nextProjects, nextMembers] = await Promise.all([
        api.listProjects(),
        api.listMembers(),
      ]);
      setProjects(nextProjects);
      setMembers(nextMembers);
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

  const handleSubmit = async (input: ProjectInput) => {
    if (editing) {
      await api.updateProject(editing.id, input);
    } else {
      await api.createProject(input);
    }
    closeForm();
    await load();
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const handleDelete = async () => {
    if (!deleting) {
      return;
    }
    setDeleteBusy(true);
    try {
      await api.deleteProject(deleting.id);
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

  const totalRevenue = projects.reduce(
    (sum, project) => sum + (project.revenue ?? 0),
    0,
  );
  const assignedMembers = projects.reduce(
    (sum, project) => sum + project.memberCount,
    0,
  );
  // Revenue is optional, so the total can understate. Say so on the tile
  // rather than presenting a partial figure as if it were complete.
  const missingRevenue = projects.filter(
    (project) => project.revenue === null,
  ).length;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>Projects</h1>
        </div>
        <Button
          variant="primary"
          onClick={() => setFormOpen(true)}
          data-testid="add-project"
        >
          Add project
        </Button>
      </div>

      {!loading ? (
        <StatRow>
          <StatTile
            label="Projects"
            value={String(projects.length)}
            testId="stat-projects"
            hint={
              assignedMembers > 0
                ? `${assignedMembers} members assigned`
                : 'No members assigned'
            }
          />
          <StatTile
            label="Revenue per month"
            value={usd.format(totalRevenue)}
            testId="stat-revenue"
            hint={
              missingRevenue > 0
                ? `${missingRevenue} of ${projects.length} have no revenue set`
                : 'Across all projects, USD'
            }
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
        ) : projects.length === 0 ? (
          <p className={styles.empty}>
            No projects yet. Add one to assign members to it.
          </p>
        ) : (
          <div className={styles.scroll}>
            <table className={styles.table} data-testid="projects-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th className={styles.numeric}>Revenue</th>
                  <th className={styles.numeric}>Members</th>
                  <th className={styles.actions}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>{project.name}</td>
                    <td className={styles.numeric}>
                      {project.revenue === null ? (
                        <span className={styles.muted}>&mdash;</span>
                      ) : (
                        usd.format(project.revenue)
                      )}
                    </td>
                    <td className={styles.numeric}>
                      {project.memberCount > 0 ? (
                        project.memberCount
                      ) : (
                        <span className={styles.muted}>0</span>
                      )}
                    </td>
                    <td className={styles.actions}>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setEditing(project);
                          setFormOpen(true);
                        }}
                        aria-label={`Edit ${project.name}`}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setDeleting(project)}
                        aria-label={`Delete ${project.name}`}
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
        <ProjectFormModal
          project={editing}
          members={members}
          onSubmit={handleSubmit}
          onClose={closeForm}
        />
      ) : null}

      {deleting ? (
        <ConfirmDialog
          title="Delete project"
          message={
            deleting.memberCount > 0
              ? `Delete "${deleting.name}"? ${deleting.memberCount} member${
                  deleting.memberCount === 1 ? '' : 's'
                } will be unassigned but not deleted.`
              : `Delete "${deleting.name}"? This cannot be undone.`
          }
          confirmLabel="Delete"
          busy={deleteBusy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </div>
  );
}

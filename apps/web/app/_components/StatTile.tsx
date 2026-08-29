'use client';

import type { ReactNode } from 'react';
import styles from './StatTile.module.scss';

interface StatTileProps {
  label: string;
  value: string;
  hint?: string;
  testId?: string;
}

export function StatTile({ label, value, hint, testId }: StatTileProps) {
  return (
    <div className={styles.tile} data-testid={testId}>
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{value}</span>
      {hint ? <span className={styles.hint}>{hint}</span> : null}
    </div>
  );
}

export function StatRow({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}

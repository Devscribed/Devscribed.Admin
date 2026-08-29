import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { NavBar } from './_components/NavBar';
import './global.scss';

export const metadata: Metadata = {
  title: 'Devscribed Admin',
  description: 'Budgeting tool: members and projects',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <NavBar />
        <main>{children}</main>
      </body>
    </html>
  );
}

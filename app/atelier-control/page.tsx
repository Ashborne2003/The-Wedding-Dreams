import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Atelier Admin Control | The Wedding Dreams®',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AtelierControlPage() {
  return <AppShell initialView="admin" />;
}

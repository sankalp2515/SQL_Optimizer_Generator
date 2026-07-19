import React from 'react';
import AppLayout from '@/components/AppLayout';
import AnalyticsPageClient from './components/AnalyticsPageClient';

export default function AnalyticsPage() {
  return (
    <AppLayout>
      <AnalyticsPageClient />
    </AppLayout>
  );
}
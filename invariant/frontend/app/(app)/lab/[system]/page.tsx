import { Suspense } from 'react';
import { Lab } from '@/components/lab/Lab';

export default async function LabPage({ params }: { params: Promise<{ system: string }> }) {
  const { system } = await params;
  return (
    <Suspense>
      <Lab key={system} systemId={system} />
    </Suspense>
  );
}

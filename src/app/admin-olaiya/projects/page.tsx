'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useAsk } from '@/components/leads/useAsk';
import { ProjectsDesk } from '@/components/project/ProjectsDesk';

const Projects = () => {
  const { ask, connected } = useAsk(), id = useSearchParams().get('open') ?? undefined;
  return connected ? <ProjectsDesk ask={ask} first={{ id }} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there are no projects to show.</p>;
};
const ProjectsPage = () => <Suspense><Projects /></Suspense>;

export default ProjectsPage;

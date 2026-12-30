'use client';

import { LinksDesk } from '@/components/business/LinksDesk';
import { useAsk } from '@/components/leads/useAsk';

const LinksPage = () => {
  const { ask, connected } = useAsk();
  return connected ? <LinksDesk ask={ask} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there is nothing to show.</p>;
};

export default LinksPage;

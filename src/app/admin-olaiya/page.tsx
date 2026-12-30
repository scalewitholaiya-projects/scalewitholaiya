'use client';

import { useState } from 'react';
import { NumbersDesk } from '@/components/business/NumbersDesk';
import { WebsiteCounts } from '@/components/business/WebsiteCounts';
import { useAsk } from '@/components/leads/useAsk';

/** The first page of the admin: the business in six numbers. The website's own counts are at the foot, and are read only when he opens them. */
const NumbersPage = () => {
  const { ask, connected } = useAsk(), [open, setOpen] = useState(false);
  if (!connected) return <WebsiteCounts />;
  return <NumbersDesk ask={ask} foot={<details className="mt-6 rounded-3xl border bg-card p-5 sm:p-7" onToggle={(e) => setOpen(e.currentTarget.open)}><summary className="cursor-pointer text-lg font-semibold">Website counts</summary><div className="mt-5">{open && <WebsiteCounts />}</div></details>} />;
};

export default NumbersPage;

'use client';

import { Button } from '@/components/ui/button';

export const PrintButton = () => <Button variant="outline" className="mb-10 self-start print:hidden" onClick={() => window.print()}>Print or save as PDF</Button>;

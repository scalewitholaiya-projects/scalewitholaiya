'use client';

import Link from 'next/link';
import { ArrowLeftRight, BookOpen, BookOpenCheck, Calendar, CalendarCheck, Clapperboard, Clock, Contact, FileSignature, FolderKanban, Footprints, HardDriveDownload, HeartHandshake, LayoutDashboard, Link2, Mic, Newspaper, ReceiptText, ScanSearch, ShoppingBag, Sprout, Star, TrendingUp, Wrench } from 'lucide-react';
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { BOTH } from '@/content/pathways';
import { cn } from '@/lib/utils';
import { SIDE_LOOK } from './SideBar';
import { useSide } from './useSide';

const base = '/admin-olaiya';

/** What belongs to the whole business, what belongs to one of the two sides, and the website. */
const groups = [
  { name: 'Your business', items: [
    { path: base, label: 'Numbers', icon: LayoutDashboard },
    { path: `${base}/hours`, label: 'Hours and Costs', icon: Clock },
    { path: `${base}/content`, label: 'Content', icon: CalendarCheck },
    { path: `${base}/ways`, label: 'How We Work', icon: BookOpenCheck },
    { path: `${base}/check`, label: 'Second Check', icon: ScanSearch },
    { path: `${base}/copy`, label: 'Full Copy', icon: HardDriveDownload },
  ] },
  { name: 'Your two pathways', sided: true, items: [
    { path: `${base}/prospects`, label: 'Prospects', icon: Footprints },
    { path: `${base}/leads`, label: 'Leads', icon: Contact },
    { path: `${base}/papers`, label: 'Proposals', icon: FileSignature },
    { path: `${base}/invoices`, label: 'Invoices', icon: ReceiptText },
    { path: `${base}/projects`, label: 'Projects', icon: FolderKanban },
    { path: `${base}/care`, label: 'Monthly Care', icon: HeartHandshake },
    { path: `${base}/results`, label: 'After the Work', icon: Sprout },
    { path: `${base}/income`, label: 'Income', icon: TrendingUp },
    { path: `${base}/links`, label: 'Links and Views', icon: Link2 },
    { path: `${base}/free-tools`, label: 'Free Tools', icon: Wrench },
    { path: `${base}/sort`, label: 'To Sort', icon: ArrowLeftRight },
  ] },
  { name: 'Your website', items: [
    { path: `${base}/posts`, label: 'Blog Posts', icon: BookOpen },
    { path: `${base}/products`, label: 'Products', icon: ShoppingBag },
    { path: `${base}/testimonials`, label: 'Testimonials', icon: Star },
    { path: `${base}/events`, label: 'Events', icon: Calendar },
    { path: `${base}/keynote`, label: 'Speaking Page', icon: Clapperboard },
    { path: `${base}/podcasts`, label: 'Past Sessions', icon: Mic },
    { path: `${base}/newsletter`, label: 'Newsletter', icon: Newspaper },
  ] },
];
export const menu = groups.flatMap((g) => g.items);

/** The same switch as on the pages, so he can change sides from anywhere. */
function MenuSwitch() {
  const [side, setSide] = useSide();
  return <div role="group" aria-label="Which side of your business" className="mx-2 mb-2 grid grid-cols-2 gap-1 rounded-xl border bg-background p-1">{BOTH.map((p) => <button key={p} type="button" aria-pressed={p === side} onClick={() => setSide(p)} className={cn('min-h-9 rounded-lg px-1.5 text-xs font-semibold leading-tight', p === side ? SIDE_LOOK[p].on : 'text-muted-foreground hover:bg-muted')}>{p === 'dental' ? 'Dental' : 'Every other'}</button>)}</div>;
}

/** Everything in the admin, in three groups. */
export const AdminMenu = ({ current, unread = 0 }: { current?: (typeof menu)[number]; unread?: number }) => (
  <>
    {groups.map((g) => <SidebarGroup key={g.name}>
      <SidebarGroupLabel>{g.name}</SidebarGroupLabel>
      {g.sided && <MenuSwitch />}
      <SidebarMenu>
        {g.items.map((item) => (
          <SidebarMenuItem key={item.path}>
            <SidebarMenuButton asChild isActive={item === current}>
              <Link href={item.path}><item.icon />{item.label}</Link>
            </SidebarMenuButton>
            {item.label === 'Newsletter' && unread > 0 && <SidebarMenuBadge>{unread}</SidebarMenuBadge>}
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>)}
  </>
);

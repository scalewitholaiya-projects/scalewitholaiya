'use client';

import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeftRight, BookOpenCheck, CalendarCheck, Clock, ScanSearch, HardDriveDownload, Link2, LoaderCircle, LayoutDashboard, BookOpen, ShoppingBag, Mic, LogOut, Star, Calendar, Clapperboard, Newspaper, Wrench, Contact, FileSignature, FolderKanban, Footprints, HeartHandshake, ReceiptText, Sprout, TrendingUp } from 'lucide-react';
import { SidebarProvider, Sidebar, SidebarTrigger, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenuBadge } from '@/components/ui/sidebar';
import Link from 'next/link';
import Image from 'next/image';
import { ADMIN_EMAILS } from '@/content/admin';
import { BOTH } from '@/content/pathways';
import { SIDE_LOOK } from '@/components/side/SideBar';
import { useSide } from '@/components/side/useSide';
import { cn } from '@/lib/utils';
import { BrandMark } from '@/components/brand/BrandMark';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';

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
const menu = groups.flatMap((g) => g.items);

/** The same switch as on the pages, so he can change sides from anywhere. */
function MenuSwitch() {
  const [side, setSide] = useSide();
  return <div role="group" aria-label="Which side of your business" className="mx-2 mb-2 grid grid-cols-2 gap-1 rounded-xl border bg-background p-1">{BOTH.map((p) => <button key={p} type="button" aria-pressed={p === side} onClick={() => setSide(p)} className={cn('min-h-9 rounded-lg px-1.5 text-xs font-semibold leading-tight', p === side ? SIDE_LOOK[p].on : 'text-muted-foreground hover:bg-muted')}>{p === 'dental' ? 'Dental' : 'Every other'}</button>)}</div>;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, loading] = useAuthState(auth);
  const router = useRouter();
  const pathname = usePathname();
  const [unreadNewsletter, setUnreadNewsletter] = useState(0);
  const current = [...menu].reverse().find(({ path }) => pathname.startsWith(path));

  useEffect(() => {
    if (!loading && user) {
        const fetchUnread = async () => {
            try {
                const newsletterQuery = query(collection(db, 'newsletterSubscriptions'), where('read', '==', false));
                setUnreadNewsletter((await getCountFromServer(newsletterQuery)).data().count);
            } catch (error) {
                console.error("Error fetching unread count:", error);
            }
        };

        fetchUnread();
        
        // Optionally, you can set up a real-time listener here if needed
        // For now, fetching on layout mount is sufficient
    }
  }, [user, loading]);

  useEffect(() => {
    if (!loading) {
      if (!user || !user.email || !ADMIN_EMAILS.includes(user.email)) {
        if (pathname !== '/admin-olaiya/login') {
          router.replace('/admin-olaiya/login');
        }
      } else if (user && user.email && ADMIN_EMAILS.includes(user.email) && pathname === '/admin-olaiya/login') {
        router.replace('/admin-olaiya');
      }
    }
  }, [user, loading, router, pathname]);
  
  const handleLogout = async () => {
    await auth.signOut();
    router.push('/admin-olaiya/login');
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="flex flex-col items-center gap-4">
          <LoaderCircle className="size-12 animate-spin text-primary" />
          <p className="text-muted-foreground">Authenticating...</p>
        </div>
      </div>
    );
  }
  
  if (pathname === '/admin-olaiya/login') {
      return <>{children}</>;
  }

  if (user && user.email && ADMIN_EMAILS.includes(user.email)) {
    return (
      <SidebarProvider>
        <div className="min-h-screen w-full flex">
          <Sidebar>
            <SidebarHeader>
              <Link href="/" className="flex items-center gap-2 font-semibold px-4">
                  <BrandMark className="h-8 w-auto text-foreground" title="Scale with Olaiya logo" />
                  <span className="font-semibold text-lg">Admin Panel</span>
                </Link>
            </SidebarHeader>
             <SidebarContent className="p-2 mt-4">
              {groups.map((g) => <SidebarGroup key={g.name}>
                <SidebarGroupLabel>{g.name}</SidebarGroupLabel>
                {g.sided && <MenuSwitch />}
                <SidebarMenu>
                  {g.items.map((item) => (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton asChild isActive={item === current}>
                        <Link href={item.path}><item.icon />{item.label}</Link>
                      </SidebarMenuButton>
                      {item.label === 'Newsletter' && unreadNewsletter > 0 && <SidebarMenuBadge>{unreadNewsletter}</SidebarMenuBadge>}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>)}
            </SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={handleLogout}><LogOut />Logout</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </Sidebar>
          <div className="flex flex-col flex-1 overflow-x-hidden">
             <header className="flex h-14 lg:h-16 items-center gap-4 border-b bg-muted/20 px-6">
                <SidebarTrigger />
                
                <div className="flex-1">
                    <h1 className="text-lg font-semibold">{current?.label}</h1>
                </div>

                {user.photoURL ? (
                    <Image src={user.photoURL} alt={user.displayName || 'admin'} width={36} height={36} className="rounded-full" />
                ) : (
                    <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground font-semibold border">
                        {user.email ? user.email.charAt(0).toUpperCase() : 'A'}
                    </div>
                )}
                 <button onClick={handleLogout} className="ml-4 p-2 rounded-md hover:bg-muted"><LogOut className="h-5 w-5"/></button>
            </header>
             <main className="flex-1 flex flex-col gap-4 p-4 md:gap-8 md:p-6 bg-muted/30">
                {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    );
  }

  return null;
}

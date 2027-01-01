
'use client';

import { getAllProducts } from '@/lib/products';
import { loadReviews } from '@/lib/reviews';
import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getCountFromServer, doc, getDoc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, Mic, ShoppingBag, Star, Loader2, MousePointerClick, Calendar, Newspaper, Wrench } from 'lucide-react';

type AnalyticsData = {
    [key: string]: number;
};

/** The counts from the old dashboard: how much is on the website, and how often three buttons were pressed. */
export const WebsiteCounts = () => {
  const [stats, setStats] = useState({
    posts: 0,
    products: 0,
    podcasts: 0,
    testimonials: 0,
    events: 0,
    newsletter: 0,
    freeTools: 0,
  });
  const [analytics, setAnalytics] = useState<AnalyticsData>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const postCount = (await getCountFromServer(collection(db, 'blogPosts'))).data().count;
        const productCount = (await getAllProducts()).length;
        const podcastCount = (await getCountFromServer(collection(db, 'podcasts'))).data().count;
        const testimonialCount = (await loadReviews()).filter((r) => !r.hidden).length;
        const eventCount = (await getCountFromServer(collection(db, 'events'))).data().count;
        const newsletterCount = (await getCountFromServer(collection(db, 'newsletterSubscriptions'))).data().count;
        const freeToolCount = (await getCountFromServer(collection(db, 'toolLeads'))).data().count;
        
        setStats({
          posts: postCount,
          products: productCount,
          podcasts: podcastCount,
          testimonials: testimonialCount,
          events: eventCount,
          newsletter: newsletterCount,
          freeTools: freeToolCount,
        });

        // Fetch analytics data
        const analyticsSnap = await getDoc(doc(db, 'analytics', 'button_clicks'));
        if (analyticsSnap.exists()) {
            setAnalytics(analyticsSnap.data());
        }

      } catch (error) {
        console.error("Error fetching stats: ", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    { title: 'Blog Posts', icon: BookOpen, count: stats.posts, color: 'text-sky-500' },
    { title: 'Products', icon: ShoppingBag, count: stats.products, color: 'text-orange-500' },
    { title: 'Past Sessions', icon: Mic, count: stats.podcasts, color: 'text-purple-500' },
    { title: 'Testimonials', icon: Star, count: stats.testimonials, color: 'text-yellow-500' },
    { title: 'Events', icon: Calendar, count: stats.events, color: 'text-red-500' },
    { title: 'Newsletter', icon: Newspaper, count: stats.newsletter, color: 'text-blue-500' },
    { title: 'Free Tools', icon: Wrench, count: stats.freeTools, color: 'text-teal-500' },
  ];
  
  const analyticsCards = [
    { title: 'Home Page Lost Patient Check Clicks', icon: MousePointerClick, count: analytics.hero_lost_patient_check || 0, color: 'text-emerald-600' },
    { title: 'Home Page “Not a dentist?” Clicks', icon: MousePointerClick, count: analytics.hero_lost_customer_check || 0, color: 'text-amber-600' },
    { title: 'Home Page Growth Call Clicks', icon: MousePointerClick, count: analytics.hero_growth_call || 0, color: 'text-amber-500' },
    // Only products with a price have an Add to Cart button.
    ...(stats.products > 0 ? [{ title: 'Add to Cart Clicks', icon: MousePointerClick, count: analytics.add_to_cart || 0, color: 'text-blue-500' }] : []),
    { title: 'Blog CTA Clicks', icon: MousePointerClick, count: analytics.blog_cta_book_session || 0, color: 'text-indigo-500' },
  ];


  return (
    <div>
       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-8">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <card.icon className={`h-4 w-4 text-muted-foreground ${card.color}`} />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <div className="text-2xl font-bold">{card.count}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {analyticsCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <card.icon className={`h-4 w-4 text-muted-foreground ${card.color}`} />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <div className="text-2xl font-bold">{card.count}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

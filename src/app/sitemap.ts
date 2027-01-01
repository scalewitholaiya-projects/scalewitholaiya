import { seriesList } from '@/content/series';
import { PUBLIC, TWO_VERSIONS, toolPage } from '@/content/tool-state';

import { MetadataRoute } from 'next';
import { getAllPosts } from '@/lib/blog-posts';
import { getAllProducts } from '@/lib/products';
import { getAllPodcasts } from '@/lib/podcasts';

// Pick up changes made in the admin within about five minutes, without republishing the site.
export const revalidate = 300;

const URL = 'https://www.scalewitholaiya.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const posts = await getAllPosts();
    const products = await getAllProducts();
    const podcasts = await getAllPodcasts();

    const postEntries: MetadataRoute.Sitemap = posts.map(({ slug, date }) => ({
        url: `${URL}/blog/${slug}`,
        lastModified: new Date(date),
        changeFrequency: 'weekly',
        priority: 0.8,
    }));

    const productEntries: MetadataRoute.Sitemap = products.map(({ slug }) => ({
        url: `${URL}/shop/${slug}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.7,
    }));
    
    const podcastEntries: MetadataRoute.Sitemap = podcasts.map(({ slug, releaseDate }) => ({
        url: `${URL}/diary/podcast/${slug}`,
        lastModified: new Date(releaseDate),
        changeFrequency: 'weekly',
        priority: 0.7,
    }));

    const staticPages: MetadataRoute.Sitemap = [
        { url: URL, lastModified: new Date(), changeFrequency: 'monthly', priority: 1.0 },
        ...PUBLIC.map((tool) => ({ url: `${URL}/${tool}`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.9 })),
        ...TWO_VERSIONS.filter((tool) => PUBLIC.includes(tool)).map((tool) => ({ url: `${URL}${toolPage(tool, 'dental')}`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.9 })),
        { url: `${URL}/start`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${URL}/services`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${URL}/services/websites`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${URL}/shop/dental`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${URL}/about`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.9 },
        { url: `${URL}/diary`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${URL}/pricing`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${URL}/lost-customer-audit`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${URL}/build-my-brand`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${URL}/websites`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${URL}/events`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
        { url: `${URL}/shop`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${URL}/diary/reviews`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
        ...seriesList.map(({ slug }) => ({ url: `${URL}/diary/${slug}`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.8 })),
        { url: `${URL}/privacy-policy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
        { url: `${URL}/terms`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
        { url: `${URL}/keynote`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    ];

    return [
        ...staticPages,
        ...postEntries,
        ...productEntries,
        ...podcastEntries,
    ];
}

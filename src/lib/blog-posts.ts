import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { aiInBusinessPost } from '@/content/ai-in-business';
import { dentalArticles } from '@/content/dental-articles';

export type BlogPost = {
    slug: string;
    title: string;
    description: string;
    imageId?: string; // This is now unused, but kept for schema compatibility if needed.
    imageUrl: string;
    author: string;
    date: string;
    content: string;
};

// Articles kept in the website itself. A post saved in the admin with the same slug takes over.
const builtInPosts: BlogPost[] = [...dentalArticles, aiInBusinessPost];

const withBuiltIn = (posts: BlogPost[]) => [...posts, ...builtInPosts.filter(b => !posts.some(p => p.slug === b.slug))]
    // Sort by date, most recent first
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

export async function getAllPosts(): Promise<BlogPost[]> {
    try {
        const querySnapshot = await getDocs(collection(db, 'blogPosts'));
        const posts = querySnapshot.docs.map(doc => ({ ...doc.data(), slug: doc.id } as BlogPost));
        return withBuiltIn(posts);
    } catch (error) {
        console.error('Error fetching blog posts:', error);
        return withBuiltIn([]);
    }
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
    const docRef = doc(db, 'blogPosts', slug);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return { ...docSnap.data(), slug: docSnap.id } as BlogPost;
    } else {
        return builtInPosts.find(p => p.slug === slug) ?? null;
    }
}

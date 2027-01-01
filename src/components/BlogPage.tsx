
'use client'

import { BOOKING_LINK } from '@/content/booking';
import React from 'react';
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Calendar, User, Sparkles } from "lucide-react";
import placeholderData from '@/lib/placeholder-images.json';
import { type BlogPost } from '@/lib/blog-posts';
import { fixPastedHtml } from '@/lib/fix-pasted-html';
import { trackClick } from '@/lib/analytics';


const BlogPage = ({ post }: { post: BlogPost }) => {
    const postImage = placeholderData.placeholderImages.find(p => p.id === post.imageId);

    return (
      <section className="relative py-12 md:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <article className="max-w-4xl mx-auto">
                <header className="mb-12 text-center">
                    <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground mb-4">{post.title}</h1>
                    <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <User className="size-4" />
                            <span>{post.author}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Calendar className="size-4" />
                            <span>{post.date}</span>
                        </div>
                    </div>
                </header>

                {postImage && (
                    <div className="relative aspect-video overflow-hidden mb-12 shadow-lg">
                        <Image
                            src={postImage.imageUrl}
                            alt={post.title}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            data-ai-hint={postImage.imageHint}
                            priority
                        />
                    </div>
                )}
                
                <div className="post-body mx-auto max-w-3xl" dangerouslySetInnerHTML={{ __html: fixPastedHtml(post.content) }} />

            </article>

            {/* CTA Section */}
            <aside className="max-w-4xl mx-auto my-20 p-8 glass-card bg-primary/5 border-primary/20 text-center">
                 <h2 className="text-3xl font-semibold tracking-tight mb-4">Ready to Scale Your Business?</h2>
                <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
                    Find out where AI can grow your business. Book a free 20-minute growth call and we’ll look at where enquiries slip away.
                </p>
                <Button size="lg" asChild onClick={() => trackClick('blog_cta_book_session')}>
                    <a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">
                        <Sparkles className="w-5 h-5 mr-2"/>
                        Book a Growth Call
                    </a>
                </Button>
            </aside>

            <p className="mx-auto max-w-4xl text-center text-muted-foreground">
                Have a question about this post?{' '}
                <a href="https://wa.me/2348100985574" target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4">Message me on WhatsApp</a>.
            </p>
        </div>
      </section>
    );
}

export default BlogPage;

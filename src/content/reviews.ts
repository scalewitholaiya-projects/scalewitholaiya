// The review wall. These came with the website. New ones, and any changes, are made in the admin under Testimonials.

export type Topic = 'work' | 'clarity' | 'results' | 'trust';

export type Review = {
  id: string;
  name: string;
  title: string;
  quote: string;
  /** The words to pick out in gold. They must be in the review exactly. */
  highlight: string;
  topics: Topic[];
  /** Only the stars the person really gave. Empty for team members. */
  rating: number | null;
  order: number;
  hidden?: boolean;
};

export const topics: { id: Topic; question: string; short: string }[] = [
  { id: 'results', question: 'Does it help the business?', short: 'Results' },
  { id: 'clarity', question: 'Will things get clearer?', short: 'Clarity' },
  { id: 'work', question: 'What is he like to work with?', short: 'Working together' },
  { id: 'trust', question: 'Can I trust him?', short: 'Trust' },
];

export const siteReviews: Review[] = [
  {"id": "site-plushsteaddecor", "name": "PlushSteadDécor", "title": "Founder", "quote": "Working with Olaiya has been a game-changer for my business and I'm pleased with the progress we've made so far. If you're looking for a deen-conscious business strategist who can help you navigate the complexities of scaling your business, I strongly recommend Olaiya.", "highlight": "a game-changer for my business", "topics": ["results"], "rating": 5, "order": 10},
  {"id": "site-oyebode-ismatu-llah-titilope", "name": "Oyebode Ismatu-llah Titilope", "title": "", "quote": "The Scale with Olaiya framework provided me with a clear, step-by-step process that replaced confusion with clarity and confidence. Today, I am no longer just another professional online. I am recognized as a trusted authority in my field. This transformation has been invaluable.", "highlight": "replaced confusion with clarity and confidence", "topics": ["clarity", "results"], "rating": 5, "order": 20},
  {"id": "site-peritus-engineering", "name": "Peritus Engineering", "title": "Client", "quote": "I have been really impressed by the works of Olaiya. He stands out.", "highlight": "He stands out", "topics": ["work"], "rating": 5, "order": 30},
  {"id": "site-hamdallah-rabiu", "name": "Hamdallah Rabiu", "title": "", "quote": "His strategies for business growth are unique and exceptional. They are practical and easy to follow. Thank you so much for everything so far! I would definitely recommend him to anyone looking for a brand strategist for business growth. Especially Muslims that really care about not going beyond Allāh's boundaries in their business. Baarokallohu feek.", "highlight": "practical and easy to follow", "topics": ["results", "clarity"], "rating": 5, "order": 40},
  {"id": "site-bello-phariat", "name": "Bello Phariat", "title": "", "quote": "He’s really easy to work with and very sharp when it comes to marketing. The way he analyzes trends, explains what type of content works best, and studies creator's pages to see what’s working in a niche is unmatched... He also reminds us that you don’t need to neglect your Deen to succeed, Allahuma barik. Truly sharp and humble.", "highlight": "really easy to work with", "topics": ["work"], "rating": 5, "order": 50},
  {"id": "site-zainab-abdulakeem", "name": "Zainab Abdulakeem", "title": "SEO copywriter and Marketing strategist", "quote": "He’s not just a leader but a true guide—compassionate, honest, and always sticking to Islamic values in his branding and marketing. His strategies work because they come from a place of integrity and care, not shortcuts or hype.", "highlight": "integrity and care, not shortcuts or hype", "topics": ["trust"], "rating": 5, "order": 60},
  {"id": "site-aminah-agbaje-koiki", "name": "Aminah Agbaje KoiKi", "title": "Founder, SCCENTAURA", "quote": "Learning from him has been nothing short of amazing... I'm getting to now have more clarity about my business and my eyes are now opened to better ways my business can scale in the halal way without compromising my deen. Thank you for being a person full of values Jazakumullah khayran sir🎉🎉🎉", "highlight": "more clarity about my business", "topics": ["clarity"], "rating": 5, "order": 70},
  {"id": "site-kaosarat-azeez", "name": "Kaosarat Azeez", "title": "", "quote": "Working with him has brought about many positive changes, not only for my brand but also in the way I see life from a broader perspective. I never regretted knowing him and I'm sure you will say the same.", "highlight": "many positive changes", "topics": ["results"], "rating": 5, "order": 80},
  {"id": "site-alaan-digitals", "name": "ALAAN DIGITALS", "title": "", "quote": "He is a man of vision and purpose. He says it and he does it with Allah's help. He isn't a greedy person; he wants everyone around him to grow with him—something I really respect him for. I have learnt a lot of things that even coaches have paid for haven't shared with me.", "highlight": "He says it and he does it", "topics": ["trust", "work"], "rating": 5, "order": 90},
  {"id": "site-aishat-elusogbon", "name": "Aishat Elusogbon", "title": "Client", "quote": "Of all the things I’ve gained from working with Mr. Olaiya over the years, the one that has truly stayed with me is the value of clarity. He’s helped me see that whether it’s in Islam, business, or personal growth, clarity makes all the difference in moving forward.", "highlight": "clarity makes all the difference in moving forward", "topics": ["clarity"], "rating": 5, "order": 100},
  {"id": "site-nur-by-ibtisaam-secret-hub", "name": "©Nur by Ibtisaam Secret Hub", "title": "Founder", "quote": "Sincerely, he will be the first person I have worked with on scaling my brand, and by Allah, using the required steps and following the resources he gave made it easy. If you have been doubting and you are that Muslim brand that wants to gain more halal visibility and at the same time gain reward from Almighty Allah, this is your go to.", "highlight": "following the resources he gave made it easy", "topics": ["results"], "rating": 5, "order": 110},
  {"id": "site-rahmatullahi-sanusi", "name": "Rahmatullahi Sanusi", "title": "Entrepreneur", "quote": "If you're a Muslim Entrepreneur feeling unsure how to make money through social media without compromising your Deen, Olaiya is that missing piece really...", "highlight": "Olaiya is that missing piece", "topics": ["trust"], "rating": 5, "order": 120},
  {"id": "site-ajadi-haneefah", "name": "Ajadi Haneefah", "title": "Team Member", "quote": "I'm grateful for the opportunity to work under the guidance of Olaiya. His leadership style is truly inspiring, blending professionalism with genuine care for his team... He's a leader who leads by example, and I'm honored to be part of his team.", "highlight": "He's a leader who leads by example", "topics": ["work"], "rating": null, "order": 130},
  {"id": "site-abdulhamid-munirat", "name": "©ABDULHAMID MUNIRAT", "title": "", "quote": "Scale with Olaiya has been instrumental in boosting my passion for being an outstanding Muslim entrepreneur. Through his masterclass and exceptional knowledge sharing, I've learnt how to scale my brand without compromising Islamic worth and my worth.", "highlight": "I've learnt how to scale my brand", "topics": ["clarity"], "rating": 5, "order": 140},
  {"id": "site-kelani-monsuroh", "name": "Kelani Monsuroh", "title": "", "quote": "When I first heard about his business strategy, which focused primarily on Muslims, I was quite skeptical. But he has shown us that, as Muslims, we can actually achieve far beyond that. His brand is not just a business; it is also a means of elevating the Ummah.", "highlight": "we can actually achieve far beyond that", "topics": ["trust"], "rating": 5, "order": 150},
  {"id": "site-toriqatullah-sanni", "name": "Toriqatullah Sanni", "title": "Team Member", "quote": "Scale with Olaiya is the definition of exceptional. As a team member, I used to view visibility and growing of brand as a thing of luck but with Olaiya’s marketing strategy, focus, and Allah's will, positioning your brand exceptionally will become exceptionally easier.", "highlight": "the definition of exceptional", "topics": ["work"], "rating": null, "order": 160},
];

/** The website's own reviews that also show on the homepage, chosen because any business owner can relate to them. */
const homepageReviews = ['site-peritus-engineering', 'site-plushsteaddecor', 'site-oyebode-ismatu-llah-titilope', 'site-kaosarat-azeez', 'site-zainab-abdulakeem', 'site-alaan-digitals'];

/** A review added in the admin has no "site-" at the start of its id, so new ones always show on the homepage. */
export const onHomepage = (review: Review) => !review.id.startsWith('site-') || homepageReviews.includes(review.id);

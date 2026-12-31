import { BrainArt, FriendsArt, HadithArt, OwnerArt, PathArt, WhiteArt } from './FactArt';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const facts = [
    {
        title: "My favorite color is white",
        description: "Exceptionally white. The clear, outstanding, Halal kind of White. It’s giving clarity, honesty, and a little bit of “I am open-minded.”",
        Art: WhiteArt
    },
    {
        title: "I’ve fallen in love with the Science of Hadith",
        description: "Didn’t see it coming—but here we are. There’s just something about the precision, the intensity, the elegance… and maybe the technicality too. I used to think strategy was my one true calling—but ‘Ilm Rijaal? One of my goals is to become a contemporary muhadith—someone that digs deep into how the prophet, (peace be upon Him) companions, and early Muslims ventured into business successfully without compromising the Deen.",
        Art: HadithArt
    },
    {
        title: "I don’t like keeping casual friends",
        description: "Yeah. You read that right. I’m not into “hi and hello” kinds of relationships, or the unnecessary comparison of achievements that come with these kinds of association. My idea? A very deep connection with those who matter, deep interest to please Allah, and constant effort to become better than the last minute—Abu Sufyan, Abu Ni’mah, Abu Ruqayya, and Abu Daiyan, these are those who can get my attention any day.",
        Art: FriendsArt
    },
    {
        title: "My brain never switches off",
        description: "I consume knowledge like it’s oxygen. Books, podcasts, islamic lectures, conversations, even random quotes—my brain connects dots and pulls insights people often miss. Especially with the Quran—what others read, I see. It’s wild. Sometimes I wake up thinking about something I read or watched 24 hours ago... like it’s still unfolding in my mind. The only time it ever slows down is when I’m standing in front of Allah or my wife. So, sometimes my body might be resting but my mind is on overdrive. It's very annoying sometimes but I thank God for that gift.",
        Art: BrainArt
    },
    {
        title: "I’m a Salafiy",
        description: "I try my best to stand where the best of mankind stood, I like to sit where he rested, I like to lie exactly where he left his warmth. When he runs, I follow suit. When he remains silent, I shut. When he smiles, I model it. When he frowns, I become angry. His path is the only way to find the pleasure of the creator of the worlds.",
        Art: PathArt
    },
    {
        title: "I used to hate being a business owner",
        description: "I never really liked being a boss of my own. I was always more of an excellent team player—compliance, following orders, imparting others selflessly. But one day, I decided to give owning something a try. The Millionaire Fastlane—MJ De Marco. It blew my mind. That book changed everything for me. Since then, I’ve become someone that constantly wants to solve complex problems. For Muslims though. It’s my calling.",
        Art: OwnerArt
    }
];

const FunFacts = () => {
    return (
        <section id="facts" className="py-20" style={{'--animation-delay': '0.4s'} as React.CSSProperties}>
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <header className="mx-auto max-w-3xl text-center">
                    <h2 className="text-3xl sm:text-4xl tracking-tight font-semibold anim d-0">Fun Facts About Me</h2>
                    <p className="mt-3 text-muted-foreground anim d-1">A few things you might not know.</p>
                </header>
                <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {facts.map((fact, index) => (
                        <Dialog key={fact.title}>
                            <DialogTrigger asChild>
                                <button type="button" className={`group relative h-96 w-full overflow-hidden rounded-2xl border border-border text-left dark:border-white/10 shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary anim d-${index + 1}`}>
                                    <fact.Art />
                                    <span className="absolute inset-0 bg-gradient-to-t from-white via-white/40 dark:from-[#0F1B2D] dark:via-[#0F1B2D]/30 via-35% to-transparent" />
                                    <span className="absolute inset-x-0 bottom-0 p-6">
                                        <span className="block font-display text-2xl font-semibold leading-tight text-foreground">{fact.title}</span>
                                        <span className="mt-2 block text-sm font-medium text-primary">Read more</span>
                                    </span>
                                </button>
                            </DialogTrigger>
                            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                                <div className="grid items-start gap-6 md:grid-cols-2">
                                    <div className="relative aspect-video overflow-hidden rounded-xl md:aspect-square"><fact.Art /></div>
                                    <div>
                                        <DialogHeader>
                                            <DialogTitle className="text-left font-display text-2xl leading-tight">{fact.title}</DialogTitle>
                                        </DialogHeader>
                                        <p className="mt-4 text-muted-foreground">{fact.description}</p>
                                    </div>
                                </div>
                            </DialogContent>
                        </Dialog>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default FunFacts;

// The finished brands shown above the questions on /build-my-brand.
// Only add a brand whose owner is happy to be seen here. This project is public, drafts included.
// To take a brand off, delete its entry here and its pictures. To change its look, replace the pictures and keep their names.
// Each picture is a design mockup, four parts wide and three high, in public/images/brands. Keep phone numbers, prices and people's names out of them.
export interface Built {
  id: string; name: string; line: string;
  /** The brand's own colour, behind its logo. */
  ground: string;
  /** How wide the logo sits in its panel. */
  logo: { src: string; w: number; h: number; width: string };
  shots: [{ src: string; alt: string }, { src: string; alt: string }];
  /** Only for a brand that really had an older logo. */
  before?: { src: string; w: number; h: number };
}
const at = (name: string) => `/images/brands/${name}.webp`;
/** Shown in this order, which is Ismail's choice. Keep the first two and the last where they are. */
export const BRANDS_BUILT: Built[] = [
  { id: 'rok', name: 'ROK English & Literacy', line: 'Reading lessons for young children. The letters are built from stones, the way reading is built from sounds.', ground: '#B9E0F5', logo: { src: at('rok-logo'), w: 900, h: 165, width: '80%' },
    shots: [{ src: at('rok-1'), alt: 'A ROK reading book, a home practice sheet and three letter cards' }, { src: at('rok-2'), alt: 'A ROK reading certificate in a white frame' }] },
  { id: 'olaiya', name: 'Scale with Olaiya', line: 'Our own new look. The rising arrow from our old logo now sits inside the A.', ground: '#0F1B2D', logo: { src: at('olaiya-logo'), w: 900, h: 210, width: '76%' }, before: { src: at('olaiya-before'), w: 483, h: 520 },
    shots: [{ src: at('olaiya-1'), alt: 'The Olaiya logo on a reception wall, above a navy desk' }, { src: at('olaiya-2'), alt: 'The Olaiya logo on a white tote bag and a navy mug' }] },
  { id: 'earlynest', name: 'EarlyNest', line: 'One-to-one online lessons for children. The raised hand is the child who finally answers.', ground: '#F55A1A', logo: { src: at('earlynest-logo'), w: 900, h: 284, width: '68%' },
    shots: [{ src: at('earlynest-1'), alt: 'EarlyNest posts in orange, yellow and dark green around a phone' }, { src: at('earlynest-2'), alt: 'An EarlyNest weekly sheet held on a fridge by a round magnet' }] },
  { id: 'zaos-treat', name: 'Zao’s Treat', line: 'Food cooked to order. Every line in the Z is an ingredient, and together they make one full meal.', ground: '#3E211B', logo: { src: at('zaos-treat-logo'), w: 900, h: 144, width: '78%' },
    shots: [{ src: at('zaos-treat-1'), alt: 'A Zao’s Treat paper bag, food box and bowl' }, { src: at('zaos-treat-2'), alt: 'Two Zao’s Treat bowls, one dark brown and one red' }] },
  { id: 'al-ihsaan', name: 'Al-Ihsaan', line: 'Homes and property. The square is the word Ihsaan, excellence, in Arabic.', ground: '#0F3B2E', logo: { src: at('al-ihsaan-logo'), w: 900, h: 174, width: '72%' },
    shots: [{ src: at('al-ihsaan-1'), alt: 'House keys in a dark green Al-Ihsaan box' }, { src: at('al-ihsaan-2'), alt: 'The Al-Ihsaan logo on a green wall above a front desk' }] },
  { id: 'value-legal', name: 'Value Legal Services', line: 'A law practice. The V wears the white collar and bands of the courtroom.', ground: '#0B3B2E', logo: { src: at('value-legal-logo'), w: 900, h: 248, width: '72%' },
    shots: [{ src: at('value-legal-1'), alt: 'The Value Legal Services logo across the front of a green and white office' }, { src: at('value-legal-2'), alt: 'The Value Legal Services symbol on a dark green mug' }] },
  { id: 'mystique', name: 'Mystique World', line: 'A fragrance house. The space inside the M is a keyhole, a small look into another world.', ground: '#25053D', logo: { src: at('mystique-logo'), w: 900, h: 145, width: '76%' },
    shots: [{ src: at('mystique-1'), alt: 'A Mystique World perfume bottle and box in front of a glowing keyhole' }, { src: at('mystique-2'), alt: 'Two Mystique World gift bags, one lilac and one orange' }] },
];

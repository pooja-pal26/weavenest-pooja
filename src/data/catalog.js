import occasionWeddingImg from '../assets/images/occasion-wedding-guest.webp';
import occasionFestiveImg from '../assets/images/occasion-festive-classics.webp';
import occasionEverydayImg from '../assets/images/occasion-everyday-elegance.webp';
import occasionGiftingImg from '../assets/images/occasion-gifting-edit.webp';
import heritageFabricBannerImg from '../assets/images/heritage-fabric-banner.webp';
import blackPotteryCupImg from '../assets/images/cup2.jpeg';
import aboutRitualBannerImg from '../assets/images/about-ritual-banner.jpg';
import aboutPotteryBannerImg from '../assets/images/about-pottery-banner.jpg';
import notFoundArchImg from '../assets/images/not-found-arch.webp';
import royalBlueStoryImg from '../assets/images/product-royal-blue-banarasi-saree.webp';

export const BRAND_ASSETS = {
  heritageFabricBannerImg,
  blackPotteryBannerImg: blackPotteryCupImg,
  notFoundArchImg,
  aboutBannerImg: aboutRitualBannerImg,
  aboutPotteryBannerImg,
  aboutStoryBoxImg: occasionGiftingImg,
  aboutStoryPortraitImg: royalBlueStoryImg,
};

export const COLOR_SWATCHES = [
  { name: 'Maroon', hex: '#5f1620' },
  { name: 'Purple', hex: '#48245d' },
  { name: 'Rani Pink', hex: '#9e1946' },
  { name: 'Dusty Rose', hex: '#c88d8b' },
  { name: 'Gold', hex: '#c6932e' },
  { name: 'Sage', hex: '#6c7c71' },
  { name: 'Teal', hex: '#0f6b6e' },
  { name: 'Emerald', hex: '#145a3e' },
  { name: 'Royal Blue', hex: '#145374' },
  { name: 'Ivory', hex: '#efe7d9' },
];

export const BLOG_POSTS = [
  {
    id: 'timeless-beauty-banarasi',
    title: 'The Timeless Beauty of Banarasi Weaves',
    readTime: '4 min read',
    date: 'October 2026',
    image: occasionWeddingImg,
    excerpt:
      'Why centuries-old Varanasi zari motifs continue to define heirloom Indian celebrations across generations.',
    paragraphs: [
      'Few textiles carry the quiet authority of a Banarasi weave. Born on pit looms in Varanasi, each motif—whether an intricate floral jaal or a delicate mango buti—requires patience measured in days rather than hours.',
      'At The Weavenest, we look for balanced zari lustre: antique gold threads that catch warm evening candlelight without ever feeling stiff or heavy against the skin.',
      'Pair deep maroon or royal jamuni Banarasi drapes with minimal gold jhumkas and fresh jasmine in the hair to let the weave remain the undisputed centrepiece.',
    ],
  },
  {
    id: 'festive-styling-tips',
    title: 'Festive Styling Tips for Every Occasion',
    readTime: '3 min read',
    date: 'October 2026',
    image: occasionFestiveImg,
    excerpt:
      'From sunlit haldi mornings to candlelit receptions—balancing drape weight, colour palettes, and heirloom jewellery.',
    paragraphs: [
      'Daytime celebrations invite breathable luminosity: haldi-gold silk blends, soft sage Chanderi suit sets, and ivory mulmul cotton sarees move gracefully through warm afternoon gatherings.',
      'As evening arrives, transition effortlessly into deeper jewel tones—wine maroon, rani pink, and royal purple—anchored by structured pleats and a classic pinned pallu.',
      'For effortless gifting, a hand-folded zari saree tucked into a carved wooden keepsake box turns every milestone into a lasting memory.',
    ],
  },
  {
    id: 'evolution-indian-sarees',
    title: 'The Evolution of Indian Sarees',
    readTime: '5 min read',
    date: 'September 2026',
    image: occasionEverydayImg,
    excerpt:
      'How regional handlooms adapted from royal courts to effortless modern wardrobes without losing their soul.',
    paragraphs: [
      'Across India, the nine-yard and six-yard drape has always been a living canvas of climate, craft, and culture—from airy Bengal mulmuls to regal Katan silks.',
      'Today’s wearer seeks textiles that honour heritage without sacrificing comfort: lighter weaves, softer cotton-silk blends, and thoughtful finishing details that drape cleanly all day.',
      'Every piece in our collection bridges that quiet space between nostalgia and contemporary ease.',
    ],
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Do all Weavenest sarees include a blouse piece?',
    a: 'Yes. Every saree comes with an attached 0.8m to 0.85m unstitched matching blouse fabric woven or dyed to complement the drape.',
  },
  {
    q: 'What is the Fall & Pico finish option?',
    a: 'You can choose our optional pre-finished Fall & Pico service on saree detail pages so your saree arrives ready to drape right out of the box.',
  },
  {
    q: 'How long does shipping take across India?',
    a: 'Ready-to-ship festive weaves dispatch within 24–48 business hours and arrive in 3–6 working days. Orders over ₹1,999 qualify for complimentary shipping.',
  },
  {
    q: 'What is your return and exchange policy?',
    a: 'We offer a smooth 7-day return or exchange on unworn pieces with original tags, muslin wrap, and keepsake packaging intact.',
  },
  {
    q: 'How should I care for Banarasi and Silk weaves?',
    a: 'We recommend dry cleaning only for pure-feel silk and zari brocade sarees, and storing them wrapped in unbleached muslin away from direct sunlight.',
  },
];

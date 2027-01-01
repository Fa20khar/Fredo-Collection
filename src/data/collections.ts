export interface CollectionItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  categoryFilter?: string;
  genderFilter?: 'ladies' | 'gents' | 'all';
}

export const collections: CollectionItem[] = [
  {
    id: 'winter-warmth',
    title: 'Men’s Wool Shadar & Winter Wear',
    subtitle: 'Winter Essentials',
    description: 'Warm men’s wool shawls with woven borders, Kamalia khaddar, and winter wraps.',
    image: '/images/gents_wool_shadar.jpg',
    genderFilter: 'all',
  },
  {
    id: 'elegant-embroidery',
    title: 'Bin Saeed Dhanak Collection',
    subtitle: 'Embroidered Suits',
    description: 'Vol-213 dyed Dhanak embroidered suits paired with velvet Palachi shawls.',
    image: '/images/ladies_bin_saeed.jpg',
    categoryFilter: 'embroidered-suits',
    genderFilter: 'ladies',
  },
  {
    id: 'classic-mens-wear',
    title: 'J. Asli Sona Menswear',
    subtitle: 'Kurta Shalwar',
    description: 'Textured self-weave kurta shalwar suits in standard Pakistani sizes.',
    image: '/images/gents_asli_sona.jpg',
    categoryFilter: 'kurta-shalwar',
    genderFilter: 'gents',
  },
  {
    id: 'everyday-essentials',
    title: 'Mother Care 3-Piece Dhanak',
    subtitle: 'Unstitched Prints',
    description: 'Printed Dhanak shirts with matching trousers and printed dupattas.',
    image: '/images/ladies_mother_care.jpg',
    genderFilter: 'ladies',
  },
  {
    id: 'festive-collection',
    title: 'Festive & Embroidered Wear',
    subtitle: 'Occasion Styles',
    description: 'Embroidered shirts and velvet Palachi shawls suited for family gatherings.',
    image: '/images/ladies_embroidered.jpg',
    genderFilter: 'ladies',
  },
  {
    id: 'new-season-arrivals',
    title: 'Chunri & Botanical Prints',
    subtitle: 'Unstitched Fabrics',
    description: 'Printed unstitched fabrics featuring floral and traditional chunri motifs.',
    image: '/images/ladies_unstitched_textiles.jpg',
    genderFilter: 'all',
  },
];

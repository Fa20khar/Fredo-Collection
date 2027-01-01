export interface CategoryItem {
  id: string;
  name: string;
  gender: 'ladies' | 'gents';
  description: string;
  image: string;
  itemCount?: number;
}

export const categories: CategoryItem[] = [
  // Ladies
  {
    id: 'unstitched-suits',
    name: 'Unstitched Suits',
    gender: 'ladies',
    description: '3-piece printed Dhanak and lawn unstitched fabrics.',
    image: '/images/ladies_mother_care.jpg',
  },
  {
    id: 'embroidered-suits',
    name: 'Embroidered Suits',
    gender: 'ladies',
    description: 'Dyed Dhanak suits with resham embroidery and velvet Palachi shawls.',
    image: '/images/ladies_bin_saeed.jpg',
  },
  {
    id: 'ready-to-wear-ladies',
    name: 'Ready-to-Wear',
    gender: 'ladies',
    description: 'Stitched winter kurtis in standard Pakistani sizes.',
    image: '/images/ladies_bin_saeed.jpg',
  },
  {
    id: 'casual-wear-ladies',
    name: 'Casual Wear',
    gender: 'ladies',
    description: 'Printed unstitched textiles in botanical and chunri patterns.',
    image: '/images/ladies_unstitched_textiles.jpg',
  },
  {
    id: 'formal-wear-ladies',
    name: 'Formal Wear',
    gender: 'ladies',
    description: 'Occasion wear with embroidered necklines and velvet Palachi shawls.',
    image: '/images/ladies_bin_saeed.jpg',
  },
  {
    id: 'shawls-and-dupattas',
    name: 'Shawls and Dupattas',
    gender: 'ladies',
    description: 'Embroidered Palachi velvet shawls and printed Dhanak dupattas.',
    image: '/images/ladies_bin_saeed.jpg',
  },

  // Gents
  {
    id: 'kurta-shalwar',
    name: 'Kurta Shalwar',
    gender: 'gents',
    description: 'Textured cotton kurta shalwar suits with mandarin band collar.',
    image: '/images/gents_asli_sona.jpg',
  },
  {
    id: 'mens-unstitched-fabric',
    name: "Men's Unstitched Fabric",
    gender: 'gents',
    description: 'Wash & Wear and Kamalia Khaddar 4.5-meter unstitched suit lengths.',
    image: '/images/gents_kurta.jpg',
  },
  {
    id: 'casual-wear-gents',
    name: 'Casual Wear',
    gender: 'gents',
    description: 'Everyday combed cotton kurtas in classic solid shades.',
    image: '/images/gents_asli_sona.jpg',
  },
  {
    id: 'formal-wear-gents',
    name: 'Formal Wear',
    gender: 'gents',
    description: 'Tailored waistcoats and suits suited for gatherings and events.',
    image: '/images/gents_waistcoat.jpg',
  },
  {
    id: 'waistcoats',
    name: 'Waistcoats',
    gender: 'gents',
    description: 'Blended raw silk waistcoats designed to pair over kurta shalwar.',
    image: '/images/gents_waistcoat.jpg',
  },
  {
    id: 'winter-collection-gents',
    name: 'Winter Collection & Shadar',
    gender: 'gents',
    description: 'Warm men’s wool shadar shawls with woven borders and fringed hems.',
    image: '/images/gents_wool_shadar.jpg',
  },
];

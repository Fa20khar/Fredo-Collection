/**
 * Central Fashion Image Assets for FAVRIXA
 * References local bundled product photography and campaign visuals.
 */

export interface FashionImageAsset {
  src: string;
  fallback: string;
  alt: string;
}

export const imageAssets = {
  logo: {
    src: '/assets/aistudio/FAVRIXA_Gold_Hanger_Emblem_22062e0b.png',
    fallback: '/assets/aistudio/Velmora_Emerald_Gold_Emblem_decec63c.png',
    alt: 'FAVRIXA — Wear Your Elegance',
  },
  hero: {
    src: '/images/velmora_hero.jpg',
    fallback: '/images/hero.jpg',
    alt: 'FAVRIXA Men and Women Clothing Collection',
  },
  atelier: {
    src: '/images/velmora_atelier.jpg',
    fallback: '/images/velmora_hero.jpg',
    alt: 'Emerald Velvet and Gold Silk Fabrics from FAVRIXA',
  },
  gentsWoolShadar: {
    src: '/images/gents_wool_shadar.jpg',
    fallback: '/images/gents_asli_sona.jpg',
    alt: "Men's Wool Chadar Shadar with Woven Border and Fringe",
  },
  gentsWoolShadarFolded: {
    src: '/images/gents_wool_shadar_folded.jpg',
    fallback: '/images/gents_wool_shadar.jpg',
    alt: 'Folded Off-White and Black Men’s Wool Shadar with Tassels',
  },
  gentsAsliSona: {
    src: '/images/gents_asli_sona.jpg',
    fallback: '/images/gents_kurta.jpg',
    alt: "J. Asli Sona Men's Forest Green Textured Kurta Shalwar Suit",
  },
  ladiesBinSaeed: {
    src: '/images/ladies_bin_saeed.jpg',
    fallback: '/images/ladies_embroidered.jpg',
    alt: 'Bin Saeed Vol-213 Dyed Dhanak Embroidered Suit with Velvet Palachi Shawl',
  },
  ladiesMotherCare: {
    src: '/images/ladies_mother_care.jpg',
    fallback: '/images/ladies_lawn.jpg',
    alt: 'Mother Care 3-Piece Printed Dhanak Unstitched Suit with Matching Dupatta',
  },
  ladiesUnstitchedTextiles: {
    src: '/images/ladies_unstitched_textiles.jpg',
    fallback: '/images/ladies_essa_unstitched.jpg',
    alt: 'FAVRIXA Unstitched 3-Piece Printed Lawn & Chunri Fabrics',
  },
  ladiesEssaUnstitched: {
    src: '/images/ladies_essa_unstitched.jpg',
    fallback: '/images/ladies_unstitched_textiles.jpg',
    alt: 'Essa Collection Umang 3-Piece Unstitched Suit (Art # 3103)',
  },
  ladiesVelvetShawl: {
    src: '/images/ladies_velvet.jpg',
    fallback: '/images/ladies_bin_saeed.jpg',
    alt: 'Micro Velvet Palachi Shawl with Embroidered Border',
  },
  gentsWaistcoat: {
    src: '/images/gents_waistcoat.jpg',
    fallback: '/images/gents_asli_sona.jpg',
    alt: "Men's Raw Silk Waistcoat",
  },
};

/**
 * Central Fashion Image Assets for VELMORA
 * Preserves all existing authentic product photography alongside VELMORA campaign visuals.
 */

export interface FashionImageAsset {
  src: string;
  fallback: string;
  alt: string;
}

export const imageAssets = {
  logo: {
    src: '/assets/aistudio/Velmora_Emerald_Gold_Emblem_decec63c.png',
    fallback: '/images/velmora_logo.jpg',
    alt: 'VELMORA — Wear Your Elegance',
  },
  hero: {
    src: '/images/velmora_hero.jpg',
    fallback: '/images/hero.jpg',
    alt: 'VELMORA Men and Women Editorial Fashion Campaign',
  },
  atelier: {
    src: '/images/velmora_atelier.jpg',
    fallback: '/images/velmora_hero.jpg',
    alt: 'VELMORA Craftsmanship Atelier with Emerald Velvet and Gold Silk',
  },
  gentsWoolShadar: {
    src: '/images/gents_wool_shadar.jpg',
    fallback: '/images/gents_asli_sona.jpg',
    alt: "Men's Handcrafted Pure Wool Chadar Shadar with Traditional Fringe & Woven Border",
  },
  gentsWoolShadarFolded: {
    src: '/images/gents_wool_shadar_folded.jpg',
    fallback: '/images/gents_wool_shadar.jpg',
    alt: 'Pure Wool Gents Chadar Shadar Folded Off-White and Jet Black with Tassels',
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
    alt: 'VELMORA Unstitched 3-Piece Printed Lawn & Chunri Fabric Rolls',
  },
  ladiesEssaUnstitched: {
    src: '/images/ladies_essa_unstitched.jpg',
    fallback: '/images/ladies_unstitched_textiles.jpg',
    alt: 'Essa Collection Umang 3-Piece Unstitched Suit (Art # 3103)',
  },
  ladiesVelvetShawl: {
    src: '/images/ladies_velvet.jpg',
    fallback: '/images/ladies_bin_saeed.jpg',
    alt: 'Royal Micro Velvet Palachi Shawl with Embroidered Border',
  },
  gentsWaistcoat: {
    src: '/images/gents_waistcoat.jpg',
    fallback: '/images/gents_asli_sona.jpg',
    alt: "Men's Premium Raw Silk Waistcoat",
  },
};

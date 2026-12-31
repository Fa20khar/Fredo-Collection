import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useStore } from '../context/StoreContext';
import { Product } from '../data/products';
import { formatPKR } from '../utils/currency';
import { QuickViewModal } from '../components/QuickViewModal';

export const WishlistPage: React.FC = () => {
  const { products } = useStore();
  const { wishlist, removeFromWishlist, clearWishlist } = useWishlist();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  if (wishlistProducts.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center bg-[#F8F7F2]">
        <div className="w-16 h-16 bg-white border border-[#E6E3DA] flex items-center justify-center text-[#777777] mb-5">
          <Heart className="w-8 h-8 stroke-[1.4]" />
        </div>
        <h1 className="font-serif text-3xl text-[#0B0B0B]">Your Wishlist is Empty</h1>
        <p className="text-sm text-[#777777] mt-2 max-w-sm">
          Save your favorite VELMORA pieces here to revisit anytime.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 px-7 py-3 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.16em] uppercase transition-colors"
        >
          <span>Explore Collection</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-5 border-b border-[#E6E3DA]">
          <div>
            <p className="text-[11px] uppercase font-semibold tracking-[0.22em] text-[#C5A45A]">
              Saved Pieces
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-1">
              Wishlist ({wishlistProducts.length})
            </h1>
          </div>
          <button
            type="button"
            onClick={clearWishlist}
            className="text-xs text-[#9B1C1C] hover:underline font-medium self-start sm:self-auto cursor-pointer"
          >
            Clear Wishlist
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {wishlistProducts.map((product) => (
            <div
              key={product.id}
              className="group flex flex-col bg-white border border-[#E6E3DA] hover:border-[#064E3B]/45 transition-colors overflow-hidden"
            >
              <div className="relative aspect-3/4 w-full overflow-hidden bg-[#F8F7F2]">
                <Link to={`/product/${product.id}`} className="block w-full h-full">
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => removeFromWishlist(product.id)}
                  aria-label="Remove from wishlist"
                  className="absolute top-3 right-3 p-2 bg-white/90 hover:bg-white text-[#9B1C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[#777777]">
                    {product.gender === 'gents' ? 'Men' : 'Women'} · {product.categoryName}
                  </div>
                  <Link
                    to={`/product/${product.id}`}
                    className="font-serif text-base text-[#0B0B0B] hover:text-[#064E3B] block mt-1 line-clamp-2"
                  >
                    {product.name}
                  </Link>
                </div>

                <div className="pt-3 border-t border-[#E6E3DA] flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#064E3B] tabular-nums">
                    {formatPKR(product.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuickViewProduct(product)}
                    className="px-3 py-1.5 bg-[#064E3B] hover:bg-[#022C22] text-white text-[10px] font-semibold tracking-[0.12em] uppercase flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>Select</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};

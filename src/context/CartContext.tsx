import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product } from '../data/products';
import { useStore } from './StoreContext';
import { useToast } from './ToastContext';

export interface CartItem {
  cartItemId: string; // unique hash (productId + size + color)
  productId: string;
  sku?: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  size: string;
  color?: string;
  quantity: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, size: string, color?: string, quantity?: number) => boolean;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, newQuantity: number) => void;
  clearCart: () => void;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  totalItemsCount: number;
  subtotal: number;
  deliveryFee: number | null;
  totalPrice: number | null;
  freeShippingRemaining: number;
  getMaxStockForItem: (productId: string) => number | undefined;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'velmora_cart_v1';
const LEGACY_CART_KEY = 'fredos_collection_cart_v1';

function isValidCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<CartItem>;
  return (
    typeof item.cartItemId === 'string' &&
    typeof item.productId === 'string' &&
    typeof item.name === 'string' &&
    typeof item.price === 'number' &&
    Number.isFinite(item.price) &&
    item.price >= 0 &&
    typeof item.size === 'string' &&
    typeof item.quantity === 'number' &&
    Number.isFinite(item.quantity) &&
    item.quantity >= 1
  );
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { config, products } = useStore();
  const { showToast } = useToast();

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY) || localStorage.getItem(LEGACY_CART_KEY);
      if (!stored) return [];
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidCartItem).map((item) => ({
        ...item,
        quantity: Math.max(1, Math.floor(item.quantity)),
      }));
    } catch {
      return [];
    }
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      console.warn('Failed to save cart to localStorage', e);
    }
  }, [cart]);

  // Cross-tab cart synchronization
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== CART_STORAGE_KEY || e.newValue === null) {
        if (e.key === CART_STORAGE_KEY && e.newValue === null) setCart([]);
        return;
      }
      try {
        const parsed = JSON.parse(e.newValue);
        if (Array.isArray(parsed)) {
          setCart(
            parsed.filter(isValidCartItem).map((item) => ({
              ...item,
              quantity: Math.max(1, Math.floor(item.quantity)),
            }))
          );
        }
      } catch {
        // ignore malformed cross-tab payload
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const getMaxStockForItem = (productId: string): number | undefined => {
    const product = products.find((p) => p.id === productId);
    if (!product) return undefined;
    if (typeof product.stockQuantity === 'number') return Math.max(0, product.stockQuantity);
    return product.inStock ? undefined : 0;
  };

  const addToCart = (
    product: Product,
    size: string,
    color?: string,
    quantity = 1
  ): boolean => {
    const safeQty = Math.max(1, Math.floor(Number.isFinite(quantity) ? quantity : 1));
    const maxStock =
      typeof product.stockQuantity === 'number'
        ? Math.max(0, product.stockQuantity)
        : product.inStock
          ? undefined
          : 0;

    if (maxStock === 0) {
      showToast('This item is currently out of stock.', 'error');
      return false;
    }

    const selectedColor = color || (product.availableColors.length > 0 ? product.availableColors[0] : '');
    const cartItemId = `${product.id}-${size}-${selectedColor}`;
    const colorImageIndex =
      selectedColor && product.colorImages && typeof product.colorImages[selectedColor] === 'number'
        ? product.colorImages[selectedColor]
        : 0;
    const itemImage = product.images[colorImageIndex] || product.images[0] || '';

    const existingIndex = cart.findIndex((item) => item.cartItemId === cartItemId);
    const existingQty = existingIndex > -1 ? cart[existingIndex].quantity : 0;
    const desiredQty = existingQty + safeQty;
    const finalQty = typeof maxStock === 'number' ? Math.min(maxStock, desiredQty) : desiredQty;

    if (finalQty <= existingQty && typeof maxStock === 'number') {
      showToast(`Maximum available stock (${maxStock}) is already in your bag.`, 'error');
      return false;
    }

    const cappedNotice = finalQty < desiredQty;

    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex] = {
        ...updated[existingIndex],
        image: itemImage || updated[existingIndex].image,
        quantity: finalQty,
      };
      setCart(updated);
    } else {
      const newItem: CartItem = {
        cartItemId,
        productId: product.id,
        sku: product.sku,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        image: itemImage,
        size,
        color: selectedColor,
        quantity: finalQty,
      };
      setCart([...cart, newItem]);
    }

    if (cappedNotice) {
      showToast(`Added to bag (limited to ${maxStock} available in stock).`, 'info');
    } else {
      showToast(`Added ${product.name} (${size}${selectedColor ? `, ${selectedColor}` : ''}) to bag.`);
    }

    setIsDrawerOpen(true);
    return true;
  };

  const removeFromCart = (cartItemId: string) => {
    const existing = cart.find((item) => item.cartItemId === cartItemId);
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
    if (existing) {
      showToast(`Removed ${existing.name} from bag.`, 'info');
    }
  };

  const updateQuantity = (cartItemId: string, newQuantity: number) => {
    if (!Number.isFinite(newQuantity)) return;
    const rounded = Math.floor(newQuantity);
    if (rounded <= 0) {
      removeFromCart(cartItemId);
      return;
    }

    const existing = cart.find((item) => item.cartItemId === cartItemId);
    if (!existing) return;

    const maxStock = getMaxStockForItem(existing.productId);
    const clamped = typeof maxStock === 'number' ? Math.max(1, Math.min(maxStock, rounded)) : rounded;

    if (typeof maxStock === 'number' && rounded > maxStock) {
      showToast(`Only ${maxStock} available in stock for this item.`, 'info');
    }

    setCart((prev) =>
      prev.map((item) =>
        item.cartItemId === cartItemId ? { ...item, quantity: clamped } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const openDrawer = () => setIsDrawerOpen(true);
  const closeDrawer = () => setIsDrawerOpen(false);

  const totalItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Delivery fee logic powered by live StoreContext config
  const feeConfigured =
    typeof config.estimatedDeliveryFee === 'number' &&
    Number.isFinite(config.estimatedDeliveryFee) &&
    config.estimatedDeliveryFee >= 0;

  const isFreeDelivery =
    config.freeDeliveryThreshold > 0 && subtotal >= config.freeDeliveryThreshold && subtotal > 0;

  const deliveryFee: number | null =
    subtotal === 0
      ? 0
      : isFreeDelivery
        ? 0
        : feeConfigured
          ? config.estimatedDeliveryFee
          : null;

  const totalPrice: number | null = deliveryFee === null ? null : subtotal + deliveryFee;
  const freeShippingRemaining =
    config.freeDeliveryThreshold > 0
      ? Math.max(0, config.freeDeliveryThreshold - subtotal)
      : 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        totalItemsCount,
        subtotal,
        deliveryFee,
        totalPrice,
        freeShippingRemaining,
        getMaxStockForItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

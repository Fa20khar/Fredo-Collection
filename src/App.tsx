import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { StoreProvider } from './context/StoreContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './context/ToastContext';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import { ScrollToTop } from './components/ScrollToTop';
import { FlyToCartProvider } from './components/motion/FlyToCartLayer';

import { Home } from './pages/Home';
import { Shop } from './pages/Shop';
import { ProductDetails } from './pages/ProductDetails';
import { CartPage } from './pages/CartPage';
import { OrderConfirmation } from './pages/OrderConfirmation';
import { OrderHistory } from './pages/OrderHistory';
import { WishlistPage } from './pages/WishlistPage';
import { About } from './pages/About';
import { Contact } from './pages/Contact';
import { Support } from './pages/Support';
import { Admin } from './pages/Admin';
import { NotFound } from './pages/NotFound';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <StoreProvider>
          <ToastProvider>
            <CartProvider>
              <WishlistProvider>
                <FlyToCartProvider>
                <BrowserRouter>
                  <ScrollToTop />
                  <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#0B0B0B]">
                    <AnnouncementBar />
                    <Navbar />

                    <div className="flex-1">
                      <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/shop" element={<Shop />} />
                        <Route path="/product/:id" element={<ProductDetails />} />
                        <Route path="/cart" element={<CartPage />} />
                        <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmation />} />
                        <Route path="/orders" element={<OrderHistory />} />
                        <Route path="/wishlist" element={<WishlistPage />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/support" element={<Support />} />
                        <Route path="/faqs" element={<Support />} />
                        <Route path="/admin" element={<Admin />} />
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </div>

                    <CartDrawer />
                    <WhatsAppFloatingButton />
                    <Footer />
                  </div>
                </BrowserRouter>
                </FlyToCartProvider>
              </WishlistProvider>
            </CartProvider>
          </ToastProvider>
        </StoreProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}

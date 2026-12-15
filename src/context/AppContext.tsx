import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db, testFirestoreConnection, AUTHORIZED_ADMIN_EMAILS, signOut } from '../lib/firebase';
import {
  DEFAULT_BUSINESS_SETTINGS,
  INITIAL_BLOG_POSTS,
  INITIAL_DIGITAL_PRODUCTS,
  INITIAL_DOWNLOAD_CATEGORIES,
  INITIAL_DOWNLOAD_FILES,
  INITIAL_EMPLOYEES,
  INITIAL_GALLERY_CATEGORIES,
  INITIAL_GALLERY_IMAGES,
  INITIAL_INDUSTRIES,
  INITIAL_PAGES,
  INITIAL_PHYSICAL_PRODUCTS,
  INITIAL_SERVICES,
} from '../data/seedData';
import type {
  BlogPost,
  BusinessSettings,
  CartItem,
  ClientCompany,
  DigitalProduct,
  DownloadCategory,
  DownloadFile,
  EmployeeProfile,
  GalleryCategory,
  GalleryImage,
  IndustryItem,
  PageDocument,
  PhysicalProduct,
  PortfolioProject,
  ServiceItem,
  TestimonialReview,
} from '../types/domain';

export interface PublicBootstrapData {
  settings: Partial<BusinessSettings> & Pick<BusinessSettings, 'businessName' | 'businessType' | 'proprietor' | 'gstin' | 'address' | 'phone' | 'whatsappNumber' | 'email' | 'website' | 'workingHours' | 'logoUrl' | 'visitingCardUrl' | 'mapsEmbedUrl' | 'mapsDirectionsUrl' | 'serviceAreas' | 'stateCode'>;
  pages: PageDocument[];
  services: ServiceItem[];
  physicalProducts: PhysicalProduct[];
  digitalProducts: DigitalProduct[];
  downloadCategories: DownloadCategory[];
  downloadFiles: DownloadFile[];
  industries: IndustryItem[];
  clients: ClientCompany[];
  employees: EmployeeProfile[];
  galleryCategories: GalleryCategory[];
  galleryImages: GalleryImage[];
  portfolioProjects: PortfolioProject[];
  reviews: TestimonialReview[];
  blogPosts: BlogPost[];
  integrations: {
    razorpayConfigured: boolean;
    razorpayKeyId: string;
    razorpayMode: 'live' | 'test';
  };
}

interface AppContextValue {
  data: PublicBootstrapData;
  loading: boolean;
  refreshData: () => Promise<void>;
  // Customer Auth (Firebase Auth + fallback preview account state)
  user: User | null;
  authReady: boolean;
  isAuthorizedAdminEmail: boolean;
  logoutCustomer: () => Promise<void>;
  // Admin server-verified Bearer token (held strictly in React memory — never localStorage)
  adminToken: string | null;
  adminEmail: string | null;
  setAdminSession: (token: string | null, email?: string | null) => void;
  logoutAdmin: () => Promise<void>;
  // Cart & Buy Now
  cart: CartItem[];
  buyNowItem: CartItem | null;
  addToCart: (product: DigitalProduct) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  startBuyNow: (product: DigitalProduct) => void;
  clearBuyNow: () => void;
  cartCount: number;
  toast: string | null;
  showToast: (msg: string) => void;
}

const DEFAULT_BOOTSTRAP: PublicBootstrapData = {
  settings: DEFAULT_BUSINESS_SETTINGS,
  pages: INITIAL_PAGES,
  services: INITIAL_SERVICES,
  physicalProducts: INITIAL_PHYSICAL_PRODUCTS,
  digitalProducts: INITIAL_DIGITAL_PRODUCTS,
  downloadCategories: INITIAL_DOWNLOAD_CATEGORIES,
  downloadFiles: INITIAL_DOWNLOAD_FILES,
  industries: INITIAL_INDUSTRIES,
  clients: [],
  employees: INITIAL_EMPLOYEES,
  galleryCategories: INITIAL_GALLERY_CATEGORIES,
  galleryImages: INITIAL_GALLERY_IMAGES,
  portfolioProjects: [],
  reviews: [],
  blogPosts: INITIAL_BLOG_POSTS,
  integrations: {
    razorpayConfigured: false,
    razorpayKeyId: '',
    razorpayMode: 'test',
  },
};

const CART_STORAGE_KEY = 'lp_digital_cart_v1';

const AppContext = createContext<AppContextValue | null>(null);

function productToCartItem(product: DigitalProduct): CartItem {
  const effectivePrice =
    product.discountPricePaise && product.discountPricePaise > 0 && product.discountPricePaise < product.pricePaise
      ? product.discountPricePaise
      : product.pricePaise;
  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    formats: product.formats,
    unitPricePaise: effectivePrice,
    gstRatePercent: product.gstRatePercent ?? 18,
    hsnSac: product.hsnSac || '',
    quantity: 1,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PublicBootstrapData>(DEFAULT_BOOTSTRAP);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [buyNowItem, setBuyNowItem] = useState<CartItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3500);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (res.ok) {
        const json = (await res.json()) as PublicBootstrapData;
        setData(json);
      }
    } catch {
      // Keep initial seed fallback if server is restarting
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    refreshData();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, [refreshData]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
    if (user?.uid) {
      setDoc(
        doc(db, 'carts', user.uid),
        { items: cart, updatedAt: new Date().toISOString() },
        { merge: true }
      ).catch(() => {
        // Non-blocking cart sync
      });
    }
  }, [cart, user?.uid]);

  const addToCart = useCallback(
    (product: DigitalProduct) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          return prev.map((i) =>
            i.productId === product.id ? { ...i, quantity: Math.min(20, i.quantity + 1) } : i
          );
        }
        return [...prev, productToCartItem(product)];
      });
      showToast(`Added "${product.name}" to cart`);
    },
    [showToast]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const updateCartQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(20, quantity) } : i))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const startBuyNow = useCallback((product: DigitalProduct) => {
    setBuyNowItem(productToCartItem(product));
  }, []);

  const clearBuyNow = useCallback(() => {
    setBuyNowItem(null);
  }, []);

  const setAdminSession = useCallback((token: string | null, email?: string | null) => {
    setAdminToken(token);
    setAdminEmail(email ?? null);
  }, []);

  const logoutAdmin = useCallback(async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setAdminEmail(null);
  }, [adminToken]);

  const logoutCustomer = useCallback(async () => {
    await signOut(auth).catch(() => {});
    showToast('Signed out of your customer account');
  }, [showToast]);

  const isAuthorizedAdminEmail = Boolean(
    user?.email && user.emailVerified && AUTHORIZED_ADMIN_EMAILS.includes(user.email.toLowerCase())
  );

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <AppContext.Provider
      value={{
        data,
        loading,
        refreshData,
        user,
        authReady,
        isAuthorizedAdminEmail,
        logoutCustomer,
        adminToken,
        adminEmail,
        setAdminSession,
        logoutAdmin,
        cart,
        buyNowItem,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        startBuyNow,
        clearBuyNow,
        cartCount,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#1A1A5E] text-white text-sm font-medium px-4 py-3 rounded-lg shadow-lg border border-white/10"
        >
          {toast}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

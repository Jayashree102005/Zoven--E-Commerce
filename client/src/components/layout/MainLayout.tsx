
import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import Navbar from "./Navbar";

const API_URL =
  import.meta.env.VITE_API_URL || "https://zoven-ecommerce-19a84851.easyhost.fun/api";

const shopLinks = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Shop All" },
  { to: "/products?fit=Men", label: "Men" },
  { to: "/products?fit=Women", label: "Women" },
];

const accountLinks = [
  { to: "/account", label: "My Account" },
  { to: "/wishlist", label: "Wishlist" },
  { to: "/cart", label: "Shopping Bag" },
  { to: "/checkout", label: "Checkout" },
];

const socialLinks = [
  {
    name: "Instagram",
    href: "https://instagram.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    href: "https://facebook.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    ),
  },
  {
    name: "X (Twitter)",
    href: "https://x.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
        <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "https://youtube.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0" />
        <path d="m10 15 5-3-5-3v6z" />
      </svg>
    ),
  },
];

type StoreInfo = {
  storeName: string;
  storeEmail: string;
  storePhone: string;
  storeAddress: string;
};

const defaultStoreInfo: StoreInfo = {
  storeName: "Zoven",
  storeEmail: "",
  storePhone: "",
  storeAddress: "",
};

const MainLayout = () => {
  const [storeInfo, setStoreInfo] =
    useState<StoreInfo>(defaultStoreInfo);

  useEffect(() => {
    const fetchStoreInfo = async () => {
      try {
        const response = await fetch(`${API_URL}/store-info`);

        if (!response.ok) {
          throw new Error("Failed to fetch store information");
        }

        const data = await response.json();

        setStoreInfo({
          storeName: data.storeName || "Zoven",
          storeEmail: data.storeEmail || "",
          storePhone: data.storePhone || "",
          storeAddress: data.storeAddress || "",
        });
      } catch (error) {
        console.error("Store information error:", error);
      }
    };

    fetchStoreInfo();
  }, []);

  return (
    <div className="min-h-screen bg-cream text-ink">
      <Navbar />

      <main>
        <Outlet />
      </main>

      <footer className="bg-deep px-6 pb-10 pt-14 text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 text-center sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.1fr] lg:text-left">
          {/* BRAND & SOCIALS */}
          <div className="flex flex-col items-center lg:items-start">
            <h2 className="font-serif text-4xl font-bold tracking-tight">
              {storeInfo.storeName}
            </h2>

            <p className="font-script mt-1 text-3xl text-blush">
              Style for men &amp; women
            </p>

            <div
              aria-label="Social links"
              className="mt-6 flex items-center justify-center gap-3 lg:justify-start"
            >
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                  title={social.name}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-lilac transition hover:-translate-y-0.5 hover:border-rose hover:bg-rose hover:text-white"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* SHOP LINKS */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-blush">
              Shop
            </h3>
            <nav
              aria-label="Shop links"
              className="mt-4 flex flex-col gap-2.5 text-sm"
            >
              {shopLinks.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="text-lilac transition hover:text-white"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* ACCOUNT & BAG LINKS */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-blush">
              Account &amp; Bag
            </h3>
            <nav
              aria-label="Account links"
              className="mt-4 flex flex-col gap-2.5 text-sm"
            >
              {accountLinks.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="text-lilac transition hover:text-white"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* STORE CONTACT */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-blush">
              Store Info
            </h3>
            <div className="mt-4 flex flex-col items-center gap-2.5 text-sm text-lilac lg:items-start">
              {storeInfo.storeEmail && (
                <a
                  href={`mailto:${storeInfo.storeEmail}`}
                  className="break-all transition hover:text-white"
                >
                  {storeInfo.storeEmail}
                </a>
              )}

              {storeInfo.storePhone && (
                <a
                  href={`tel:${storeInfo.storePhone}`}
                  className="transition hover:text-white"
                >
                  {storeInfo.storePhone}
                </a>
              )}

              {storeInfo.storeAddress && (
                <p className="leading-6">{storeInfo.storeAddress}</p>
              )}

              {!storeInfo.storeEmail &&
                !storeInfo.storePhone &&
                !storeInfo.storeAddress && (
                  <p className="text-lilac/80">
                    Curated fashion &amp; accessories for men &amp; women.
                  </p>
                )}
            </div>
          </div>
        </div>

        <p className="mx-auto mt-12 max-w-6xl border-t border-white/10 pt-6 text-center text-xs text-lilac">
          © {new Date().getFullYear()} {storeInfo.storeName}. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

export default MainLayout;

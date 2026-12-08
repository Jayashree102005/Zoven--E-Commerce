
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const getPageTitle = (pathname: string, search: string): string => {
  if (pathname === "/") return "Zoven — Fashion & Accessories";
  if (pathname === "/products") {
    const fit = new URLSearchParams(search).get("fit");
    if (fit === "Men") return "Men's Collection — Zoven";
    if (fit === "Women") return "Women's Collection — Zoven";
    return "Shop All — Zoven";
  }
  if (pathname.startsWith("/products/")) return "Product Details — Zoven";
  if (pathname === "/cart") return "Shopping Bag — Zoven";
  if (pathname === "/wishlist") return "Wishlist — Zoven";
  if (pathname === "/checkout") return "Checkout — Zoven";
  if (pathname === "/account") return "My Account — Zoven";
  if (pathname === "/login") return "Sign In — Zoven";
  if (pathname === "/register") return "Create Account — Zoven";
  if (pathname === "/admin/login") return "Admin Login — Zoven";
  if (pathname === "/admin/dashboard") return "Admin Dashboard — Zoven";
  return "Zoven — Fashion & Accessories";
};

const ScrollToTop = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    const onBeforeUnload = () => window.scrollTo(0, 0);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  useEffect(() => {
    document.title = getPageTitle(pathname, search);
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname, search]);

  return null;
};

export default ScrollToTop;

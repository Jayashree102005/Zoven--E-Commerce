
import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  Heart,
  UserRound,
  Menu,
  X,
  ChevronDown,
  ArrowRight,
  Package,
  LogIn,
  UserPlus,
  LogOut,
  Sparkles,
} from "lucide-react";

const categories = [
  {
    name: "Men",
    subcategories: [
      {
        title: "Clothing",
        links: ["Men's T-Shirts", "Men's Shirts", "Men's Trousers", "Men's Jeans"],
      },
      {
        title: "Footwear",
        links: ["Men's Sneakers", "Men's Sandals", "Men's Casual Shoes"],
      },
      {
        title: "Explore",
        links: ["New Arrivals", "Trending for Men", "Best Sellers"],
      },
    ],
  },
  {
    name: "Women",
    subcategories: [
      {
        title: "Clothing",
        links: ["Women's Dresses", "Women's Tops", "Women's Shirts", "Women's Jeans"],
      },
      {
        title: "Footwear",
        links: ["Women's Sneakers", "Heels", "Women's Sandals"],
      },
      {
        title: "Explore",
        links: ["New Arrivals", "Trending for Women", "Best Sellers"],
      },
    ],
  },
  {
    name: "Bags",
    subcategories: [
      {
        title: "For Everyone",
        links: ["Handbags", "Shoulder Bags", "Backpacks", "Crossbody Bags"],
      },
      {
        title: "Collections",
        links: ["Everyday Bags", "Travel Bags", "Premium Bags"],
      },
    ],
  },
  {
    name: "Footwear",
    subcategories: [
      {
        title: "Shop By Style",
        links: ["Sneakers", "Casual Shoes", "Sandals", "Heels"],
      },
      {
        title: "Collections",
        links: ["Everyday Comfort", "Trending Footwear", "New Arrivals"],
      },
    ],
  },
  {
    name: "Accessories",
    subcategories: [
      {
        title: "Style Essentials",
        links: ["Watches", "Sunglasses", "Wallets"],
      },
      {
        title: "More to Explore",
        links: ["Jewellery", "Fashion Accessories"],
      },
    ],
  },
];

const searchSuggestions = [
  "Casual shirts",
  "Oversized t-shirts",
  "Women's dresses",
  "Sneakers",
  "Handbags",
  "Watches",
  "Sunglasses",
  "Fashion accessories",
];

type Customer = {
  id: string;
  name: string;
  email: string;
  role: string;
};

const getCartCount = (): number => {
  try {
    const saved = localStorage.getItem("bag");
    const bag = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(bag)) return 0;

    return bag.reduce(
      (total: number, item: { qty?: number }) =>
        total + Math.max(0, Number(item.qty) || 0),
      0
    );
  } catch {
    return 0;
  }
};

const getCustomer = (): Customer | null => {
  try {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (!token || !savedUser) return null;

    const user = JSON.parse(savedUser) as Customer;

    if (!user || user.role !== "CUSTOMER") return null;

    return user;
  } catch {
    return null;
  }
};

const Navbar = () => {
  const navigate = useNavigate();

  const [cartCount, setCartCount] = useState<number>(getCartCount);
  const [customer, setCustomer] = useState<Customer | null>(getCustomer);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCategory, setMobileCategory] = useState<string | null>(null);

  useEffect(() => {
    const handleBagUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<number>;

      setCartCount(
        typeof customEvent.detail === "number"
          ? customEvent.detail
          : getCartCount()
      );
    };

    const handleStorage = () => {
      setCartCount(getCartCount());
      setCustomer(getCustomer());
    };

    const handleAuthChange = () => {
      setCustomer(getCustomer());
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        setCartCount(getCartCount());
        setCustomer(getCustomer());
      }
    };

    window.addEventListener("bag-updated", handleBagUpdate);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("auth-changed", handleAuthChange);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("bag-updated", handleBagUpdate);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("auth-changed", handleAuthChange);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const closeMobileMenu = () => {
    setMobileOpen(false);
    setMobileCategory(null);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setCustomer(null);
    setAccountOpen(false);
    closeMobileMenu();

    window.dispatchEvent(new Event("auth-changed"));
    navigate("/");
  };

  const filteredSuggestions = searchSuggestions.filter((item) =>
    item.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSearch = (value = searchTerm) => {
    const query = value.trim();

    if (!query) return;

    setSearchFocused(false);
    setSearchTerm(query);
    setActiveCategory(null);
    closeMobileMenu();

    navigate(`/products?search=${encodeURIComponent(query)}`);
  };

  const searchForm = (mobile = false) => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSearch();
      }}
      className={`flex items-center rounded-full border bg-white transition ${
        mobile ? "px-4 py-3" : "px-5 py-3"
      } ${
        searchFocused && !mobile
          ? "border-[#E04A89] shadow-md"
          : "border-[#E6DDF6] hover:border-[#B49CE8]"
      }`}
    >
      <Search size={19} className="shrink-0 text-[#E04A89]" />

      <input
        type="search"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
        onFocus={() => !mobile && setSearchFocused(true)}
        onBlur={() => !mobile && setSearchFocused(false)}
        placeholder={
          mobile
            ? "Search fashion and accessories..."
            : "Search styles, products and more..."
        }
        className="ml-3 w-full bg-transparent text-sm text-[#1B2347] outline-none placeholder:text-[#A6A0B2]"
      />

      {mobile ? (
        searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            aria-label="Clear search"
          >
            <X size={16} className="text-[#1B2347]" />
          </button>
        )
      ) : (
        <button
          type="submit"
          className="ml-3 rounded-full bg-[#E04A89] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#C93675]"
        >
          Search
        </button>
      )}
    </form>
  );

  return (
    <header className="sticky top-0 z-50 bg-[#FFF8F4]">
      <div className="bg-[#E04A89] px-4 py-2 text-center text-[10px] font-medium tracking-[0.13em] text-white sm:text-xs">
        FREE SHIPPING ON ORDERS ABOVE ₹999
        <span className="mx-2 text-[#F6C3D6]">|</span>
        NEW SEASON. NEW YOU.
      </div>

      <div className="border-b border-[#E6DDF6]">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:gap-5 sm:px-6 lg:px-8">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="text-[#1B2347] md:hidden"
            aria-label="Toggle mobile menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <Link
            to="/"
            className="group flex shrink-0 items-center gap-2.5"
            onClick={closeMobileMenu}
            aria-label="Zoven home"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#E04A89] to-[#B49CE8] text-white shadow-md transition-transform duration-700 group-hover:rotate-[360deg] sm:h-11 sm:w-11">
              <Sparkles size={20} />
            </span>

            <span className="leading-none">
              <span className="font-script -mb-1 block text-4xl text-[#1B2347] sm:text-[44px]">
                Zoven<span className="text-[#E04A89]">.</span>
              </span>
              <span className="hidden text-[8px] font-semibold tracking-[0.28em] text-[#9B88C5] sm:block">
                FASHION & ACCESSORIES
              </span>
            </span>
          </Link>

          <div className="relative mx-auto hidden max-w-2xl flex-1 md:block">
            {searchForm()}

            {searchFocused && searchTerm.trim() && (
              <div className="absolute left-0 right-0 top-full z-[70] mt-2 overflow-hidden rounded-2xl border border-[#E6DDF6] bg-white p-3 shadow-xl">
                <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-[#A69BB9]">
                  Search suggestions
                </p>

                {filteredSuggestions.length > 0 ? (
                  filteredSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => handleSearch(suggestion)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-[#1B2347] transition hover:bg-[#F6C3D6]/30"
                    >
                      <Search size={15} className="text-[#B49CE8]" />
                      {suggestion}
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-3 text-sm text-[#817B91]">
                    Search for "{searchTerm}"
                  </p>
                )}

                <button
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleSearch()}
                  className="mt-2 flex w-full items-center justify-between border-t border-[#F0EAF7] px-3 pt-3 text-sm font-semibold text-[#E04A89]"
                >
                  View all search results
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-3 text-[#1B2347] sm:gap-5">
            <div className="relative hidden sm:block">
              <button
                onClick={() => setAccountOpen(!accountOpen)}
                className="flex items-center gap-2 transition hover:text-[#E04A89]"
                aria-label="Account menu"
                aria-expanded={accountOpen}
              >
                <UserRound size={21} />

                <span className="hidden max-w-24 truncate text-xs font-semibold lg:block">
                  {customer ? customer.name.split(" ")[0] : "Account"}
                </span>

                <ChevronDown size={14} />
              </button>

              {accountOpen && (
                <div className="absolute right-0 top-full z-[70] mt-4 w-64 rounded-2xl border border-[#E6DDF6] bg-white p-4 shadow-xl">
                  {customer ? (
                    <>
                      <p className="font-heading text-lg font-semibold text-[#1B2347]">
                        Hello, {customer.name.split(" ")[0]}!
                      </p>

                      <p className="mb-4 mt-1 break-all text-xs text-[#817B91]">
                        {customer.email}
                      </p>

                      <Link
                        to="/account"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-3 text-sm text-[#625D73] hover:bg-[#F6C3D6]/30"
                      >
                        <Package size={17} />
                        My Orders & Account
                      </Link>

                      <Link
                        to="/wishlist"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-3 text-sm text-[#625D73] hover:bg-[#F6C3D6]/30"
                      >
                        <Heart size={17} />
                        My Wishlist
                      </Link>

                      <button
                        onClick={handleLogout}
                        className="mt-2 flex w-full items-center gap-2 border-t border-[#F0EAF7] pt-4 text-left text-sm font-semibold text-red-600 hover:text-red-700"
                      >
                        <LogOut size={17} />
                        Logout
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="font-heading text-lg font-semibold text-[#1B2347]">
                        Welcome to Zoven
                      </p>

                      <p className="mb-4 mt-1 text-xs text-[#817B91]">
                        Discover styles that express you.
                      </p>

                      <Link
                        to="/login"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center justify-center gap-2 rounded-full bg-[#E04A89] px-4 py-3 text-sm font-semibold text-white hover:bg-[#C93675]"
                      >
                        <LogIn size={16} />
                        Login
                      </Link>

                      <Link
                        to="/register"
                        onClick={() => setAccountOpen(false)}
                        className="mt-2 flex items-center justify-center gap-2 rounded-full border border-[#B49CE8] px-4 py-3 text-sm font-semibold text-[#62518D] hover:bg-[#E6DDF6]"
                      >
                        <UserPlus size={16} />
                        Create Account
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            {customer && (
              <Link
                to="/wishlist"
                className="hidden transition hover:text-[#E04A89] sm:block"
                aria-label="Wishlist"
              >
                <Heart size={21} />
              </Link>
            )}

            <Link
              to="/cart"
              className="relative transition hover:text-[#E04A89]"
              aria-label={`Shopping cart with ${cartCount} items`}
            >
              <ShoppingBag size={22} />

              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B49CE8] px-1 text-[10px] font-bold text-white">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        <div className="px-4 pb-4 md:hidden">
          {searchForm(true)}
        </div>
      </div>

      <nav
        className="relative hidden border-b border-[#E6DDF6] bg-[#FFF8F4] md:block"
        onMouseLeave={() => setActiveCategory(null)}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-5 px-4 lg:gap-9">
          <NavLink
            to="/products"
            className="group relative py-4 text-xs font-bold uppercase tracking-wider text-[#E04A89] transition-colors duration-300 hover:text-[#B49CE8]"
          >
            Shop All
            <span className="pointer-events-none absolute bottom-2.5 left-0 h-[2px] w-full origin-left scale-x-0 rounded-full bg-[#E04A89] transition-transform duration-300 ease-out group-hover:scale-x-100" />
          </NavLink>

          {categories.map((category) => (
            <button
              key={category.name}
              onMouseEnter={() => setActiveCategory(category.name)}
              onClick={() =>
                setActiveCategory(
                  activeCategory === category.name ? null : category.name
                )
              }
              aria-expanded={activeCategory === category.name}
              className={`group relative flex items-center gap-1 py-4 text-xs font-semibold uppercase tracking-wider transition-colors duration-300 ${
                activeCategory === category.name
                  ? "text-[#E04A89]"
                  : "text-[#625D73] hover:text-[#E04A89]"
              }`}
            >
              {category.name}

              <ChevronDown
                size={13}
                className={`transition-transform duration-300 ${
                  activeCategory === category.name ? "rotate-180" : ""
                }`}
              />
              <span
                className={`pointer-events-none absolute bottom-2.5 left-0 h-[2px] w-full origin-left rounded-full bg-[#E04A89] transition-transform duration-300 ease-out ${
                  activeCategory === category.name
                    ? "scale-x-100"
                    : "scale-x-0 group-hover:scale-x-100"
                }`}
              />
            </button>
          ))}

          <NavLink
            to="/products?sort=newest"
            className="group relative py-4 text-xs font-bold uppercase tracking-wider text-[#B49CE8] transition-colors duration-300 hover:text-[#E04A89]"
          >
            New Arrivals
            <span className="pointer-events-none absolute bottom-2.5 left-0 h-[2px] w-full origin-left scale-x-0 rounded-full bg-[#E04A89] transition-transform duration-300 ease-out group-hover:scale-x-100" />
          </NavLink>
        </div>

        {activeCategory && (
          <div className="absolute left-0 top-full z-[60] w-full border-t border-[#E6DDF6] bg-white shadow-xl">
            {categories
              .filter((category) => category.name === activeCategory)
              .map((category) => (
                <div
                  key={category.name}
                  className="mx-auto grid max-w-4xl grid-cols-2 gap-x-16 gap-y-8 px-10 py-9 sm:grid-cols-3 sm:gap-20"
                >
                  {category.subcategories.map((group) => (
                    <div key={group.title}>
                      <h4 className="mb-4 text-xs font-bold uppercase tracking-widest text-[#E04A89]">
                        {group.title}
                      </h4>

                      <div className="space-y-3">
                        {group.links.map((link) => (
                          <Link
                            key={link}
                            to={`/products?search=${encodeURIComponent(link)}`}
                            onClick={() => setActiveCategory(null)}
                            className="block text-sm text-[#625D73] transition hover:translate-x-1 hover:text-[#E04A89]"
                          >
                            {link}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
          </div>
        )}
      </nav>

      {mobileOpen && (
        <div className="absolute left-0 top-full z-[80] max-h-[75vh] w-full overflow-y-auto border-t border-[#E6DDF6] bg-[#FFF8F4] shadow-xl md:hidden">
          <div className="space-y-1 p-5">
            <Link
              to="/"
              onClick={closeMobileMenu}
              className="block border-b border-[#E6DDF6] py-3 text-sm font-semibold text-[#1B2347]"
            >
              Home
            </Link>

            <Link
              to="/products"
              onClick={closeMobileMenu}
              className="block border-b border-[#E6DDF6] py-3 text-sm font-semibold text-[#E04A89]"
            >
              Shop All
            </Link>

            {categories.map((category) => (
              <div key={category.name} className="border-b border-[#E6DDF6]">
                <button
                  onClick={() =>
                    setMobileCategory(
                      mobileCategory === category.name ? null : category.name
                    )
                  }
                  aria-expanded={mobileCategory === category.name}
                  className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-[#1B2347]"
                >
                  {category.name}

                  <ChevronDown
                    size={17}
                    className={`transition ${
                      mobileCategory === category.name ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {mobileCategory === category.name && (
                  <div className="space-y-4 pb-4 pl-4">
                    {category.subcategories.map((group) => (
                      <div key={group.title}>
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#B49CE8]">
                          {group.title}
                        </p>

                        <div className="grid grid-cols-2 gap-3">
                          {group.links.map((link) => (
                            <Link
                              key={link}
                              to={`/products?search=${encodeURIComponent(link)}`}
                              onClick={closeMobileMenu}
                              className="text-sm text-[#625D73] transition hover:text-[#E04A89]"
                            >
                              {link}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {customer && (
              <Link
                to="/wishlist"
                onClick={closeMobileMenu}
                className="flex items-center gap-3 border-b border-[#E6DDF6] py-4 text-sm font-semibold text-[#1B2347]"
              >
                <Heart size={18} className="text-[#E04A89]" />
                Wishlist
              </Link>
            )}

            <Link
              to={customer ? "/account" : "/login"}
              onClick={closeMobileMenu}
              className="flex items-center gap-3 border-b border-[#E6DDF6] py-4 text-sm font-semibold text-[#1B2347]"
            >
              <UserRound size={18} className="text-[#E04A89]" />
              {customer ? "My Account" : "Login"}
            </Link>

            {customer ? (
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 py-4 text-left text-sm font-semibold text-red-600"
              >
                <LogOut size={18} />
                Logout
              </button>
            ) : (
              <Link
                to="/register"
                onClick={closeMobileMenu}
                className="flex items-center gap-3 py-4 text-sm font-semibold text-[#62518D]"
              >
                <UserPlus size={18} />
                Create Account
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;

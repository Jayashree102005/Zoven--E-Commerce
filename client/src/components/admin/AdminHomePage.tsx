
import { useEffect, useState, type ReactNode } from "react";
import {
    Save,
    RefreshCw,
    Image as ImageIcon,
    Sparkles,
    Tag,
    ShoppingBag,
    Clock,
    CheckCircle2,
    AlertCircle,
    Upload,
} from "lucide-react";

type Product = {
    id: number;
    name: string;
    category?: string;
    price: number;
    originalPrice?: number;
    image?: string;
    fit?: string | null;
    gender?: "Men" | "Women" | string | null;
};

const getProductGender = (product: Product) =>
    (product.gender || product.fit || "").trim();

type Vibe = {
    id: string;
    title: string;
    subtitle: string;
    image: string;
    isActive: boolean;
};

type BudgetCard = {
    id: string;
    title: string;
    tag: string;
    description: string;
    minPrice?: number;
    maxPrice?: number;
    isActive: boolean;
};

type HomepageContent = {
    hero: {
        eyebrow: string;
        title: string;
        subtitle: string;
        description: string;
        image: string;
        primaryButton: string;
        secondaryButton: string;
    };
    vibes: Vibe[];
    freshPicks: {
        productIds: number[] | null;
        isActive: boolean;
    };
    deals: {
        isActive: boolean;
        productId?: number;
        productIds: number[] | null;
        dealPrice: number;
        dealPrices?: Record<string, number>;
        startDate: string;
        endDate: string;
    };
    shopLook: {
        image: string;
        isActive: boolean;
    };
    budgetCards: BudgetCard[];
    coupon: {
        eyebrow: string;
        title: string;
        heading: string;
        description: string;
        code: string;
        minimumOrder: number;
        discountType: "percentage" | "fixed";
        discountValue: number;
        startDate: string;
        endDate: string;
        usageLimit: number;
        isActive: boolean;
        eligibleProductIds: number[] | null;
        eligibleCategories: string[];
        eligibleGenders: string[];
    };
    styledByYou: {
        productIds: number[] | null;
        isActive: boolean;
    };
};

type Props = {
    products: Product[];
    productsLoading: boolean;
    productsError: string;
    fetchProducts: () => void;
};

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const DEFAULT_CONTENT: HomepageContent = {
    hero: {
        eyebrow: "New season",
        title: "Styled for men & women.",
        subtitle: "Discover your style",
        description:
            "Explore thoughtfully chosen pieces made for every moment.",
        image: "/banners/hero.png",
        primaryButton: "Shop collection",
        secondaryButton: "Explore styles",
    },

    vibes: [
        {
            id: "minimal",
            title: "Minimal",
            subtitle: "Clean lines, quiet colours.",
            image: "/vibes/minimal.jpg",
            isActive: true,
        },
        {
            id: "street",
            title: "Street",
            subtitle: "Layers, sneakers, attitude.",
            image: "/vibes/street.jpg",
            isActive: true,
        },
        {
            id: "classic",
            title: "Classic",
            subtitle: "Tailored pieces that last.",
            image: "/vibes/classic.jpg",
            isActive: true,
        },
        {
            id: "evening",
            title: "Evening",
            subtitle: "Shine for after-dark plans.",
            image: "/vibes/evening.jpg",
            isActive: true,
        },
    ],

    freshPicks: {
        productIds: null,
        isActive: true,
    },

    deals: {
        isActive: true,
        productIds: null,
        dealPrice: 0,
        dealPrices: {},
        startDate: "",
        endDate: "",
    },

    shopLook: {
        image: "/banners/look.jpg",
        isActive: true,
    },

    budgetCards: [
        {
            id: "budget-499",
            title: "Under ₹499",
            tag: "Pocket friendly",
            description: "Small steals & daily extras",
            maxPrice: 499,
            isActive: true,
        },
        {
            id: "budget-999",
            title: "Under ₹999",
            tag: "Everyday picks",
            description: "Tees, shades & everyday rings",
            maxPrice: 999,
            isActive: true,
        },
        {
            id: "budget-1999",
            title: "Under ₹1,999",
            tag: "Best value",
            description: "Hoodies, totes & watches",
            maxPrice: 1999,
            isActive: true,
        },
        {
            id: "budget-2000",
            title: "Above ₹2,000+",
            tag: "Premium edit",
            description: "Jackets, sneakers & statements",
            minPrice: 2000,
            isActive: true,
        },
    ],

    coupon: {
        eyebrow: "Fresh Season",
        title: "Fresh season edit",
        heading: "Style up. Take ₹300 off.",
        description:
            "On orders above ₹1,999. Free exchanges on every order.",
        code: "ZOVEN300",
        minimumOrder: 1999,
        discountType: "fixed",
        discountValue: 300,
        startDate: "",
        endDate: "",
        usageLimit: 0,
        isActive: true,
        eligibleProductIds: null,
        eligibleCategories: [],
        eligibleGenders: [],
    },

    styledByYou: {
        productIds: null,
        isActive: true,
    },
};

const inputClass =
    "w-full rounded-xl border border-beige bg-cream px-3 py-2.5 text-sm text-ink outline-none transition focus:border-rose focus:ring-2 focus:ring-blush";

const labelClass = "mb-1.5 block text-sm font-medium text-deep";

function Field({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            {children}
        </div>
    );
}


function Section({
    title,
    description,
    icon,
    children,
}: {
    title: string;
    description: string;
    icon: ReactNode;
    children: ReactNode;
}) {
    const [isEditing, setIsEditing] = useState(false);

    return (
        <section className="overflow-hidden rounded-2xl border border-beige bg-white shadow-sm">
            <div className="flex flex-col gap-3 bg-cream/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-beige p-2 text-rose">
                        {icon}
                    </div>

                    <div>
                        <h3 className="font-serif text-lg font-bold text-deep">
                            {title}
                        </h3>
                        <p className="mt-1 text-xs text-ink/55">
                            {description}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setIsEditing((prev) => !prev)}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                        isEditing
                            ? "border border-beige bg-white text-deep hover:bg-beige"
                            : "bg-rose text-white hover:bg-deep"
                    }`}
                >
                    {isEditing ? "Close" : "Edit"}
                </button>
            </div>

            {isEditing && (
                <div className="space-y-5 border-t border-beige p-5">
                    {children}
                </div>
            )}
        </section>
    );
}



function ProductPicker({
    products,
    selectedIds,
    onChange,
    title,
    showGenderFilter = true,
}: {
    products: Product[];
    selectedIds: number[] | null;
    onChange: (ids: number[] | null) => void;
    title: string;
    showGenderFilter?: boolean;
}) {
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [genderFilter, setGenderFilter] = useState("All");

    const genderFilteredProducts = products.filter((product) => {
        if (!showGenderFilter || genderFilter === "All") return true;
        return getProductGender(product).toLowerCase() === genderFilter.toLowerCase();
    });

    const categories = [
        "All",
        ...Array.from(
            new Set(
                genderFilteredProducts
                    .map((product) => product.category?.trim())
                    .filter((category): category is string => Boolean(category))
            )
        ),
    ];

    const filteredProducts = genderFilteredProducts.filter((product) => {
        const matchesCategory =
            categoryFilter === "All" ||
            product.category?.trim() === categoryFilter;

        return matchesCategory;
    });

    const toggleProduct = (id: number) => {
        const current = selectedIds ?? [];
        const next = current.includes(id)
            ? current.filter((item) => item !== id)
            : [...current, id];

        onChange(next);
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-deep">{title}</p>
                <button
                    type="button"
                    onClick={() => onChange(null)}
                    className="text-xs font-medium text-rose hover:underline"
                >
                    Use automatic selection
                </button>
            </div>

            {selectedIds === null && (
                <p className="rounded-xl bg-beige/60 px-3 py-2 text-xs text-deep/80">
                    Automatic selection is enabled. The homepage will use its existing
                    product selection logic.
                </p>
            )}

            {showGenderFilter && (
                <Field label="Filter by gender">
                    <select
                        className={inputClass}
                        value={genderFilter}
                        onChange={(e) => {
                            setGenderFilter(e.target.value);
                            setCategoryFilter("All");
                        }}
                    >
                        <option value="All">All</option>
                        <option value="Women">Women</option>
                        <option value="Men">Men</option>
                    </select>
                </Field>
            )}

            <Field label="Filter by category">
                <select
                    className={inputClass}
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                >
                    {categories.map((category) => (
                        <option key={category} value={category}>
                            {category}
                        </option>
                    ))}
                </select>
            </Field>

            <p className="text-xs text-ink/55">
                {selectedIds === null
                    ? "Automatic selection"
                    : `${selectedIds.length} product(s) selected`}
            </p>

            <div className="grid gap-2 sm:grid-cols-2">
                {filteredProducts.map((product) => {
                    const checked = selectedIds?.includes(product.id) ?? false;

                    return (
                        <label
                            key={product.id}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${checked
                                ? "border-rose bg-blush/20"
                                : "border-beige hover:bg-cream"
                                }`}
                        >
                            <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleProduct(product.id)}
                                className="h-4 w-4 accent-rose"
                            />

                            {product.image ? (
                                <img
                                    src={product.image}
                                    alt={product.name}
                                    className="h-11 w-11 rounded-lg object-cover"
                                />
                            ) : (
                                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-beige text-ink/50">
                                    <ShoppingBag size={17} />
                                </div>
                            )}

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-deep">
                                    {product.name}
                                </p>
                                <p className="text-xs text-ink/55">
                                    {product.category || "Uncategorized"} · ₹
                                    {Number(product.price).toLocaleString("en-IN")}
                                    {showGenderFilter && getProductGender(product)
                                        ? ` · ${getProductGender(product)}`
                                        : ""}
                                </p>
                            </div>
                        </label>
                    );
                })}
            </div>

            {filteredProducts.length === 0 && (
                <p className="text-sm text-ink/55">
                    No products found for the selected filters.
                </p>
            )}
        </div>
    );
}


export default function AdminHomePage({
    products,
    productsLoading,
    productsError,
    fetchProducts,
}: Props) {
    const [content, setContent] = useState<HomepageContent>(DEFAULT_CONTENT);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [updatedAt, setUpdatedAt] = useState<string | null>(null);
    const [uploadingVibeId, setUploadingVibeId] = useState<string | null>(null);

    const token = () => localStorage.getItem("admin-token");

    useEffect(() => {
        loadContent();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const loadContent = async () => {
        setLoading(true);
        setError("");
        setMessage("");

        try {
            const adminToken = token();

            if (!adminToken) {
                throw new Error("Admin session not found. Please login again.");
            }

            const response = await fetch(`${API_URL}/admin/homepage-cms`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${adminToken}`,
                },
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load homepage content.");
            }

            if (data.content) {
                setContent({
                    ...DEFAULT_CONTENT,
                    ...data.content,
                    hero: {
                        ...DEFAULT_CONTENT.hero,
                        ...(data.content.hero || {}),
                        image: DEFAULT_CONTENT.hero.image,
                    },
                    vibes: Array.isArray(data.content.vibes)
                        ? data.content.vibes
                        : DEFAULT_CONTENT.vibes,
                    freshPicks: {
                        ...DEFAULT_CONTENT.freshPicks,
                        ...(data.content.freshPicks || {}),
                    },
                    deals: (() => {
                        const rawDeals = data.content.deals || {};
                        const legacyProductId = rawDeals.productId;
                        const normalizedProductIds = Array.isArray(rawDeals.productIds)
                            ? rawDeals.productIds
                            : legacyProductId
                                ? [Number(legacyProductId)]
                                : null;
                        const normalizedDealPrices =
                            rawDeals.dealPrices && typeof rawDeals.dealPrices === "object"
                                ? rawDeals.dealPrices
                                : legacyProductId && rawDeals.dealPrice
                                    ? { [String(legacyProductId)]: Number(rawDeals.dealPrice) }
                                    : {};

                        return {
                            ...DEFAULT_CONTENT.deals,
                            ...rawDeals,
                            productIds: normalizedProductIds,
                            dealPrices: normalizedDealPrices,
                        };
                    })(),
                    shopLook: {
                        ...DEFAULT_CONTENT.shopLook,
                        ...(data.content.shopLook || {}),
                    },
                    budgetCards: Array.isArray(data.content.budgetCards)
                        ? data.content.budgetCards
                        : DEFAULT_CONTENT.budgetCards,
                    coupon: {
                        ...DEFAULT_CONTENT.coupon,
                        ...(data.content.coupon || {}),
                    },
                    styledByYou: {
                        ...DEFAULT_CONTENT.styledByYou,
                        ...(data.content.styledByYou || {}),
                    },
                });

                setUpdatedAt(data.updatedAt || null);
            } else {
                setContent(DEFAULT_CONTENT);
                setUpdatedAt(null);
            }
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to load homepage content."
            );
        } finally {
            setLoading(false);
        }
    };

    const uploadHomepageImage = async (file: File): Promise<string> => {
        const adminToken = token();

        if (!adminToken) {
            throw new Error("Admin session not found. Please login again.");
        }

        if (!file.type.startsWith("image/")) {
            throw new Error("Please select an image file.");
        }

        if (file.size > 5 * 1024 * 1024) {
            throw new Error("Image size must be below 5 MB.");
        }

        const formData = new FormData();
        formData.append("image", file);

        const response = await fetch(`${API_URL}/uploads/image`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${adminToken}`,
            },
            body: formData,
        });

        const data = await response.json();

        if (!response.ok || !data.success || !data.imageUrl) {
            throw new Error(data.message || "Image upload failed.");
        }

        return data.imageUrl;
    };

    const updateHero = (
        key: keyof HomepageContent["hero"],
        value: string
    ) => {
        setContent((prev) => ({
            ...prev,
            hero: {
                ...prev.hero,
                [key]: value,
                image: DEFAULT_CONTENT.hero.image,
            },
        }));
    };

    const updateCoupon = (
        key: keyof HomepageContent["coupon"],
        value: string | number | boolean | number[] | string[] | null
    ) => {
        setContent((prev) => ({
            ...prev,
            coupon: {
                ...prev.coupon,
                [key]: value,
            },
        }));
    };

    const updateVibe = (
        index: number,
        key: keyof Vibe,
        value: string | boolean
    ) => {
        setContent((prev) => ({
            ...prev,
            vibes: prev.vibes.map((vibe, i) =>
                i === index ? { ...vibe, [key]: value } : vibe
            ),
        }));
    };

    const updateBudget = (
        index: number,
        key: keyof BudgetCard,
        value: string | number | boolean
    ) => {
        setContent((prev) => ({
            ...prev,
            budgetCards: prev.budgetCards.map((card, i) =>
                i === index ? { ...card, [key]: value } : card
            ),
        }));
    };

    const handleVibeUpload = async (index: number, file?: File) => {
        if (!file) return;

        const vibe = content.vibes[index];
        if (!vibe) return;

        setUploadingVibeId(vibe.id);
        setError("");
        setMessage("");

        try {
            const imageUrl = await uploadHomepageImage(file);
            updateVibe(index, "image", imageUrl);
            setMessage(`${vibe.title} image uploaded. Click Save Changes to publish it.`);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Image upload failed."
            );
        } finally {
            setUploadingVibeId(null);
        }
    };

    const saveContent = async () => {
        setSaving(true);
        setError("");
        setMessage("");

        try {
            const adminToken = token();

            if (!adminToken) {
                throw new Error("Admin session not found. Please login again.");
            }

            const contentToSave = {
                ...content,
                hero: {
                    ...content.hero,
                    image: DEFAULT_CONTENT.hero.image,
                },
            };

            const response = await fetch(`${API_URL}/admin/homepage-cms`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${adminToken}`,
                },
                body: JSON.stringify({ content: contentToSave }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Failed to save homepage content.");
            }

            setContent((prev) => ({
                ...prev,
                ...data.content,
                hero: {
                    ...prev.hero,
                    ...(data.content?.hero || {}),
                    image: DEFAULT_CONTENT.hero.image,
                },
            }));

            setUpdatedAt(data.updatedAt || new Date().toISOString());
            setMessage("Homepage content saved successfully!");
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to save homepage content."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[300px] items-center justify-center gap-3 text-ink/60">
                <RefreshCw className="animate-spin text-rose" size={20} />
                Loading homepage content...
            </div>
        );
    }

    const categories = Array.from(
        new Set(
            products
                .map((product) => product.category?.trim())
                .filter((category): category is string => Boolean(category))
        )
    );

    return (
        <div className="space-y-6 pb-10">
            <div className="relative overflow-hidden rounded-[26px] bg-deep p-7 text-white sm:p-9">
                <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[30px] border-blush/15" />

                <div className="relative z-10 flex flex-col justify-between gap-5 md:flex-row md:items-center">
                    <div>
                        <p className="font-script text-2xl text-blush">ZOVEN Store</p>
                        <h2 className="mt-2 font-serif text-3xl font-bold">
                            Home Page CMS
                        </h2>
                        <p className="mt-2 text-sm text-white/65">
                            Edit the existing content displayed on your ZOVEN homepage.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                fetchProducts();
                                loadContent();
                            }}
                            disabled={saving || uploadingVibeId !== null}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-deep transition hover:bg-blush disabled:opacity-50"
                        >
                            <RefreshCw size={16} />
                            Refresh
                        </button>

                        <button
                            type="button"
                            onClick={saveContent}
                            disabled={saving || uploadingVibeId !== null}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blush hover:text-deep disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? (
                                <RefreshCw size={16} className="animate-spin" />
                            ) : (
                                <Save size={16} />
                            )}
                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </div>
            </div>

            {message && (
                <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                    <CheckCircle2 size={18} />
                    {message}
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 rounded-xl border border-rose/30 bg-blush/20 px-4 py-3 text-sm text-deep">
                    <AlertCircle size={18} className="text-rose" />
                    {error}
                </div>
            )}

            {updatedAt && (
                <p className="text-xs text-ink/55">
                    Last saved: {new Date(updatedAt).toLocaleString()}
                </p>
            )}

            {!updatedAt && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                    No CMS content has been saved yet. These are the initial homepage
                    values. Click Save Changes to store them in PostgreSQL.
                </p>
            )}

            {productsError && (
                <p className="rounded-xl border border-rose/30 bg-blush/20 px-4 py-3 text-sm text-deep">
                    Products: {productsError}
                </p>
            )}

            {productsLoading && (
                <p className="text-xs text-ink/55">Refreshing product list...</p>
            )}

            {/* HOMEPAGE HERO */}
            <Section
                title="Homepage Hero"
                description="Edit the main banner text and buttons. The existing banner image remains unchanged."
                icon={<ImageIcon size={19} />}
            >
                <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Small heading">
                        <input
                            className={inputClass}
                            value={content.hero.eyebrow}
                            onChange={(e) => updateHero("eyebrow", e.target.value)}
                        />
                    </Field>

                    <Field label="Main title">
                        <input
                            className={inputClass}
                            value={content.hero.title}
                            onChange={(e) => updateHero("title", e.target.value)}
                        />
                    </Field>

                    <Field label="Subtitle">
                        <input
                            className={inputClass}
                            value={content.hero.subtitle}
                            onChange={(e) => updateHero("subtitle", e.target.value)}
                        />
                    </Field>

                    <Field label="Description">
                        <textarea
                            rows={3}
                            className={inputClass}
                            value={content.hero.description}
                            onChange={(e) => updateHero("description", e.target.value)}
                        />
                    </Field>

                    <Field label="Primary button text">
                        <input
                            className={inputClass}
                            value={content.hero.primaryButton}
                            onChange={(e) => updateHero("primaryButton", e.target.value)}
                        />
                    </Field>

                    <Field label="Secondary button text">
                        <input
                            className={inputClass}
                            value={content.hero.secondaryButton}
                            onChange={(e) => updateHero("secondaryButton", e.target.value)}
                        />
                    </Field>
                </div>
            </Section>

            {/* FIND YOUR VIBE */}
            <Section
                title="Find Your Vibe"
                description="Edit the four existing vibe cards and upload images directly from your computer."
                icon={<Sparkles size={19} />}
            >
                <div className="grid gap-4 lg:grid-cols-2">
                    {content.vibes.map((vibe, index) => (
                        <div
                            key={vibe.id}
                            className="space-y-3 rounded-xl border border-beige p-4"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold text-deep">
                                    Vibe {index + 1}
                                </p>

                                <label className="flex items-center gap-2 text-xs text-ink/65">
                                    <input
                                        type="checkbox"
                                        checked={vibe.isActive}
                                        onChange={(e) =>
                                            updateVibe(index, "isActive", e.target.checked)
                                        }
                                        className="accent-rose"
                                    />
                                    Active
                                </label>
                            </div>

                            <Field label="Title">
                                <input
                                    className={inputClass}
                                    value={vibe.title}
                                    onChange={(e) =>
                                        updateVibe(index, "title", e.target.value)
                                    }
                                />
                            </Field>

                            <Field label="Subtitle">
                                <input
                                    className={inputClass}
                                    value={vibe.subtitle}
                                    onChange={(e) =>
                                        updateVibe(index, "subtitle", e.target.value)
                                    }
                                />
                            </Field>

                            <div className="space-y-2">
                                <label className={labelClass}>Upload image</label>

                                {vibe.image && (
                                    <img
                                        src={vibe.image}
                                        alt={vibe.title}
                                        className="h-40 w-full rounded-xl border border-beige object-cover"
                                    />
                                )}

                                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-rose/50 bg-cream px-4 py-4 text-sm font-medium text-deep transition hover:bg-blush/20">
                                    {uploadingVibeId === vibe.id ? (
                                        <>
                                            <RefreshCw size={17} className="animate-spin" />
                                            Uploading...
                                        </>
                                    ) : (
                                        <>
                                            <Upload size={17} />
                                            Choose image from computer
                                        </>
                                    )}

                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        disabled={uploadingVibeId !== null}
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            void handleVibeUpload(index, file);
                                            e.target.value = "";
                                        }}
                                    />
                                </label>

                                <p className="text-xs text-ink/50">
                                    JPG, PNG, WEBP · Maximum 5 MB
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </Section>

            {/* FRESH PICKS */}
            <Section
                title="Fresh Picks – The Edit"
                description="Choose products for this section or keep the existing automatic selection."
                icon={<ShoppingBag size={19} />}
            >
                <label className="flex items-center gap-2 text-sm text-deep">
                    <input
                        type="checkbox"
                        checked={content.freshPicks.isActive}
                        onChange={(e) =>
                            setContent((prev) => ({
                                ...prev,
                                freshPicks: {
                                    ...prev.freshPicks,
                                    isActive: e.target.checked,
                                },
                            }))
                        }
                        className="accent-rose"
                    />
                    Show this section on homepage
                </label>
                <ProductPicker
                    title="Products displayed in Fresh Picks"
                    products={products}
                    selectedIds={content.freshPicks.productIds}
                    showGenderFilter
                    onChange={(ids) =>
                        setContent((prev) => ({
                            ...prev,
                            freshPicks: {
                                ...prev.freshPicks,
                                productIds: ids,
                            },
                        }))
                    }
                />
            </Section>

            {/* DEALS */}
            <Section
                title="Deals of the Day"
                description="Choose multiple deal products, promotional prices and offer validity."
                icon={<Clock size={19} />}
            >
                <label className="flex items-center gap-2 text-sm text-deep">
                    <input
                        type="checkbox"
                        checked={content.deals.isActive}
                        onChange={(e) =>
                            setContent((prev) => ({
                                ...prev,
                                deals: { ...prev.deals, isActive: e.target.checked },
                            }))
                        }
                        className="accent-rose"
                    />
                    Show this section on homepage
                </label>

                <ProductPicker
                    title="Products displayed in Deals of the Day"
                    products={products}
                    selectedIds={content.deals.productIds}
                    showGenderFilter
                    onChange={(ids) =>
                        setContent((prev) => ({
                            ...prev,
                            deals: {
                                ...prev.deals,
                                productIds: ids,
                                productId: ids && ids.length > 0 ? ids[0] : undefined,
                            },
                        }))
                    }
                />

                {content.deals.productIds && content.deals.productIds.length > 0 && (
                    <div className="space-y-3 rounded-xl border border-beige bg-cream/50 p-4">
                        <p className="text-sm font-semibold text-deep">
                            Deal prices for selected products (₹)
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {content.deals.productIds.map((id) => {
                                const product = products.find((p) => p.id === id);
                                if (!product) return null;
                                const currentDealPrice =
                                    content.deals.dealPrices?.[String(id)] ?? "";

                                return (
                                    <Field
                                        key={id}
                                        label={`${product.name} (Original: ₹${Number(product.price).toLocaleString("en-IN")})`}
                                    >
                                        <input
                                            type="number"
                                            min="0"
                                            placeholder={`Leave 0 or blank to use ₹${product.price}`}
                                            className={inputClass}
                                            value={currentDealPrice}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setContent((prev) => {
                                                    const nextPrices = {
                                                        ...(prev.deals.dealPrices || {}),
                                                    };
                                                    if (val === "") {
                                                        delete nextPrices[String(id)];
                                                    } else {
                                                        nextPrices[String(id)] = Number(val);
                                                    }
                                                    return {
                                                        ...prev,
                                                        deals: {
                                                            ...prev.deals,
                                                            dealPrices: nextPrices,
                                                            dealPrice:
                                                                prev.deals.productIds?.[0] === id
                                                                    ? Number(val || 0)
                                                                    : prev.deals.dealPrice,
                                                        },
                                                    };
                                                });
                                            }}
                                        />
                                    </Field>
                                );
                            })}
                        </div>
                    </div>
                )}

                <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Default deal price (₹) (optional)">
                        <input
                            type="number"
                            min="0"
                            className={inputClass}
                            value={content.deals.dealPrice}
                            onChange={(e) =>
                                setContent((prev) => ({
                                    ...prev,
                                    deals: {
                                        ...prev.deals,
                                        dealPrice: Number(e.target.value),
                                    },
                                }))
                            }
                        />
                    </Field>

                    <div className="hidden md:block" />

                    <Field label="Offer start date">
                        <input
                            type="date"
                            className={inputClass}
                            value={content.deals.startDate}
                            onChange={(e) =>
                                setContent((prev) => ({
                                    ...prev,
                                    deals: { ...prev.deals, startDate: e.target.value },
                                }))
                            }
                        />
                    </Field>

                    <Field label="Offer end date">
                        <input
                            type="date"
                            className={inputClass}
                            value={content.deals.endDate}
                            onChange={(e) =>
                                setContent((prev) => ({
                                    ...prev,
                                    deals: { ...prev.deals, endDate: e.target.value },
                                }))
                            }
                        />
                    </Field>
                </div>

                <p className="text-xs text-ink/55">
                    This stores a promotional deal price separately. It does not change
                    the original product price.
                </p>
            </Section>

            {/* SHOP BY BUDGET */}
            <Section
                title="Shop by Budget"
                description="Edit the four existing budget cards."
                icon={<Tag size={19} />}
            >
                <div className="grid gap-4 lg:grid-cols-2">
                    {content.budgetCards.map((card, index) => (
                        <div
                            key={card.id}
                            className="space-y-3 rounded-xl border border-beige p-4"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold text-deep">
                                    Budget card {index + 1}
                                </p>

                                <label className="flex items-center gap-2 text-xs text-ink/65">
                                    <input
                                        type="checkbox"
                                        checked={card.isActive}
                                        onChange={(e) =>
                                            updateBudget(index, "isActive", e.target.checked)
                                        }
                                        className="accent-rose"
                                    />
                                    Active
                                </label>
                            </div>

                            <Field label="Card title">
                                <input
                                    className={inputClass}
                                    value={card.title}
                                    onChange={(e) =>
                                        updateBudget(index, "title", e.target.value)
                                    }
                                />
                            </Field>

                            <Field label="Tag">
                                <input
                                    className={inputClass}
                                    value={card.tag}
                                    onChange={(e) =>
                                        updateBudget(index, "tag", e.target.value)
                                    }
                                />
                            </Field>

                            <Field label="Description">
                                <input
                                    className={inputClass}
                                    value={card.description}
                                    onChange={(e) =>
                                        updateBudget(index, "description", e.target.value)
                                    }
                                />
                            </Field>

                            <div className="grid grid-cols-2 gap-3">
                                <Field label="Minimum price">
                                    <input
                                        type="number"
                                        className={inputClass}
                                        value={card.minPrice ?? ""}
                                        onChange={(e) =>
                                            updateBudget(
                                                index,
                                                "minPrice",
                                                e.target.value === "" ? 0 : Number(e.target.value)
                                            )
                                        }
                                    />
                                </Field>

                                <Field label="Maximum price">
                                    <input
                                        type="number"
                                        className={inputClass}
                                        value={card.maxPrice ?? ""}
                                        onChange={(e) =>
                                            updateBudget(
                                                index,
                                                "maxPrice",
                                                e.target.value === "" ? 0 : Number(e.target.value)
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </div>
                    ))}
                </div>
            </Section>

            {/* COUPON */}
            <Section
                title="Fresh Season – Coupon Banner"
                description="Edit the promotional banner, coupon rules and eligible products or categories."
                icon={<Tag size={19} />}
            >
                <label className="flex items-center gap-2 text-sm text-deep">
                    <input
                        type="checkbox"
                        checked={content.coupon.isActive}
                        onChange={(e) => updateCoupon("isActive", e.target.checked)}
                        className="accent-rose"
                    />
                    Show this coupon banner on homepage
                </label>

                <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Small heading">
                        <input
                            className={inputClass}
                            value={content.coupon.eyebrow}
                            onChange={(e) => updateCoupon("eyebrow", e.target.value)}
                        />
                    </Field>

                    <Field label="Banner title">
                        <input
                            className={inputClass}
                            value={content.coupon.title}
                            onChange={(e) => updateCoupon("title", e.target.value)}
                        />
                    </Field>

                    <Field label="Main offer heading">
                        <input
                            className={inputClass}
                            value={content.coupon.heading}
                            onChange={(e) => updateCoupon("heading", e.target.value)}
                        />
                    </Field>

                    <Field label="Coupon code">
                        <input
                            className={inputClass}
                            value={content.coupon.code}
                            onChange={(e) =>
                                updateCoupon("code", e.target.value.toUpperCase())
                            }
                        />
                    </Field>

                    <Field label="Description">
                        <textarea
                            rows={3}
                            className={inputClass}
                            value={content.coupon.description}
                            onChange={(e) =>
                                updateCoupon("description", e.target.value)
                            }
                        />
                    </Field>

                    <div className="space-y-4">
                        <Field label="Minimum order amount (₹)">
                            <input
                                type="number"
                                min="0"
                                className={inputClass}
                                value={content.coupon.minimumOrder}
                                onChange={(e) =>
                                    updateCoupon("minimumOrder", Number(e.target.value))
                                }
                            />
                        </Field>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Discount type">
                                <select
                                    className={inputClass}
                                    value={content.coupon.discountType}
                                    onChange={(e) =>
                                        updateCoupon(
                                            "discountType",
                                            e.target.value as "percentage" | "fixed"
                                        )
                                    }
                                >
                                    <option value="fixed">Fixed ₹</option>
                                    <option value="percentage">Percentage %</option>
                                </select>
                            </Field>

                            <Field label="Discount value">
                                <input
                                    type="number"
                                    min="0"
                                    className={inputClass}
                                    value={content.coupon.discountValue}
                                    onChange={(e) =>
                                        updateCoupon("discountValue", Number(e.target.value))
                                    }
                                />
                            </Field>
                        </div>
                    </div>

                    <Field label="Start date">
                        <input
                            type="date"
                            className={inputClass}
                            value={content.coupon.startDate}
                            onChange={(e) => updateCoupon("startDate", e.target.value)}
                        />
                    </Field>

                    <Field label="End date">
                        <input
                            type="date"
                            className={inputClass}
                            value={content.coupon.endDate}
                            onChange={(e) => updateCoupon("endDate", e.target.value)}
                        />
                    </Field>

                    <Field label="Usage limit (0 = unlimited)">
                        <input
                            type="number"
                            min="0"
                            className={inputClass}
                            value={content.coupon.usageLimit}
                            onChange={(e) =>
                                updateCoupon("usageLimit", Number(e.target.value))
                            }
                        />
                    </Field>
                </div>

                <div className="space-y-4 rounded-xl border border-beige p-4">
                    <div>
                        <h4 className="font-serif font-bold text-deep">
                            Coupon product eligibility
                        </h4>
                        <p className="mt-1 text-xs text-ink/55">
                            Choose the categories and products that can use this coupon.
                            Leave product selection on automatic to avoid restricting it
                            to specific product IDs.
                        </p>
                    </div>

                    <Field label="Eligible categories">
                        <div className="grid gap-2 sm:grid-cols-2">
                            {categories.map((category) => {
                                const checked =
                                    content.coupon.eligibleCategories.includes(category);

                                return (
                                    <label
                                        key={category}
                                        className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${checked
                                            ? "border-rose bg-blush/20 text-deep"
                                            : "border-beige text-ink hover:bg-cream"
                                            }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => {
                                                const current = content.coupon.eligibleCategories;
                                                const next = checked
                                                    ? current.filter((item) => item !== category)
                                                    : [...current, category];

                                                updateCoupon("eligibleCategories", next);
                                            }}
                                            className="accent-rose"
                                        />
                                        {category}
                                    </label>
                                );
                            })}
                        </div>

                        {categories.length === 0 && (
                            <p className="text-xs text-ink/55">
                                No product categories available.
                            </p>
                        )}
                    </Field>

                    <ProductPicker
                        title="Eligible coupon products"
                        products={products}
                        selectedIds={content.coupon.eligibleProductIds}
                        showGenderFilter
                        onChange={(ids) =>
                            updateCoupon("eligibleProductIds", ids)
                        }
                    />
                </div>

                <div className="rounded-2xl bg-beige/60 p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-rose">
                        Coupon preview
                    </p>
                    <h4 className="mt-2 font-serif text-xl font-bold text-deep">
                        {content.coupon.heading}
                    </h4>
                    <p className="mt-1 text-sm text-ink/65">
                        {content.coupon.description}
                    </p>
                    <div className="mt-4 inline-flex rounded-lg border border-dashed border-rose/50 bg-white px-4 py-2 font-mono font-bold tracking-widest text-deep">
                        {content.coupon.code || "COUPON CODE"}
                    </div>
                </div>
            </Section>

            {/* STYLED BY YOU */}
            <Section
                title="Styled by You – Lookbook"
                description="Choose the products displayed in this section."
                icon={<ShoppingBag size={19} />}
            >
                <label className="flex items-center gap-2 text-sm text-deep">
                    <input
                        type="checkbox"
                        checked={content.styledByYou.isActive}
                        onChange={(e) =>
                            setContent((prev) => ({
                                ...prev,
                                styledByYou: {
                                    ...prev.styledByYou,
                                    isActive: e.target.checked,
                                },
                            }))
                        }
                        className="accent-rose"
                    />
                    Show this section on homepage
                </label>

                <ProductPicker
                    title="Products displayed in Styled by You"
                    products={products}
                    selectedIds={content.styledByYou.productIds}
                    showGenderFilter
                    onChange={(ids) =>
                        setContent((prev) => ({
                            ...prev,
                            styledByYou: {
                                ...prev.styledByYou,
                                productIds: ids,
                            },
                        }))
                    }
                />
            </Section>

            {/* FINAL SAVE */}
            <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-beige bg-cream p-5 sm:flex-row sm:items-center">
                <div>
                    <p className="font-serif text-lg font-bold text-deep">
                        Ready to update your homepage?
                    </p>
                    <p className="mt-1 text-xs text-ink/55">
                        Your changes will be saved to the homepage CMS database.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={saveContent}
                    disabled={saving || uploadingVibeId !== null}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose px-5 py-3 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-60"
                >
                    <Save size={16} />
                    {saving ? "Saving..." : "Save Changes"}
                </button>
            </div>
        </div>
    );
}

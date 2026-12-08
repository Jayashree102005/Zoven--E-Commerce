
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Layers,
  LogOut,
  Image,
  Star,
  CreditCard,
  Boxes,
  Settings,
  ChevronRight,
  X,
} from "lucide-react";

export type Section =
  | "Dashboard"
  | "Products"
  | "Categories"
  | "Orders"
  | "Customers"
  | "Home Page CMS"
  | "Reviews"
  | "Payments"
  | "Inventory"
  | "Settings";

type AdminSidebarProps = {
  activeSection: Section;
  setActiveSection: (section: Section) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  admin: {
    name?: string | null;
  };
  handleLogout: () => void;
};

const menuItems = [
  {
    label: "Dashboard" as Section,
    icon: LayoutDashboard,
    description: "Store performance and overview",
  },
  {
    label: "Products" as Section,
    icon: Package,
    description: "Manage store products",
  },
  {
    label: "Categories" as Section,
    icon: Layers,
    description: "Organize product categories",
  },
  {
    label: "Orders" as Section,
    icon: ShoppingCart,
    description: "Manage customer orders",
  },
  {
    label: "Customers" as Section,
    icon: Users,
    description: "View customer information",
  },
  {
    label: "Home Page CMS" as Section,
    icon: Image,
    description: "Manage homepage content",
  },
  {
    label: "Reviews" as Section,
    icon: Star,
    description: "Manage customer reviews",
  },
  {
    label: "Payments" as Section,
    icon: CreditCard,
    description: "View payment records",
  },
  {
    label: "Inventory" as Section,
    icon: Boxes,
    description: "Monitor product stock",
  },
  {
    label: "Settings" as Section,
    icon: Settings,
    description: "Store and admin settings",
  },
];

export default function AdminSidebar({
  activeSection,
  setActiveSection,
  sidebarOpen,
  setSidebarOpen,
  admin,
  handleLogout,
}: AdminSidebarProps) {
  const handleSectionChange = (section: Section) => {
    setActiveSection(section);
    setSidebarOpen(false);
  };

  return (
    <>
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-ink/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-72 flex-col overflow-y-auto bg-deep text-white shadow-xl transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-7 py-7">
          <div>
            <h1 className="font-serif text-2xl font-bold">
              ZOVEN<span className="text-blush">.</span>
            </h1>
            <p className="mt-1 font-script text-2xl text-lilac">
              Admin Portal
            </p>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="text-white/70 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>

        <div className="px-6 pt-7">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-lilac">
            Store Management
          </p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.label;

            return (
              <button
                key={item.label}
                onClick={() => handleSectionChange(item.label)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  isActive
                    ? "bg-blush text-deep shadow-lg shadow-black/10"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={18} />
                <span className="flex-1">{item.label}</span>
                {isActive && <ChevronRight size={16} />}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-5">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/10 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lilac font-bold text-deep">
              {admin.name?.charAt(0)?.toUpperCase() || "A"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {admin.name || "Administrator"}
              </p>
              <p className="text-xs text-white/50">Administrator</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-white/70 transition hover:bg-rose hover:text-white"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

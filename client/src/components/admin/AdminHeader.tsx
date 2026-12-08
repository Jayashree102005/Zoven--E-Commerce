
import { Menu, Store } from "lucide-react";
import type { Section } from "./AdminSidebar";

type AdminHeaderProps = {
  activeSection: Section;
  setSidebarOpen: (open: boolean) => void;
};

export default function AdminHeader({
  activeSection,
  setSidebarOpen,
}: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-beige bg-cream/95 px-5 py-5 backdrop-blur sm:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSidebarOpen(true)}
          className="text-deep lg:hidden"
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose">
            ZOVEN Administration
          </p>

          <h2 className="mt-1 font-serif text-xl font-bold text-deep sm:text-2xl">
            {activeSection === "Dashboard"
              ? "Dashboard Overview"
              : activeSection}
          </h2>
        </div>
      </div>

      <div className="hidden items-center gap-2 rounded-full bg-beige px-4 py-2 text-xs font-semibold text-deep sm:flex">
        <Store size={15} className="text-rose" />
        Admin Workspace
      </div>
    </header>
  );
}

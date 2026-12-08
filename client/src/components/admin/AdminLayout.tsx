
import type { ReactNode } from "react";
import AdminSidebar, { type Section } from "./AdminSidebar";
import AdminHeader from "./AdminHeader";

type AdminLayoutProps = {
  activeSection: Section;
  setActiveSection: (section: Section) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  admin: { name?: string | null };
  handleLogout: () => void;
  children: ReactNode;
};

export default function AdminLayout({
  activeSection,
  setActiveSection,
  sidebarOpen,
  setSidebarOpen,
  admin,
  handleLogout,
  children,
}: AdminLayoutProps) {
  return (
    <div className="min-h-screen overflow-x-clip bg-cream font-sans text-ink">
      <AdminSidebar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        admin={admin}
        handleLogout={handleLogout}
      />

      <main className="min-h-screen min-w-0 lg:ml-72">
        <AdminHeader
          activeSection={activeSection}
          setSidebarOpen={setSidebarOpen}
        />

        <div className="p-4 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}

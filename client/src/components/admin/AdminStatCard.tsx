
import type { LucideIcon } from "lucide-react";

type AdminStatCardProps = {
  label: string;
  value: string;
  icon: LucideIcon;
  color: string;
};

export default function AdminStatCard({
  label,
  value,
  icon: Icon,
  color,
}: AdminStatCardProps) {
  return (
    <div className="rounded-2xl border border-beige bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink/60">{label}</p>
          <h3 className="mt-2 text-2xl font-bold text-deep">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}
        >
          <Icon size={22} className="text-deep" />
        </div>
      </div>
    </div>
  );
}

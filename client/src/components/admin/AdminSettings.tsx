
import { useCallback, useEffect, useState } from "react";
import {
  Store,
  SlidersHorizontal,
  Bell,
  Package,
  ShieldCheck,
  Save,
  CheckCircle2,
  Mail,
  Phone,
  MapPin,
  Globe,
  Lock,
  Loader2,
  AlertCircle,
} from "lucide-react";

type SettingsTab =
  | "store"
  | "preferences"
  | "notifications"
  | "inventory"
  | "security";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const defaultSettings = {
  storeName: "ZOVEN",
  storeEmail: "",
  storePhone: "",
  storeAddress: "",
  currency: "INR",
  timezone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",
  orderNotifications: true,
  customerNotifications: true,
  stockNotifications: true,
  lowStockThreshold: 5,
  emailNotifications: false,
};

type Settings = typeof defaultSettings;

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("store");
  const [settings, setSettings] = useState<Settings>(defaultSettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const getToken = () => localStorage.getItem("admin-token");

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Admin session not found. Please login again.");
      }

      const response = await fetch(`${API_URL}/admin/settings`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load settings");
      }

      setSettings({
        ...defaultSettings,
        ...data.settings,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSetting = (
    key: keyof Settings,
    value: string | number | boolean
  ) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));

    setSaved(false);
    setError("");
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSaved(false);
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Admin session not found. Please login again.");
      }

      const response = await fetch(`${API_URL}/admin/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ settings }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save settings");
      }

      setSettings({
        ...defaultSettings,
        ...data.settings,
      });

      setSaved(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save settings"
      );
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "store", label: "Store Information", icon: Store },
    { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "inventory", label: "Inventory", icon: Package },
    { id: "security", label: "Security", icon: ShieldCheck },
  ] as const;

  const inputClass =
    "w-full rounded-xl border border-beige bg-cream px-4 py-3 text-sm text-ink outline-none transition focus:border-rose focus:ring-2 focus:ring-blush";

  const labelClass = "mb-2 block text-sm font-semibold text-deep";

  const toggle = (
    key:
      | "orderNotifications"
      | "customerNotifications"
      | "stockNotifications"
      | "emailNotifications",
    title: string,
    description: string
  ) => (
    <div className="flex items-center justify-between gap-4 border-b border-beige py-5 last:border-0">
      <div>
        <p className="text-sm font-semibold text-deep">{title}</p>
        <p className="mt-1 text-xs text-ink/55">{description}</p>
      </div>

      <button
        type="button"
        onClick={() => updateSetting(key, !settings[key])}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          settings[key] ? "bg-rose" : "bg-deep/20"
        }`}
        aria-label={`Toggle ${title}`}
        aria-pressed={settings[key]}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
            settings[key] ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );

  if (loading) {
    return (
      <div className="flex min-h-[350px] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-rose" size={32} />
          <p className="mt-3 text-sm text-ink/60">
            Loading store settings...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="relative overflow-hidden rounded-[26px] bg-deep p-7 text-white md:p-9">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[30px] border-blush/15" />

        <div className="relative z-10 flex items-center gap-4">
          <div className="rounded-2xl bg-white/10 p-3 text-blush">
            <SlidersHorizontal size={25} />
          </div>

          <div>
            <p className="font-script text-2xl text-blush">
              ZOVEN Administration
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold">
              Settings
            </h1>
          </div>
        </div>

        <p className="relative z-10 mt-4 max-w-xl text-sm leading-6 text-white/70">
          Manage your store information, preferences, notifications and
          security settings from one place.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-beige bg-white p-3 shadow-sm">
          <p className="px-3 pb-3 pt-2 text-xs font-bold uppercase tracking-wider text-ink/45">
            Settings Menu
          </p>

          <div className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                    selected
                      ? "bg-blush/30 font-semibold text-deep"
                      : "text-ink/65 hover:bg-cream"
                  }`}
                >
                  <Icon
                    size={18}
                    className={selected ? "text-rose" : ""}
                  />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </aside>

        <section className="min-w-0 rounded-2xl border border-beige bg-white p-5 shadow-sm md:p-7">
          {activeTab === "store" && (
            <div>
              <div className="mb-6">
                <h2 className="font-serif text-xl font-bold text-deep">
                  Store Information
                </h2>
                <p className="mt-1 text-sm text-ink/55">
                  Update your business details.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Store Name</label>
                  <div className="relative">
                    <Store className="absolute left-3 top-3.5 text-ink/40" size={17} />
                    <input
                      className={`${inputClass} pl-10`}
                      value={settings.storeName}
                      onChange={(e) => updateSetting("storeName", e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Store Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3.5 text-ink/40" size={17} />
                    <input
                      type="email"
                      className={`${inputClass} pl-10`}
                      placeholder="store@example.com"
                      value={settings.storeEmail}
                      onChange={(e) => updateSetting("storeEmail", e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3.5 text-ink/40" size={17} />
                    <input
                      className={`${inputClass} pl-10`}
                      placeholder="+91 XXXXX XXXXX"
                      value={settings.storePhone}
                      onChange={(e) => updateSetting("storePhone", e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Store Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 text-ink/40" size={17} />
                    <input
                      className={`${inputClass} pl-10`}
                      placeholder="Enter store address"
                      value={settings.storeAddress}
                      onChange={(e) => updateSetting("storeAddress", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "preferences" && (
            <div>
              <div className="mb-6">
                <h2 className="font-serif text-xl font-bold text-deep">
                  Preferences
                </h2>
                <p className="mt-1 text-sm text-ink/55">
                  Configure your store's regional preferences.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label className={labelClass}>Currency</label>
                  <select
                    className={inputClass}
                    value={settings.currency}
                    onChange={(e) => updateSetting("currency", e.target.value)}
                  >
                    <option value="INR">INR – Indian Rupee (₹)</option>
                    <option value="USD">USD – US Dollar ($)</option>
                    <option value="EUR">EUR – Euro (€)</option>
                    <option value="GBP">GBP – British Pound (£)</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Timezone</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-3.5 text-ink/40" size={17} />
                    <select
                      className={`${inputClass} pl-10`}
                      value={settings.timezone}
                      onChange={(e) => updateSetting("timezone", e.target.value)}
                    >
                      <option value="Asia/Kolkata">India Standard Time</option>
                      <option value="Asia/Dubai">Gulf Standard Time</option>
                      <option value="Europe/London">London</option>
                      <option value="America/New_York">Eastern Time</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Date Format</label>
                  <select
                    className={inputClass}
                    value={settings.dateFormat}
                    onChange={(e) => updateSetting("dateFormat", e.target.value)}
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div>
              <div className="mb-6">
                <h2 className="font-serif text-xl font-bold text-deep">
                  Notification Settings
                </h2>
                <p className="mt-1 text-sm text-ink/55">
                  Choose which alerts you want to enable.
                </p>
              </div>

              {toggle("orderNotifications", "New Order Alerts", "Get notified when a new order is placed.")}
              {toggle("customerNotifications", "Customer Updates", "Enable alerts for customer-related updates.")}
              {toggle("stockNotifications", "Stock Notifications", "Receive alerts when products run low.")}
              {toggle("emailNotifications", "Email Notifications Preference", "Save your preference for email notifications.")}

              <p className="mt-4 rounded-xl bg-beige/60 p-4 text-xs leading-5 text-deep/75">
                These preferences are stored in your database. Actual
                email or push delivery requires a notification service.
              </p>
            </div>
          )}

          {activeTab === "inventory" && (
            <div>
              <div className="mb-6">
                <h2 className="font-serif text-xl font-bold text-deep">
                  Inventory Settings
                </h2>
                <p className="mt-1 text-sm text-ink/55">
                  Configure when a product should be considered low in stock.
                </p>
              </div>

              <div className="max-w-md">
                <label className={labelClass}>Low Stock Alert Threshold</label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  className={inputClass}
                  value={settings.lowStockThreshold}
                  onChange={(e) =>
                    updateSetting(
                      "lowStockThreshold",
                      Number(e.target.value)
                    )
                  }
                />
                <p className="mt-2 text-xs text-ink/55">
                  Products with this quantity or less can be treated as low stock.
                </p>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div>
              <div className="mb-6">
                <h2 className="font-serif text-xl font-bold text-deep">
                  Security Settings
                </h2>
                <p className="mt-1 text-sm text-ink/55">
                  Keep your administrator account secure.
                </p>
              </div>

              <div className="flex items-start gap-4 rounded-2xl border border-beige bg-cream p-5">
                <div className="rounded-xl bg-beige p-3 text-rose">
                  <Lock size={22} />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-deep">
                    Admin Password
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-ink/60">
                    Password changes need a secure backend endpoint that
                    verifies your current password.
                  </p>
                  <p className="mt-3 text-xs font-medium text-rose">
                    Password change is not connected yet.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-beige pt-6">
            <div>
              {saved && (
                <p className="flex items-center gap-2 text-sm font-medium text-green-700">
                  <CheckCircle2 size={17} />
                  Settings saved successfully!
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-rose px-6 py-3 text-sm font-semibold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

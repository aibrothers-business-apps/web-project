"use client";
import { useEffect, useState } from "react";

const THEMES = [
  { id: "kim", label: "Kim (Bạch Kim)", color: "#475569", group: "Đông" },
  { id: "moc", label: "Mộc (Lục Lâm)", color: "#059669", group: "Đông" },
  { id: "thuy", label: "Thủy (Huyền Thủy)", color: "#0f3a60", group: "Đông" },
  { id: "hoa", label: "Hỏa (Xích Hỏa)", color: "#b91c1c", group: "Đông" },
  { id: "tho", label: "Thổ (Hoàng Thổ)", color: "#b45309", group: "Đông" },
  { id: "earth", label: "Earth (Đất)", color: "#3f6212", group: "Tây" },
  { id: "water", label: "Water (Nước)", color: "#0e7490", group: "Tây" },
  { id: "air", label: "Air (Khí)", color: "#4f46e5", group: "Tây" },
  { id: "fire", label: "Fire (Lửa)", color: "#c2410c", group: "Tây" },
  { id: "dark", label: "Nocturne (Đêm)", color: "#0f172a", group: "Giao thoa" },
  { id: "aether", label: "Aether (Tím)", color: "#6d28d9", group: "Giao thoa" },
  { id: "jade", label: "Jade (Ngọc Bích)", color: "#0f766e", group: "Giao thoa" },
];

function applyCustomColor(hex: string) {
  document.documentElement.setAttribute("data-theme", "custom");
  document.documentElement.style.setProperty("--brand-primary", hex);
  document.documentElement.style.setProperty("--brand-primary-hover", hex);
  document.documentElement.style.setProperty("--brand-accent", hex);
  document.documentElement.style.setProperty("--brand-soft", `${hex}22`);
}

function clearCustomColor() {
  document.documentElement.style.removeProperty("--brand-primary");
  document.documentElement.style.removeProperty("--brand-primary-hover");
  document.documentElement.style.removeProperty("--brand-accent");
  document.documentElement.style.removeProperty("--brand-soft");
}

export default function ThemeSwitcher() {
  const [theme, setTheme] = useState("thuy");
  const [customColor, setCustomColor] = useState("#ec4899");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("ar-biz-theme") || "thuy";
    const savedCustom = localStorage.getItem("ar-biz-custom-color") || "#ec4899";
    setCustomColor(savedCustom);
    setTheme(saved);

    if (saved === "custom") {
      applyCustomColor(savedCustom);
    } else {
      clearCustomColor();
      document.documentElement.setAttribute("data-theme", saved);
    }
  }, []);

  const changeTheme = (id: string) => {
    setTheme(id);
    localStorage.setItem("ar-biz-theme", id);
    clearCustomColor();
    document.documentElement.setAttribute("data-theme", id);
    setOpen(false);
  };

  const handleCustomChange = (hex: string) => {
    setCustomColor(hex);
    setTheme("custom");
    localStorage.setItem("ar-biz-theme", "custom");
    localStorage.setItem("ar-biz-custom-color", hex);
    applyCustomColor(hex);
  };

  const current = THEMES.find((t) => t.id === theme);
  const displayColor = theme === "custom" ? customColor : current?.color || "#0f3a60";
  const displayLabel = theme === "custom" ? `Tự chọn (${customColor})` : current?.label || "Thủy (Huyền Thủy)";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 shadow-sm transition-colors"
        title="Đổi màu giao diện"
      >
        <span
          className="w-3.5 h-3.5 rounded-full border border-white shadow-sm"
          style={{ backgroundColor: displayColor }}
        />
        <span className="hidden sm:inline">{displayLabel}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 p-3 bg-white rounded-xl shadow-lg border border-slate-200 z-50">
          <div className="text-[11px] font-semibold text-slate-400 uppercase mb-2">
            Chọn màu giao diện (12)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => changeTheme(t.id)}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                  theme === t.id
                    ? "bg-slate-100 font-semibold text-slate-900 ring-1 ring-slate-300"
                    : "hover:bg-slate-50 text-slate-600"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: t.color }}
                />
                <span className="truncate">{t.label.split(" ")[0]}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100">
            <div className="text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
              Tự pha màu riêng
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customColor}
                onChange={(e) => handleCustomChange(e.target.value)}
                className="w-8 h-8 rounded cursor-pointer border border-slate-200 p-0.5 bg-white"
                title="Chọn màu tùy ý"
              />
              <input
                type="text"
                value={customColor}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomColor(val);
                  if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                    handleCustomChange(val);
                  }
                }}
                placeholder="#ec4899"
                className="flex-1 px-2 py-1 text-xs font-mono border border-slate-200 rounded-md text-slate-700 outline-none focus:border-slate-400"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
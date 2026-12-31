"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type ThemeItem = {
  id: string;
  label: string;
  color: string;
  custom?: boolean;
};

const PRESET_THEMES: ThemeItem[] = [
  { id: "kim", label: "Kim (Bạch Kim)", color: "#475569" },
  { id: "moc", label: "Mộc (Lục Lâm)", color: "#059669" },
  { id: "thuy", label: "Thủy (Huyền Thủy)", color: "#0f3a60" },
  { id: "hoa", label: "Hỏa (Xích Hỏa)", color: "#b91c1c" },
  { id: "tho", label: "Thổ (Hoàng Thổ)", color: "#b45309" },
  { id: "earth", label: "Earth (Đất)", color: "#3f6212" },
  { id: "water", label: "Water (Nước)", color: "#0e7490" },
  { id: "air", label: "Air (Khí)", color: "#4f46e5" },
  { id: "fire", label: "Fire (Lửa)", color: "#c2410c" },
  { id: "dark", label: "Nocturne (Đêm)", color: "#0f172a" },
  { id: "aether", label: "Aether (Tím)", color: "#6d28d9" },
  { id: "jade", label: "Jade (Ngọc Bích)", color: "#0f766e" },
];

function applyCustomColor(hex: string) {
  document.documentElement.setAttribute("data-theme", "custom");
  document.documentElement.style.setProperty("--brand-primary", hex);
  document.documentElement.style.setProperty("--brand-primary-hover", hex);
  document.documentElement.style.setProperty("--brand-accent", hex);
  document.documentElement.style.setProperty("--brand-soft", `${hex}18`);
}

function clearCustomColor() {
  document.documentElement.style.removeProperty("--brand-primary");
  document.documentElement.style.removeProperty("--brand-primary-hover");
  document.documentElement.style.removeProperty("--brand-accent");
  document.documentElement.style.removeProperty("--brand-soft");
}

function applyThemeToDOM(id: string, list: ThemeItem[]) {
  const foundCustom = list.find((t) => t.id === id);
  if (foundCustom) {
    applyCustomColor(foundCustom.color);
    return foundCustom.id;
  }
  if (PRESET_THEMES.some((t) => t.id === id)) {
    clearCustomColor();
    document.documentElement.setAttribute("data-theme", id);
    return id;
  }
  clearCustomColor();
  document.documentElement.setAttribute("data-theme", "thuy");
  return "thuy";
}

export default function ThemeSwitcher() {
  const [themeId, setThemeId] = useState("thuy");
  const [customThemes, setCustomThemes] = useState<ThemeItem[]>([]);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#ec4899");
  const [open, setOpen] = useState(false);

  const syncToCloud = async (nextThemeId: string, nextList: ThemeItem[]) => {
    try {
      await supabase.auth.updateUser({
        data: {
          ar_biz_theme: nextThemeId,
          ar_biz_custom_themes: nextList,
        },
      });
    } catch {
      // Bo qua neu chua dang nhap hoac mat mang tam thoi
    }
  };

  useEffect(() => {
    // 1. Nap nhanh tu localStorage de khong bi chop mau khi tai trang
    let localList: ThemeItem[] = [];
    try {
      const raw = localStorage.getItem("ar-biz-custom-themes");
      if (raw) localList = JSON.parse(raw);
    } catch {
      localList = [];
    }
    const localId = localStorage.getItem("ar-biz-theme") || "thuy";
    setCustomThemes(localList);
    setThemeId(applyThemeToDOM(localId, localList));

    // 2. Dong bo tu tai khoan Supabase (uu tien du lieu cloud khi dang nhap o thiet bi moi)
    const loadFromAccount = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        const meta = data.user?.user_metadata;
        if (!meta) return;

        const cloudList: ThemeItem[] = Array.isArray(meta.ar_biz_custom_themes)
          ? meta.ar_biz_custom_themes
          : localList;
        const cloudId: string =
          typeof meta.ar_biz_theme === "string" ? meta.ar_biz_theme : localId;

        setCustomThemes(cloudList);
        const applied = applyThemeToDOM(cloudId, cloudList);
        setThemeId(applied);

        localStorage.setItem("ar-biz-custom-themes", JSON.stringify(cloudList));
        localStorage.setItem("ar-biz-theme", applied);
      } catch {
        // Giu nguyen local neu loi mang
      }
    };

    loadFromAccount();
  }, []);

  const allThemes = [...PRESET_THEMES, ...customThemes];
  const current = allThemes.find((t) => t.id === themeId) || PRESET_THEMES[2];

  const selectTheme = async (item: ThemeItem) => {
    setThemeId(item.id);
    localStorage.setItem("ar-biz-theme", item.id);
    applyThemeToDOM(item.id, customThemes);
    setOpen(false);
    await syncToCloud(item.id, customThemes);
  };

  const addCustomTheme = async () => {
    const hex = newColor.trim();
    if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return;
    const label = newName.trim() || `Màu ${hex}`;
    const item: ThemeItem = {
      id: `custom-${Date.now()}`,
      label,
      color: hex,
      custom: true,
    };
    const updated = [...customThemes, item];
    setCustomThemes(updated);
    localStorage.setItem("ar-biz-custom-themes", JSON.stringify(updated));
    setThemeId(item.id);
    localStorage.setItem("ar-biz-theme", item.id);
    applyCustomColor(item.color);
    setNewName("");
    setOpen(false);
    await syncToCloud(item.id, updated);
  };

  const deleteCustomTheme = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customThemes.filter((t) => t.id !== id);
    setCustomThemes(updated);
    localStorage.setItem("ar-biz-custom-themes", JSON.stringify(updated));
    const nextId = themeId === id ? "thuy" : themeId;
    setThemeId(nextId);
    localStorage.setItem("ar-biz-theme", nextId);
    applyThemeToDOM(nextId, updated);
    await syncToCloud(nextId, updated);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 shadow-sm transition-colors"
        title="Đổi màu giao diện (đồng bộ theo tài khoản)"
      >
        <span
          className="w-3.5 h-3.5 rounded-full border border-white shadow-sm"
          style={{ backgroundColor: current.color }}
        />
        <span className="hidden sm:inline max-w-[120px] truncate">{current.label}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 p-3 bg-white rounded-xl shadow-xl border border-slate-200 z-50">
          <div className="text-[11px] font-semibold text-slate-400 uppercase mb-2">
            Bộ màu có sẵn (12)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {PRESET_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTheme(t)}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                  themeId === t.id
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

          {customThemes.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-slate-100">
              <div className="text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
                Màu của bạn (đã đồng bộ)
              </div>
              <div className="space-y-1 max-h-28 overflow-y-auto">
                {customThemes.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => selectTheme(t)}
                    className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                      themeId === t.id
                        ? "bg-slate-100 font-semibold text-slate-900 ring-1 ring-slate-300"
                        : "hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: t.color }}
                      />
                      <span className="truncate">{t.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => deleteCustomTheme(t.id, e)}
                      className="text-slate-400 hover:text-red-500 px-1 text-xs font-bold"
                      title="Xóa màu này"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-3 pt-2.5 border-t border-slate-100">
            <div className="text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
              Tự thêm màu mới
            </div>
            <div className="flex items-center gap-1.5 mb-2">
              <input
                type="color"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                className="w-8 h-8 rounded cursor-pointer border border-slate-200 p-0.5 bg-white shrink-0"
                title="Chọn màu từ bảng màu"
              />
              <input
                type="text"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                placeholder="#ec4899"
                className="w-20 px-2 py-1 text-xs font-mono border border-slate-200 rounded-md text-slate-700 outline-none focus:border-slate-400"
              />
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Đặt tên màu..."
                className="flex-1 min-w-0 px-2 py-1 text-xs border border-slate-200 rounded-md text-slate-700 outline-none focus:border-slate-400"
              />
            </div>
            <button
              type="button"
              onClick={addCustomTheme}
              className="w-full py-1.5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(newColor) ? newColor : "#0f3a60" }}
            >
              + Thêm & Lưu theo tài khoản
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
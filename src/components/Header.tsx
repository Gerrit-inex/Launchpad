import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import LocaleSwitcher from "./LocaleSwitcher";
import TimezoneSelect from "./TimezoneSelect";

export default async function Header({ tz }: { tz: string }) {
  const t = await getTranslations("nav");
  const tTz = await getTranslations("tz");
  const tApp = await getTranslations("app");

  const items: { href: string; label: string }[] = [
    { href: "/", label: t("home") },
    { href: "/calendar", label: t("calendar") },
    { href: "/launches", label: t("launches") },
    { href: "/rockets", label: t("rockets") },
    { href: "/analysis", label: t("analysis") },
    { href: "/objects", label: t("objects") },
    { href: "/astronauts", label: t("astronauts") },
    { href: "/alerts", label: "🔔" },
    { href: "/admin", label: "⚙️" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-white">
          <span>🚀</span>
          <span>{tApp("title")}</span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1 text-sm">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              // /admin nicht vorladen — der Prefetch würde sonst den
              // Browser-Anmeldedialog auf jeder Seite auslösen
              prefetch={item.href === "/admin" ? false : undefined}
              className="rounded-md px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <TimezoneSelect current={tz} label={tTz("label")} />
          <LocaleSwitcher />
        </div>
      </div>
    </header>
  );
}

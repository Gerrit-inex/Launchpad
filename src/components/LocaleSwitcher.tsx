"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useParams, useSearchParams } from "next/navigation";
import { routing } from "@/i18n/routing";

export default function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const searchParams = useSearchParams();

  function switchTo(next: string) {
    const query = Object.fromEntries(searchParams.entries());
    router.replace(
      // @ts-expect-error dynamische Params werden 1:1 übernommen
      { pathname, params, query },
      { locale: next },
    );
  }

  return (
    <div className="flex overflow-hidden rounded-md border border-slate-700 text-xs font-semibold">
      {routing.locales.map((l) => (
        <button
          key={l}
          onClick={() => switchTo(l)}
          className={
            l === locale
              ? "bg-sky-600 px-2.5 py-1.5 text-white"
              : "bg-slate-900 px-2.5 py-1.5 text-slate-400 hover:text-slate-200"
          }
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

import { menuService } from "@/features/menu/services/menu.service";
import type { MenuCategory, MenuProduct } from "@/features/menu/types/menu.types";
import { formatCRC } from "@/features/sales/utils/format";

export const dynamic = "force-dynamic";

const CATEGORY_ORDER: MenuCategory[] = [
  "Desayunos y Comidas",
  "Bebidas Calientes",
  "Bebidas Frías",
];

export default async function PublicMenuPage() {
  let products: MenuProduct[] = [];
  let loadError = false;

  try {
    products = await menuService.listPublicMenu();
  } catch {
    loadError = true;
  }

  const grouped = CATEGORY_ORDER.map((category) => ({
    category,
    items: products.filter((p) => p.category === category),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="min-h-screen bg-[#F7FBF1] text-[#161D17]">
      <header className="border-b border-[#C0C9BB]/70 bg-[#00450D] text-white">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#91D78A]">
            Tacares, Grecia · Alajuela
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Antojitos Tribilín
          </h1>
          <p className="mt-2 text-sm text-[#DCEAD8]">
            Menú de la soda · Tel. 6175-8388
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-10">
        {loadError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            No pudimos cargar el menú en este momento. Intenta de nuevo en unos minutos.
          </div>
        ) : grouped.length === 0 ? (
          <div className="rounded-xl border border-[#C0C9BB] bg-white p-6 text-sm text-[#546356]">
            Aún no hay productos publicados en el menú.
          </div>
        ) : (
          grouped.map((group) => (
            <section key={group.category} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#C0C9BB]/70 pb-2">
                <h2 className="font-display text-xl font-bold text-[#00450D]">
                  {group.category}
                </h2>
                <span className="text-xs font-medium text-[#546356]">
                  {group.items.length} opciones
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {group.items.map((item) => (
                  <article
                    key={item.id}
                    className="flex gap-4 rounded-xl border border-[#C0C9BB]/70 bg-white p-3.5 shadow-sm"
                  >
                    {/* Recuadro reservado para imagen futura */}
                    <div
                      aria-hidden="true"
                      className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#C0C9BB] bg-[#F2F5EC] text-center text-[11px] font-medium text-[#546356]"
                    >
                      Sin imagen
                    </div>

                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        <h3 className="font-medium text-[#161D17] leading-snug">
                          {item.name}
                        </h3>
                        {item.description ? (
                          <p className="mt-1 text-xs text-[#546356] line-clamp-2">
                            {item.description}
                          </p>
                        ) : null}
                      </div>
                      <p className="font-mono-num mt-2 text-sm font-semibold text-[#00450D]">
                        {item.priceCRC !== null ? formatCRC(item.priceCRC) : "Precio por definir"}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}

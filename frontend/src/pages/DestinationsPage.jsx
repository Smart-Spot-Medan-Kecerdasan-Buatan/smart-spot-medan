import { useMemo, useState } from "react";

export default function DestinationsPage({
  destinations = [],
  loading = false,
  error = "",
  onNavigate,
  onSelectAsOrigin,
  onSelectAsDestination
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Semua");

  const categories = useMemo(() => {
    const set = new Set(destinations.map((d) => d.category).filter(Boolean));
    return ["Semua", ...Array.from(set)];
  }, [destinations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations.filter((item) => {
      const matchCat =
        categoryFilter === "Semua" || item.category === categoryFilter;
      const matchText =
        !q ||
        String(item.place_name || "")
          .toLowerCase()
          .includes(q) ||
        String(item.category || "")
          .toLowerCase()
          .includes(q);
      return matchCat && matchText;
    });
  }, [destinations, search, categoryFilter]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-lg font-bold">Daftar Destinasi Medan</h1>
            <p className="text-xs text-slate-500">
              Sumber data: <code>GET /api/destinations</code> (
              {destinations.length} lokasi)
            </p>
          </div>
          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              ← Peta & Rute (/)
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/destinations")}
              className="rounded-lg bg-[#1a73e8] px-3 py-1.5 text-sm font-medium text-white"
            >
              Tabel Destinasi
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama tempat..."
            className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1a73e8] focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  categoryFilter === cat
                    ? "bg-[#1a73e8] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Memuat data destinasi...
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Nama Tempat</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Latitude</th>
                  <th className="px-4 py-3">Longitude</th>
                  <th className="px-4 py-3">Harga (Rp)</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Ulasan</th>
                  <th className="px-4 py-3">Aksi Rute</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.place_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {item.place_id}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {item.place_name}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {Number(item.latitude).toFixed(4)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {Number(item.longitude).toFixed(4)}
                    </td>
                    <td className="px-4 py-3">
                      {Number(item.price) === 0
                        ? "Gratis"
                        : `Rp ${Number(item.price).toLocaleString("id-ID")}`}
                    </td>
                    <td className="px-4 py-3">⭐ {item.rating}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {Number(item.review_count || 0).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectAsOrigin(String(item.place_id));
                            onNavigate("/");
                          }}
                          className="rounded border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                        >
                          Set Awal
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectAsDestination(String(item.place_id));
                            onNavigate("/");
                          }}
                          className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                        >
                          Set Tujuan
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-8 text-center text-sm text-slate-500"
                    >
                      Tidak ada destinasi yang cocok dengan filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

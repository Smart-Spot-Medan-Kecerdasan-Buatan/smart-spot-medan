import { useMemo, useState } from "react";

const CATEGORIES = ["Semua", "Wisata", "Kuliner"];

function formatRupiah(value) {
  const amount = Number(value || 0);
  return amount === 0 ? "Gratis" : `Rp ${amount.toLocaleString("id-ID")}`;
}

export default function DestinationsPage({ destinations, loading, error, onNavigate, onSelectAsOrigin }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [selectedStartId, setSelectedStartId] = useState(null);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return destinations.filter((d) => {
      const matchCategory = category === "Semua" || d.category === category;
      const matchSearch = keyword === "" || d.place_name.toLowerCase().includes(keyword);
      return matchCategory && matchSearch;
    });
  }, [destinations, search, category]);

  const handleSetStart = (id) => {
    setSelectedStartId(id);
    onSelectAsOrigin(id);
  };

  return (
    <div className="relative min-h-screen bg-[#F1F5F9] font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-[#23360B] antialiased">
      <div
        className="pointer-events-none fixed inset-y-0 left-0 z-0 w-7 overflow-hidden opacity-[0.15]"
        aria-hidden="true"
      >
        <svg className="h-full w-7 text-[#588121]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="hl-pucuk-rebung-catalog" width="28" height="44" patternUnits="userSpaceOnUse">
              <path
                d="M2 0V44M6 4L22 22L6 40M6 12L15 22L6 32"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hl-pucuk-rebung-catalog)" />
        </svg>
      </div>

      <header className="relative z-10 w-full border-b border-[#23360B]/10 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4 sm:px-10">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="cursor-pointer text-lg font-extrabold tracking-tight text-[#23360B] transition-colors hover:text-[#588121]"
          >
            Smart-Spot Medan
          </button>
          <nav aria-label="Navigasi Halaman" className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="cursor-pointer rounded-lg border border-[#23360B]/15 bg-white px-4 py-2 text-xs font-semibold text-[#23360B] transition-colors hover:border-[#588121] hover:text-[#588121] sm:text-sm"
            >
              ← Peta &amp; Rekomendasi
            </button>
            <span
              aria-current="page"
              className="rounded-lg bg-[#588121] px-4 py-2 text-xs font-semibold text-white sm:text-sm"
            >
              Tabel Destinasi
            </span>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl space-y-6 px-6 py-10 sm:px-10">
        <div>
          <div className="flex items-center gap-2.5">
            <svg
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
              viewBox="0 0 14 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <polygon points="7,1 13,7 7,13 1,7" fill="#EDE08C" stroke="#588121" strokeWidth="1.25" />
              <circle cx="7" cy="7" r="1.5" fill="#588121" />
            </svg>
            <h1 className="text-2xl font-extrabold tracking-[-0.025em] text-[#23360B] sm:text-3xl">
              Daftar Destinasi Medan
            </h1>
          </div>
          <p className="mt-2 text-xs font-medium text-[#23360B]/70 sm:text-sm">
            Sumber data: GET /api/destinations ({destinations.length} lokasi)
          </p>
        </div>

        <section
          aria-label="Filter dan Pencarian Destinasi"
          className="flex flex-col justify-between gap-4 rounded-xl border border-[#23360B]/10 bg-white p-4 sm:flex-row sm:items-center sm:p-5"
        >
          <div className="relative w-full sm:max-w-xs">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#23360B]/45"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama tempat..."
              aria-label="Cari nama tempat"
              className="w-full rounded-lg border border-[#23360B]/15 bg-[#F1F5F9]/60 py-2.5 pr-4 pl-10 text-sm text-[#23360B] placeholder:text-[#23360B]/45 focus:border-[#588121] focus:bg-white focus:ring-2 focus:ring-[#AAD3BA]/50 focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="Kategori Destinasi"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#23360B]/10 bg-[#F1F5F9] p-1 sm:self-auto"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                onClick={() => setCategory(cat)}
                className={
                  category === cat
                    ? "cursor-pointer rounded-md bg-[#588121] px-4 py-1.5 text-xs font-semibold text-white transition-colors sm:text-sm"
                    : "cursor-pointer rounded-md px-4 py-1.5 text-xs font-semibold text-[#23360B]/75 transition-colors hover:text-[#23360B] sm:text-sm"
                }
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        <section
          aria-label="Tabel Daftar Destinasi"
          className="overflow-hidden rounded-xl border border-[#23360B]/10 bg-white"
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
              <span
                className="h-6 w-6 animate-spin rounded-full border-2 border-[#588121] border-t-transparent"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#23360B]">Memuat daftar destinasi dari API...</p>
            </div>
          ) : error ? (
            <div className="p-6">
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-red-800">Gagal mengambil data destinasi</p>
                  <p className="mt-0.5 text-xs text-red-700">{error}</p>
                </div>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="cursor-pointer self-start rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100/50 sm:self-auto"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-bold text-[#23360B]">Belum ada destinasi yang ditampilkan</p>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-[#23360B]/70 sm:text-sm">
                Tidak ditemukan data destinasi yang sesuai dengan kata kunci pencarian atau kategori yang dipilih.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#23360B]/10 bg-[#F1F5F9]/55 text-[11px] font-bold tracking-[0.06em] text-[#23360B]/65 uppercase">
                    <th className="py-3.5 pr-3 pl-6">ID</th>
                    <th className="px-3 py-3.5">Nama Tempat</th>
                    <th className="px-3 py-3.5">Kategori</th>
                    <th className="px-3 py-3.5">Harga</th>
                    <th className="px-3 py-3.5">Rating</th>
                    <th className="px-3 py-3.5">Ulasan</th>
                    <th className="px-3 py-3.5">Jam Buka</th>
                    <th className="px-3 py-3.5">Durasi Kunjungan</th>
                    <th className="py-3.5 pr-6 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#23360B]/10 text-sm">
                  {filtered.map((d) => {
                    const isStart = selectedStartId === d.place_id;
                    return (
                      <tr key={d.place_id} className="transition-colors hover:bg-[#F1F5F9]/45">
                        <td className="py-4 pr-3 pl-6 font-semibold whitespace-nowrap text-[#23360B]/70">
                          {d.place_id}
                        </td>
                        <td className="px-3 py-4">
                          <div className="font-semibold text-[#23360B]">{d.place_name}</div>
                          <div className="mt-0.5 text-xs text-[#23360B]/55">
                            {Number(d.latitude).toFixed(4)}, {Number(d.longitude).toFixed(4)}
                          </div>
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap">
                          <span
                            className={
                              d.category === "Wisata"
                                ? "inline-block rounded-md bg-[#AAD3BA]/45 px-2.5 py-1 text-xs font-semibold text-[#23360B]"
                                : "inline-block rounded-md bg-[#EDE08C]/65 px-2.5 py-1 text-xs font-semibold text-[#23360B]"
                            }
                          >
                            {d.category}
                          </span>
                        </td>
                        <td className="px-3 py-4 font-medium whitespace-nowrap text-[#23360B]">
                          {formatRupiah(d.price)}
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#23360B]">
                            <svg
                              className="h-3.5 w-3.5 text-[#588121]"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.96a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 00-.364 1.118l1.287 3.96c.3.921-.755 1.688-1.54 1.118l-3.368-2.448a1 1 0 00-1.175 0l-3.368 2.448c-.784.57-1.838-.197-1.539-1.118l1.287-3.96a1 1 0 00-.364-1.118L2.063 9.387c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.96z" />
                            </svg>
                            {Number(d.rating).toFixed(1).replace(".", ",")}
                          </span>
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap text-[#23360B]/75">
                          {Number(d.review_count || 0).toLocaleString("id-ID")}
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap text-[#23360B]/75">
                          {d.open_time && d.close_time ? `${d.open_time} – ${d.close_time}` : "-"}
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap text-[#23360B]/75">
                          {d.visit_duration ? `${d.visit_duration} menit` : "-"}
                        </td>
                        <td className="py-4 pr-6 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleSetStart(d.place_id)}
                            className={
                              isStart
                                ? "cursor-pointer rounded-lg border border-[#588121] bg-[#588121] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                                : "cursor-pointer rounded-lg border border-[#588121]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#588121] transition-colors hover:bg-[#588121] hover:text-white"
                            }
                          >
                            {isStart ? "Lokasi Awal" : "Set Awal"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="flex items-center justify-between px-1 text-xs font-medium text-[#23360B]/70 sm:text-sm">
          <p className="m-0">
            Menampilkan {filtered.length} dari {destinations.length} destinasi
          </p>
        </footer>
      </main>
    </div>
  );
}

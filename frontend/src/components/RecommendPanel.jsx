const ORIGIN_RADIUS_KM = 0.05;

const LABEL_CLASS = {
  "Sangat Direkomendasikan": "bg-[#AAD3BA]/40 text-[#436418]",
  Dipertimbangkan: "bg-[#EDE08C]/60 text-[#23360B]",
  "Tidak Direkomendasikan": "bg-red-100 text-red-800",
};

const INPUT_CLASS =
  "w-full rounded-lg border border-[#23360B]/15 bg-white px-3.5 py-2.5 text-sm text-[#23360B] placeholder:text-[#23360B]/40 focus:border-[#588121] focus:outline-none focus:ring-2 focus:ring-[#AAD3BA]/50 disabled:bg-slate-100";

function formatRupiah(value) {
  const amount = Number(value || 0);
  return amount === 0 ? "Gratis" : `Rp ${amount.toLocaleString("id-ID")}`;
}

function formatKm(value) {
  return `${Number(value || 0).toFixed(2)} km`;
}

function formatScore(value) {
  return Number(value ?? 0).toFixed(2);
}

function LabelBadge({ label }) {
  if (!label) return null;
  return (
    <span
      className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${
        LABEL_CLASS[label] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {label}
    </span>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-[#23360B]">{label}</span>
      {children}
    </label>
  );
}

function Metric({ label, value, highlight = false }) {
  return (
    <div
      className={
        highlight
          ? "rounded-xl border border-[#AAD3BA]/60 bg-[#AAD3BA]/20 p-3"
          : "rounded-xl border border-[#23360B]/10 bg-[#F1F5F9]/70 p-3"
      }
    >
      <p className="text-[11px] text-[#23360B]/70">{label}</p>
      <p className={`mt-0.5 text-base font-bold ${highlight ? "text-[#588121]" : "text-[#23360B]"}`}>{value}</p>
    </div>
  );
}

function SectionTitle({ children, accentClass = "bg-[#588121]" }) {
  return (
    <div className="mb-3.5 flex items-center gap-2">
      <span className={`h-4 w-1.5 rounded-full ${accentClass}`} aria-hidden="true" />
      <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#23360B]">{children}</h2>
    </div>
  );
}

export default function RecommendPanel({
  destinations,
  categories,
  loadingList,
  listError,
  form,
  formError,
  onFormChange,
  onSubmit,
  loading,
  error,
  originPlace,
  result,
  onNavigate,
}) {
  const route = result?.optimized_route ?? null;
  const stops = route?.route ?? [];
  const skipped = route?.skipped_due_constraints ?? [];
  const excluded = route?.excluded_at_origin ?? [];
  const ranking = result?.recommendations ?? [];
  const messages = [listError, formError, error].filter(Boolean);

  return (
    <aside
      aria-label="Panel Kontrol Smart-Spot Medan"
      className="absolute top-24 left-4 z-20 flex max-h-[calc(100vh-7rem)] w-[calc(100vw-2rem)] max-w-[26rem] flex-col overflow-hidden rounded-2xl border border-[#23360B]/10 bg-white font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-[#23360B] shadow-[0_16px_40px_-12px_rgba(35,54,11,0.25)] sm:left-6"
    >
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto bg-white p-6 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#23360B]/15 [&::-webkit-scrollbar-track]:bg-transparent">
        <header className="flex items-start justify-between gap-4 border-b bg-white border-[#23360B]/10 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <svg
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <polygon points="7,1 13,7 7,13 1,7" fill="#EDE08C" stroke="#588121" strokeWidth="1.25" />
                <circle cx="7" cy="7" r="1.5" fill="#588121" />
              </svg>
              <h1 className="text-lg leading-none font-extrabold tracking-tight text-[#23360B]">Smart-Spot Medan</h1>
            </div>
            <p className="text-xs leading-relaxed text-[#23360B]/70">
              Rekomendasi &amp; rute kunjungan berbasis Fuzzy Logic
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("/destinations")}
            className="shrink-0 cursor-pointer rounded-lg border border-[#23360B]/15 px-3 py-1.5 text-xs font-semibold text-[#23360B] transition-colors hover:border-[#588121] hover:text-[#588121]"
          >
            Tabel
          </button>
        </header>

        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Lokasi Awal">
            <select
              className={INPUT_CLASS}
              value={form.originId}
              disabled={loadingList || destinations.length === 0}
              onChange={(e) => onFormChange("originId", e.target.value)}
            >
              {loadingList ? (
                <option value="">Memuat lokasi...</option>
              ) : (
                destinations.map((d) => (
                  <option key={d.place_id} value={String(d.place_id)}>
                    {d.place_name} ({d.category})
                  </option>
                ))
              )}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-3.5">
            <Field label="Kategori">
              <select
                className={INPUT_CLASS}
                value={form.category}
                onChange={(e) => onFormChange("category", e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Jumlah Destinasi (Top-N)">
              <select
                className={INPUT_CLASS}
                value={form.topN}
                onChange={(e) => onFormChange("topN", Number(e.target.value))}
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} destinasi
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Maksimal Bujet Total (Rp)">
            <input
              type="number"
              min="0"
              step="1000"
              placeholder="Kosongkan = tanpa batas"
              className={INPUT_CLASS}
              value={form.maxBudget}
              onChange={(e) => onFormChange("maxBudget", e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3.5">
            <Field label="Jam Mulai (opsional)">
              <input
                type="time"
                className={INPUT_CLASS}
                value={form.startTime}
                onChange={(e) => onFormChange("startTime", e.target.value)}
              />
            </Field>

            <Field label="Waktu Tersedia (menit)">
              <input
                type="number"
                min="1"
                max="1440"
                placeholder="Mis. 180"
                className={INPUT_CLASS}
                value={form.availableMinutes}
                onChange={(e) => onFormChange("availableMinutes", e.target.value)}
              />
            </Field>
          </div>

          <button
            type="submit"
            disabled={loading || loadingList || destinations.length === 0}
            className="w-full cursor-pointer rounded-lg bg-[#588121] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#496c1b] focus:ring-2 focus:ring-[#588121]/40 focus:ring-offset-2 focus:outline-none disabled:opacity-50"
          >
            {loading ? "Menghitung..." : "Cari Rekomendasi & Rute"}
          </button>
        </form>

        <section aria-label="Area Hasil Rekomendasi" className="space-y-5 border-t border-[#23360B]/10 pt-5">
          {messages.map((message) => (
            <div
              key={message}
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-800"
            >
              {message}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 rounded-xl border border-[#AAD3BA] bg-[#AAD3BA]/20 p-5">
              <span
                className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#588121] border-t-transparent"
                aria-hidden="true"
              />
              <p className="text-xs font-semibold text-[#23360B]">Menghitung skor fuzzy dan menyusun rute...</p>
            </div>
          )}

          {!result && !loading && messages.length === 0 && (
            <div className="rounded-xl border border-[#23360B]/10 bg-[#F1F5F9]/70 p-5 text-center">
              <p className="text-xs leading-relaxed text-[#23360B]/70">
                Atur parameter lokasi, kategori, dan bujet di atas lalu tekan tombol untuk menampilkan rekomendasi rute.
              </p>
            </div>
          )}

          {result && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3">
                <Metric label="Kandidat lolos filter" value={result.total_candidates} />
                <Metric label="Waktu komputasi" value={`${result.execution_time_ms} ms`} />
                <Metric label="Total jarak rute" value={formatKm(route?.total_distance_km)} highlight />
                <Metric
                  label="Estimasi waktu"
                  value={`${Math.round(route?.total_estimated_time_minutes ?? 0)} menit`}
                />
                <Metric label="Estimasi biaya" value={formatRupiah(route?.total_estimated_cost)} />
                <Metric label="Destinasi di rute" value={stops.length} />
              </div>

              <div>
                <SectionTitle accentClass="bg-[#EDE08C]">Urutan Rute Optimal</SectionTitle>

                {originPlace && (
                  <div className="mb-3 flex items-center gap-3 rounded-xl bg-[#AAD3BA]/25 px-3 py-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1a73e8] text-xs font-bold text-white">
                      A
                    </span>
                    <div className="text-xs">
                      <div className="font-semibold text-[#23360B]">{originPlace.place_name}</div>
                      <div className="text-[#23360B]/60">Titik awal</div>
                    </div>
                  </div>
                )}

                {stops.length === 0 ? (
                  <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                    Tidak ada destinasi yang lolos kendala. Coba longgarkan bujet, jam mulai, atau waktu tersedia.
                  </p>
                ) : (
                  <ol className="relative m-0 list-none space-y-3 p-0">
                    <div aria-hidden="true" className="absolute top-3 bottom-3 left-[11px] w-[1.5px] bg-[#588121]" />
                    {stops.map((stop) => (
                      <li key={stop.place_id} className="relative">
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#588121] text-xs font-bold text-white">
                              {stop.visit_order}
                            </span>
                            <span className="truncate text-sm font-semibold text-[#23360B]">{stop.place_name}</span>
                          </div>
                          <LabelBadge label={stop.recommendation_label} />
                        </div>
                        <div className="mt-1 ml-9 grid grid-cols-2 gap-x-3 text-[11px] text-[#23360B]/70">
                          <span>
                            {stop.category} • skor {formatScore(stop.fuzzy_score)} • ⭐ {stop.rating}
                          </span>
                          <span>Harga: {formatRupiah(stop.price)}</span>
                          <span>Jarak kaki: {formatKm(stop.leg_distance_km)}</span>
                          <span>
                            Tiba: {stop.arrival_time ?? "-"} • Kunjungan: {stop.visit_duration ?? 0} mnt
                          </span>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                {route?.remaining_budget != null && (
                  <p className="mt-3 text-xs text-[#23360B]/60">Sisa bujet: {formatRupiah(route.remaining_budget)}</p>
                )}
                {route?.remaining_minutes != null && (
                  <p className="text-xs text-[#23360B]/60">Sisa waktu: {Math.round(route.remaining_minutes)} menit</p>
                )}
                {excluded.length > 0 && (
                  <p className="mt-2 text-xs text-[#23360B]/60">
                    Dikeluarkan dari rute (sudah di titik awal): {excluded.map((d) => d.place_name).join(", ")}
                  </p>
                )}
                {skipped.length > 0 && (
                  <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                    <strong>Dilewati karena kendala:</strong>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {skipped.map((item) => (
                        <li key={item.place_id}>
                          {item.place_name}: {item.skip_reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div>
                <SectionTitle>Peringkat Rekomendasi ({ranking.length})</SectionTitle>
                <ul className="m-0 max-h-80 list-none space-y-2.5 overflow-y-auto p-0 pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#23360B]/15 [&::-webkit-scrollbar-track]:bg-transparent">
                  {ranking.map((item) => {
                    const isOrigin = item.distance_from_origin_km <= ORIGIN_RADIUS_KM;
                    return (
                      <li
                        key={item.place_id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#23360B]/10 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="shrink-0 text-xs font-extrabold text-[#588121]">#{item.rank}</span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#23360B]">
                              {item.place_name}
                              {isOrigin && (
                                <span className="ml-1 text-xs font-medium text-[#1a73e8]">(titik awal)</span>
                              )}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#23360B]/70">
                              {item.category} · {formatKm(item.distance_from_origin_km)} · {formatRupiah(item.price)}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-xs font-bold text-[#588121]">Skor {formatScore(item.fuzzy_score)}</p>
                          <div className="mt-1">
                            <LabelBadge label={item.recommendation_label} />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}

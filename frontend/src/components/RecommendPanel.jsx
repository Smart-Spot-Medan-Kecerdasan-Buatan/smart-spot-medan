const ORIGIN_RADIUS_KM = 0.05;

const LABEL_CLASS = {
  "Sangat Direkomendasikan": "bg-emerald-100 text-emerald-800",
  Dipertimbangkan: "bg-amber-100 text-amber-800",
  "Tidak Direkomendasikan": "bg-red-100 text-red-800"
};

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1a73e8] focus:outline-none disabled:bg-slate-100";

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
      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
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
      <span className="mb-1 block text-xs font-semibold text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-2.5">
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className="text-sm font-bold text-slate-900">{value}</div>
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
  onNavigate
}) {
  const route = result?.optimized_route ?? null;
  const stops = route?.route ?? [];
  const skipped = route?.skipped_due_constraints ?? [];
  const excluded = route?.excluded_at_origin ?? [];
  const ranking = result?.recommendations ?? [];
  const messages = [listError, formError, error].filter(Boolean);

  return (
    <aside className="absolute top-4 left-4 z-10 flex max-h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-4">
        <div>
          <h1 className="text-base font-bold text-slate-900">
            Smart-Spot Medan
          </h1>
          <p className="text-xs text-slate-500">
            Rekomendasi & rute kunjungan berbasis Fuzzy Logic
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("/destinations")}
          className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
        >
          Tabel
        </button>
      </div>

      <div className="space-y-4 overflow-y-auto p-4">
        <form onSubmit={onSubmit} className="space-y-3">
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

          <div className="grid grid-cols-2 gap-3">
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
                    {n}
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

          <div className="grid grid-cols-2 gap-3">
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
                onChange={(e) =>
                  onFormChange("availableMinutes", e.target.value)
                }
              />
            </Field>
          </div>

          <button
            type="submit"
            disabled={loading || loadingList || destinations.length === 0}
            className="w-full rounded-xl bg-[#1a73e8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1765cc] disabled:opacity-50"
          >
            {loading ? "Menghitung..." : "Cari Rekomendasi & Rute"}
          </button>
        </form>

        {messages.map((message) => (
          <div
            key={message}
            className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {message}
          </div>
        ))}

        {loading && (
          <div className="text-xs font-medium text-[#1a73e8]">
            Menghitung skor fuzzy dan menyusun rute...
          </div>
        )}

        {!result && !loading && (
          <p className="text-xs text-slate-500">
            Pilih lokasi awal, atur filter, lalu tekan "Cari Rekomendasi &
            Rute".
          </p>
        )}

        {result && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Metric
                label="Kandidat lolos filter"
                value={result.total_candidates}
              />
              <Metric
                label="Waktu komputasi"
                value={`${result.execution_time_ms} ms`}
              />
              <Metric
                label="Total jarak rute"
                value={formatKm(route?.total_distance_km)}
              />
              <Metric
                label="Estimasi waktu"
                value={`${Math.round(route?.total_estimated_time_minutes ?? 0)} menit`}
              />
              <Metric
                label="Estimasi biaya"
                value={formatRupiah(route?.total_estimated_cost)}
              />
              <Metric label="Destinasi di rute" value={stops.length} />
            </div>

            <section>
              <h2 className="mb-2 text-sm font-bold text-slate-900">
                Urutan Rute Optimal
              </h2>

              {originPlace && (
                <div className="mb-2 flex items-center gap-3 rounded-xl bg-blue-50 p-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1a73e8] text-xs font-bold text-white">
                    A
                  </span>
                  <div className="text-xs">
                    <div className="font-semibold text-slate-900">
                      {originPlace.place_name}
                    </div>
                    <div className="text-slate-500">Titik awal</div>
                  </div>
                </div>
              )}

              {stops.length === 0 ? (
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  Tidak ada destinasi yang lolos kendala. Coba longgarkan bujet,
                  jam mulai, atau waktu tersedia.
                </p>
              ) : (
                <ol className="space-y-2">
                  {stops.map((stop) => (
                    <li
                      key={stop.place_id}
                      className="rounded-xl border border-slate-200 p-3"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                          {stop.visit_order}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {stop.place_name}
                            </span>
                            <LabelBadge label={stop.recommendation_label} />
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {stop.category} • skor{" "}
                            {formatScore(stop.fuzzy_score)} • ⭐ {stop.rating}
                          </div>
                          <div className="mt-1 grid grid-cols-2 gap-x-3 text-xs text-slate-600">
                            <span>Harga: {formatRupiah(stop.price)}</span>
                            <span>
                              Jarak kaki: {formatKm(stop.leg_distance_km)}
                            </span>
                            <span>Tiba: {stop.arrival_time ?? "-"}</span>
                            <span>
                              Kunjungan: {stop.visit_duration ?? 0} mnt
                            </span>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              {route?.remaining_budget != null && (
                <p className="mt-2 text-xs text-slate-500">
                  Sisa bujet: {formatRupiah(route.remaining_budget)}
                </p>
              )}
              {route?.remaining_minutes != null && (
                <p className="text-xs text-slate-500">
                  Sisa waktu: {Math.round(route.remaining_minutes)} menit
                </p>
              )}
              {excluded.length > 0 && (
                <p className="mt-2 text-xs text-slate-500">
                  Dikeluarkan dari rute (sudah di titik awal):{" "}
                  {excluded.map((d) => d.place_name).join(", ")}
                </p>
              )}
              {skipped.length > 0 && (
                <div className="mt-2 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-900">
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
            </section>

            <section>
              <h2 className="mb-2 text-sm font-bold text-slate-900">
                Peringkat Rekomendasi ({ranking.length})
              </h2>
              <ol className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {ranking.map((item) => {
                  const isOrigin =
                    item.distance_from_origin_km <= ORIGIN_RADIUS_KM;
                  return (
                    <li
                      key={item.place_id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-slate-500">
                          #{item.rank}
                        </span>{" "}
                        <span className="font-semibold text-slate-900">
                          {item.place_name}
                        </span>
                        {isOrigin && (
                          <span className="ml-1 text-blue-700">
                            (titik awal)
                          </span>
                        )}
                        <div className="text-slate-500">
                          {item.category} •{" "}
                          {formatKm(item.distance_from_origin_km)} •{" "}
                          {formatRupiah(item.price)}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-bold text-slate-900">
                          {formatScore(item.fuzzy_score)}
                        </div>
                        <LabelBadge label={item.recommendation_label} />
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </>
        )}
      </div>
    </aside>
  );
}

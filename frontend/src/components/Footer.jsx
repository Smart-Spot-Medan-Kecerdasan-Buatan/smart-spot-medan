const TEAM = [
  { name: "Arie Ardinata Kusuma", nim: "251401046", role: "System Architect & Backend AI" },
  { name: "Tora Eleazar Tarigan", nim: "251401037", role: "Knowledge Engineer & Data Curator" },
  { name: "M. Axel Daffa Ramadhan", nim: "251401061", role: "Frontend Developer & UI/UX" },
  { name: "Yuvensius Motifasi Daeli", nim: "251401025", role: "QA Tester & Technical Writer" },
];

export default function Footer() {
  return (
    <footer className="relative bg-[#23360B] font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10 sm:px-10">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm space-y-3">
            <div className="flex items-center gap-2.5">
              <svg
                aria-hidden="true"
                className="h-4 w-4 shrink-0"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <polygon
                  points="7,1 13,7 7,13 1,7"
                  fill="#EDE08C"
                  stroke="#AAD3BA"
                  strokeWidth="1.25"
                />
                <circle cx="7" cy="7" r="1.5" fill="#AAD3BA" />
              </svg>
              <p className="text-lg font-extrabold tracking-tight">
                Smart-Spot Medan
              </p>
            </div>
            <p className="text-sm leading-relaxed text-white/70">
              Rekomendasi dan rute kunjungan wisata &amp; kuliner Medan berbasis
              Fuzzy Logic Mamdani dan Nearest Neighbor.
            </p>
            <p className="text-xs font-semibold tracking-[0.08em] text-[#AAD3BA] uppercase">
              Proyek Mata Kuliah Kecerdasan Buatan — S1 Ilmu Komputer, Universitas Sumatera Utara
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-bold tracking-[0.08em] text-white/60 uppercase">
              Dibuat oleh
            </p>
            <ul className="grid grid-cols-2 gap-x-10 gap-y-3">
              {TEAM.map((member) => (
                <li key={member.name}>
                  <p className="text-sm font-bold">{member.name}</p>
                  <p className="text-xs text-white/60">
                    {member.nim} · {member.role}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-5 text-xs text-white/60 sm:flex-row sm:items-center">
          <p>© 2026 Tim Smart-Spot Medan. Dibuat untuk keperluan akademik.</p>
          <a
            href="https://github.com/Smart-Spot-Medan-Kecerdasan-Buatan/smart-spot-medan"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 font-semibold text-[#AAD3BA] transition-colors hover:text-[#EDE08C]"
          >
            GitHub — smart-spot-medan ↗
          </a>
        </div>
      </div>
    </footer>
  );
}

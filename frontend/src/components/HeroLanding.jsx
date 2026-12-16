import "./HeroLanding.css";

const PHOTO_URL = "/istana-maimun.jpg";

const STOPS = ["Merdeka Walk", "Gedung London Sumatra", "Kuil Shri Mariamman", "Taman Ahmad Yani", "Istana Maimun"];

export default function HeroLanding({ onNavigate, targetId = "interactive-map" }) {
  const scrollToProgram = () => {
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="hero-smart-spot" aria-label="Smart-Spot Medan Hero" className="hl-hero">
      <div className="hl-surface">
        <div className="hl-strip" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="hl-pucuk-rebung-strip" width="28" height="44" patternUnits="userSpaceOnUse">
                <path
                  d="M2 0V44M6 4L22 22L6 40M6 12L15 22L6 32"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#hl-pucuk-rebung-strip)" />
          </svg>
        </div>

        <header className="hl-header">
          <a href="#hero-smart-spot" className="hl-wordmark">
            Smart-Spot Medan
          </a>
          <button type="button" className="hl-nav-link" onClick={() => onNavigate?.("/destinations")}>
            Lihat Destinasi
          </button>
        </header>

        <div className="hl-body">
          <div className="hl-left">
            <svg
              aria-hidden="true"
              className="hl-watermark"
              viewBox="0 0 200 200"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M100 14L176 178H24L100 14ZM100 48L152 162H48L100 48ZM100 84L128 146H72L100 84Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>

            <div className="hl-eyebrow">
              <svg aria-hidden="true" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                <polygon points="7,1 13,7 7,13 1,7" fill="#EDE08C" stroke="#588121" strokeWidth="1.25" />
                <circle cx="7" cy="7" r="1.6" fill="#588121" />
              </svg>
              <p>Proyek Kecerdasan Buatan — USU</p>
            </div>

            <h1 className="hl-headline">
              Satu rute, semua spot <span className="hl-headline-accent">terbaik</span> Medan.
            </h1>

            <p className="hl-desc">
              Smart-Spot Medan menilai 40 destinasi wisata dan kuliner berdasarkan jarak, harga, dan rating dengan Fuzzy
              Logic, lalu menyusunnya jadi rute kunjungan yang efisien.
            </p>

            <div className="hl-cta-row">
              <button type="button" className="hl-cta" onClick={scrollToProgram}>
                <span>Mulai Eksplorasi Rute</span>
                <span aria-hidden="true">↓</span>
              </button>
            </div>

            <p className="hl-stats">40 destinasi · 27 aturan fuzzy · rute multi-stop otomatis</p>
          </div>

          <div className="hl-right">
            <div className="hl-mint-tint" aria-hidden="true" />
            <div className="hl-photo-wrap">
              <div className="hl-photo">
                <img src={PHOTO_URL} alt="Istana Maimun Medan" />
              </div>

              <div className="hl-route-card">
                <h2>Rute rekomendasi hari ini</h2>
                <ol className="hl-stops">
                  <div className="hl-stops-line" aria-hidden="true" />
                  {STOPS.map((name, i) => (
                    <li key={name} className="hl-stop">
                      <span className="hl-stop-num">{i + 1}</span>
                      <span className="hl-stop-name">{name}</span>
                      <span className="hl-stop-dot" aria-hidden="true" />
                    </li>
                  ))}
                </ol>
                <div className="hl-route-footer">3,31 km · Rp60.000 · Skor 85,91</div>
                <div className="hl-songket" aria-hidden="true">
                  <svg xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <pattern id="hl-songket-diamonds" width="10" height="6" patternUnits="userSpaceOnUse">
                        <polygon points="5,0.5 9,3 5,5.5 1,3" fill="currentColor" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#hl-songket-diamonds)" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="hl-ink-divider" aria-hidden="true">
          <svg viewBox="0 0 1440 76" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M0 0 H1440 V14
               C1405 16, 1384 28, 1352 24 C1326 21, 1318 11, 1288 15
               C1254 19, 1242 39, 1206 34 C1176 30, 1170 14, 1134 18
               C1104 21, 1084 44, 1046 37 C1018 32, 1012 12, 976 16
               C940 20, 926 31, 892 27 C862 24, 846 11, 812 17
               C776 23, 762 46, 722 39 C692 34, 682 14, 646 18
               C614 22, 598 35, 566 30 C538 26, 524 10, 488 16
               C452 22, 434 45, 396 36 C368 29, 358 13, 324 17
               C292 21, 276 34, 244 28 C214 22, 200 11, 166 18
               C132 25, 114 43, 76 35 C48 29, 26 17, 0 21 Z"
              fill="#FFFFFF"
            />
            <path d="M44 37 C86 42, 124 38, 162 44 C118 46, 74 44, 38 40 Z" fill="#FFFFFF" />
            <path d="M236 30 C286 38, 334 33, 382 41 C330 42, 278 40, 226 34 Z" fill="#FFFFFF" />
            <path d="M412 39 C466 47, 514 40, 558 46 C508 49, 456 47, 404 43 Z" fill="#FFFFFF" />
            <path d="M684 36 C738 45, 792 39, 846 47 C790 48, 736 46, 678 41 Z" fill="#FFFFFF" />
            <path d="M998 34 C1054 43, 1110 38, 1164 46 C1106 47, 1050 45, 990 39 Z" fill="#FFFFFF" />
            <path d="M1218 35 C1268 43, 1322 37, 1372 44 C1318 46, 1264 44, 1210 39 Z" fill="#FFFFFF" />
            <circle cx="118" cy="52" r="2.3" fill="#FFFFFF" />
            <circle cx="131" cy="56" r="1.3" fill="#FFFFFF" />
            <path d="M312 46 C318 45, 323 49, 319 52 C314 53, 309 49, 312 46 Z" fill="#FFFFFF" />
            <circle cx="514" cy="54" r="2.0" fill="#FFFFFF" />
            <circle cx="628" cy="48" r="1.5" fill="#FFFFFF" />
            <path d="M874 47 C881 46, 885 50, 880 53 C875 54, 871 50, 874 47 Z" fill="#FFFFFF" />
            <circle cx="1062" cy="53" r="2.2" fill="#FFFFFF" />
            <circle cx="1194" cy="49" r="1.4" fill="#FFFFFF" />
            <circle cx="1386" cy="48" r="2.1" fill="#FFFFFF" />
          </svg>
        </div>
      </div>
    </section>
  );
}

import { ArrowRight, Compass, Sparkles } from "lucide-react";
import AdventureLogo from "./AdventureLogo.jsx";

export default function RoleChooser() {
  return (
    <main className="portal-page role-chooser-page">
      <header className="portal-header">
        <AdventureLogo />
        <div><strong>Kembara Pintar</strong><span className="portal-kicker">Ruang belajar percuma</span></div>
        <span className="portal-status"><Compass size={15} /> Jom mula!</span>
      </header>
      <section className="portal-content">
        <div className="portal-intro">
          <span className="portal-eyebrow"><Sparkles size={15} /> Belajar tanpa halangan</span>
          <h1>Pilih apa yang mahu dimainkan</h1>
          <p>Semua topik, tahap dan permainan tersedia terus dalam satu ruang. Simpan profil dan kemajuan pada peranti ini.</p>
        </div>
        <a className="role-card role-card-coral free-play-card" href="/murid">
          <span className="role-card-copy"><strong>Mula belajar</strong><span>Start learning</span></span>
          <span className="role-card-action" aria-hidden="true"><ArrowRight size={22} /></span>
        </a>
        <p className="portal-note"><Sparkles size={15} /> Tiada akaun, kod kelas, langganan atau pembayaran diperlukan.</p>
      </section>
    </main>
  );
}

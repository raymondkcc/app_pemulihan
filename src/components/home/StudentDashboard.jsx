import { BookOpen, Calculator, Gamepad2, LogOut, Sparkles, UserRound } from "lucide-react";
import { AVATARS } from "../../data/appAssets.js";
import { getActiveStudent, logoutStudent } from "../../utils/kembaraStore.js";
import AdventureLogo from "./AdventureLogo.jsx";

const subjects = [
  { href: "/murid/bahasa-melayu", title: "Bahasa Melayu", text: "Huruf, vokal, suku kata, perkataan dan bacaan", Icon: BookOpen, className: "dashboard-subject-bm" },
  { href: "/murid/matematik", title: "Matematik", text: "Tambah, tolak, darab, bahagi dan permainan kira", Icon: Calculator, className: "dashboard-subject-math" }
];

export default function StudentDashboard() {
  const profile = getActiveStudent();
  const avatar = AVATARS.find((item) => item.id === profile.avatarId) || AVATARS[0];

  function exit() {
    logoutStudent();
    window.location.href = "/";
  }

  return (
    <main className="dashboard-page learning-dashboard-page">
      <header className="dashboard-header">
        <a className="dashboard-brand" href="/"><AdventureLogo /><strong>Kembara Pintar</strong></a>
        <div className="dashboard-actions">
          <a href="/murid" title="Tukar pemain">
            <span className={`avatar avatar-small avatar-${avatar.color}`}><img src={avatar.image} alt="" onError={(event) => { event.currentTarget.hidden = true; }} /><span>{avatar.mark}</span></span>
            <span>{profile.nickname}</span><UserRound size={16} />
          </a>
          <button className="exit-link" type="button" onClick={exit}><LogOut size={16} /><span>Keluar</span></button>
        </div>
      </header>
      <section className="dashboard-content">
        <div className="portal-intro dashboard-intro">
          <span className="portal-eyebrow"><Sparkles size={15} /> Ruang belajar percuma</span>
          <h1>Jom pilih pengembaraan</h1>
          <p>Pilih mana-mana subjek dan terus buka topik atau tahap yang anda mahu.</p>
        </div>
        <nav className="dashboard-subject-grid" aria-label="Subjek">
          {subjects.map(({ href, title, text, Icon, className }) => <a className={`dashboard-subject-card ${className}`} href={href} key={href}><span className="dashboard-subject-icon"><Icon size={26} /></span><span><strong>{title}</strong><small>{text}</small></span><span aria-hidden="true">→</span></a>)}
        </nav>
        <a className="dashboard-quick-play" href="/mosquito-splat?game=mosquito"><Gamepad2 size={21} /><span><strong>Permainan kira pantas</strong><small>Terus main Hempaplah Nyamuk</small></span><span aria-hidden="true">→</span></a>
      </section>
    </main>
  );
}

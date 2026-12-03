import { useEffect } from "react";
import AdditionRegroupGame from "./games/additionRegroup/AdditionRegroupGame.jsx";
import KvSoundPondGame from "./games/kvSoundPond/KvSoundPondGame.jsx";
import MinusRegroupGame from "./games/minusRegroup/MinusRegroupGame.jsx";
import MosquitoSplatGame from "./games/mosquitoSplat/MosquitoSplatGame.jsx";
import MultiplicationZombieGame from "./games/multiplicationZombie/MultiplicationZombieGame.jsx";
import RoleChooser from "./components/home/RoleChooser.jsx";
import StudentDashboard from "./components/home/StudentDashboard.jsx";
import StudentEntry from "./components/home/StudentEntry.jsx";
import BahasaMelayuHub from "./components/bm/BahasaMelayuHub.jsx";
import MathHub from "./components/math/MathHub.jsx";
import KVKGame from "./components/kvk/KVKGame.jsx";
import { isInteractiveTarget, playInterfaceClick } from "./utils/interfaceAudio.js";
import "./styles.css";

function useInterfaceClickSound() {
  useEffect(() => {
    const handleDocumentActivation = (event) => {
      const control = isInteractiveTarget(event.target);
      if (!control || control.disabled || control.getAttribute("aria-disabled") === "true") return;
      if (control.closest("[data-silent-interface]")) return;
      if (event.type === "keydown" && event.key !== "Enter" && event.key !== " ") return;
      playInterfaceClick();
    };
    document.addEventListener("pointerdown", handleDocumentActivation, true);
    document.addEventListener("keydown", handleDocumentActivation, true);
    return () => {
      document.removeEventListener("pointerdown", handleDocumentActivation, true);
      document.removeEventListener("keydown", handleDocumentActivation, true);
    };
  }, []);
}

function Redirect({ to }) {
  useEffect(() => { window.location.replace(to); }, [to]);
  return null;
}

function RouteView() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(window.location.search);
  const backHref = "/murid/matematik/aktiviti";

  if (path === "/") return <RoleChooser />;
  if (path === "/murid") return <StudentEntry />;
  if (["/cikgu", "/akaun", "/admin", "/demo/student", "/demo/teacher", "/murid/demo-tamat", "/cikgu/mengajar", "/cikgu/panduan", "/cikgu/bahasa-melayu", "/cikgu/matematik"].includes(path)) {
    return <Redirect to="/murid/ruang" />;
  }
  if (path === "/murid/ruang") return <StudentDashboard />;

  if (path === "/murid/bahasa-melayu") {
    return <BahasaMelayuHub
      initialCategory={params.get("category")}
      initialActivity={params.get("activity")}
      teachingMode={false}
      onBack={() => { window.location.href = "/murid/ruang"; }}
      onComingSoon={() => {}}
      notice=""
    />;
  }

  if (path === "/murid/matematik" || path === "/murid/matematik/aktiviti") {
    return <MathHub onBack={() => { window.location.href = "/murid/ruang"; }} />;
  }

  if (path === "/kvk") return <KVKGame backHref="/murid/bahasa-melayu?category=suku-kata" />;
  if (path === "/kv-sound-pond") return <KvSoundPondGame backHref="/murid/bahasa-melayu?category=suku-kata" />;
  if (path === "/addition-regroup") return <AdditionRegroupGame backHref={backHref} />;
  if (path === "/minus-regroup") return <MinusRegroupGame backHref={backHref} />;

  if (path === "/zombie-defense" || path === "/multiplication-zombie") {
    return <MultiplicationZombieGame
      initialMode="teacher"
      initialOperation={params.get("op") || "darab"}
      assessmentMode={params.get("assessment") === "1"}
      backHref={backHref}
    />;
  }

  if (path === "/mosquito-splat") {
    return <MosquitoSplatGame initialMode="teacher" initialOp={params.get("op")} backHref={backHref} />;
  }

  return <Redirect to="/" />;
}

export default function App() {
  useInterfaceClickSound();
  return <RouteView />;
}

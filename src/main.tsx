import React, {
  Component,
  Suspense,
  lazy,
  useState,
  useEffect,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { scenes, descriptions, cast, num, lengths, progress } from "./story";
import "@fontsource/cinzel/latin-800.css";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
gsap.registerPlugin(ScrollTrigger);
const Stage = lazy(() => import("./Stage"));
class Boundary extends Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    document.documentElement.dataset.scene = "fallback";
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function Clock() {
  const [now, set] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const t = Math.ceil((new Date(2026, 11, 18).getTime() - now) / 1000);
  return t <= 0 ? (
    <p>Doomsday has arrived.</p>
  ) : (
    <div className="clock">
      {[
        Math.floor(t / 86400),
        Math.floor(t / 3600) % 24,
        Math.floor(t / 60) % 60,
        t % 60,
      ].map((v, i) => (
        <div key={i}>
          <b>{String(v).padStart(2, "0")}</b>
          <small>{["Days", "Hours", "Minutes", "Seconds"][i]}</small>
        </div>
      ))}
    </div>
  );
}
function App() {
  const [chapter, setChapter] = useState(0),
    [person, setPerson] = useState(0),
    [sound, setSound] = useState(false),
    [menu, setMenu] = useState(false),
    [reduced, setReduced] = useState(
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const audio = useRef<AudioContext | null>(null),
    scroll = useRef<Lenis | null>(null),
    dialog = useRef<HTMLDialogElement>(null),
    tone = useRef<OscillatorNode | null>(null);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(q.matches);
    q.addEventListener("change", change);
    return () => q.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("section"),
    );
    const update = () => {
      let p = 0;
      for (let i = 0; i < sections.length; i++) {
        const r = sections[i].getBoundingClientRect();
        if (r.top <= 1) p = i + Math.max(0, Math.min(0.999, -r.top / r.height));
      }
      progress.value = p;
      setChapter(Math.floor(p));
      document.documentElement.style.setProperty(
        "--arrival",
        String(Math.max(0, 1 - p * 1.5)),
      );
    };
    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: update,
      onRefresh: update,
    });
    const l =
      !reduced && matchMedia("(pointer:fine)").matches
        ? new Lenis({ duration: 0.85 })
        : null;
    scroll.current = l;
    l?.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => l?.raf(t * 1000);
    gsap.ticker.add(tick);
    update();
    window.addEventListener("scroll", update, { passive: true });
    const ctx = gsap.context(() => {
      if (!reduced)
        gsap.from(".opening > *", {
          y: 18,
          opacity: 0,
          stagger: 0.09,
          duration: 0.8,
          ease: "power2.out",
          clearProps: "all",
        });
    });
    return () => {
      ctx.revert();
      trigger.kill();
      l?.destroy();
      gsap.ticker.remove(tick);
      window.removeEventListener("scroll", update);
    };
  }, [reduced]);
  useEffect(() => {
    if (tone.current && audio.current)
      tone.current.frequency.setTargetAtTime(
        [55, 46, 65, 73, 41, 55][chapter],
        audio.current.currentTime,
        0.5,
      );
  }, [chapter]);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (
      chapter !== 3 ||
      reduced ||
      !matchMedia("(hover:hover) and (pointer:fine)").matches
    )
      return;
    const move = (e: PointerEvent) => {
      const layer = document.querySelector<HTMLElement>(".scene3");
      layer?.style.setProperty(
        "--tilt",
        String((e.clientX / innerWidth - 0.5) * 2.4) + "deg",
      );
      layer?.style.setProperty(
        "--shift",
        String((e.clientY / innerHeight - 0.5) * 6) + "px",
      );
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [chapter, reduced]);
  const jump = (i: number) => {
    dialog.current?.close();
    const node = document.getElementById("ch" + i)!;
    if (scroll.current)
      scroll.current.scrollTo(node, { duration: 0.85, force: true });
    else node.scrollIntoView({ behavior: "instant" });
  };
  const toggleSound = async () => {
    if (sound) {
      await audio.current?.suspend();
      setSound(false);
      return;
    }
    if (!audio.current) {
      const a = new AudioContext();
      audio.current = a;
      const g = a.createGain();
      g.gain.value = 0.05;
      g.connect(a.destination);
      [55, 82.4].forEach((f, i) => {
        const o = a.createOscillator();
        o.frequency.value = f;
        o.type = "sine";
        o.connect(g);
        o.start();
        if (!i) tone.current = o;
      });
    }
    await audio.current.resume();
    setSound(true);
  };
  return (
    <>
      <div
        key={chapter === 3 ? "portrait" + person : "stage"}
        className={"poster scene" + chapter}
        style={
          chapter === 3
            ? { backgroundImage: "url(" + import.meta.env.BASE_URL + "art/cast" + person + ".webp)" }
            : undefined
        }
        aria-hidden="true"
      />
      <Boundary>
        <Suspense fallback={null}>
          <Stage chapter={chapter} reduced={reduced} person={person} />
        </Suspense>
      </Boundary>
      <div className="wash" />
      <header>
        <a
          href="#ch0"
          onClick={(e) => {
            e.preventDefault();
            jump(0);
          }}
          className="brand"
        >
          <img src={import.meta.env.BASE_URL + "mark.svg"} alt="" />
          <span>
            THE RISE OF DOOM<small>CINEMATIC FAN EXPERIENCE</small>
          </span>
        </a>
        <div className="tools">
          <button aria-pressed={sound} onClick={toggleSound}>
            <span aria-hidden="true" className="wave">
              ▂▅▇▃▆
            </span>{" "}
            SOUND {sound ? "ON" : "OFF"}
          </button>
          <i />
          <button
            aria-expanded={menu}
            onClick={() => {
              dialog.current?.showModal();
              setMenu(true);
              scroll.current?.stop();
            }}
          >
            CHAPTERS{" "}
            <span aria-hidden="true" className="hamb">
              ☰
            </span>
          </button>
        </div>
      </header>
      <main>
        {scenes.map((name, i) => (
          <section
            id={"ch" + i}
            key={name}
            style={{ height: (reduced ? 1 : lengths[i]) * 100 + "svh" }}
            aria-labelledby={"title" + i}
          >
            <div className="frame">
              <div className={"copy " + (i === 0 ? "opening" : "other")}>
                <div className="eyebrow">
                  <em /> CHAPTER {num(i)} <span>/</span>{" "}
                  {i === 0 ? "THE AWAKENING" : "THE RISE OF DOOM"}
                </div>
                {i === 0 ? (
                  <>
                    <h1 id="title0">
                      <span>AVENGERS</span>
                      <strong>DOOMSDAY</strong>
                    </h1>
                    <h2 className="subtitle">The Rise of Doom</h2>
                  </>
                ) : (
                  <h2 className="chapterTitle" id={"title" + i}>
                    {name}
                  </h2>
                )}
                <p>{descriptions[i]}</p>
                {i === 0 ? (
                  <a
                    className="cta"
                    href="#ch1"
                    onClick={(e) => {
                      e.preventDefault();
                      jump(1);
                    }}
                  >
                    <b aria-hidden="true">▶</b> ENTER EXPERIENCE
                  </a>
                ) : i === 3 ? (
                  <div className="gallery">
                    <div
                      className="portrait"
                      style={{ backgroundPosition: person * 50 + "% center" }}
                      role="img"
                      aria-label={cast[person][0] + " portrait"}
                    />
                    <div aria-live="polite">
                      <small>{cast[person][1]}</small>
                      <h3>{cast[person][0]}</h3>
                      <span>{cast[person][2]}</span>
                    </div>
                    <button
                      aria-label="Previous character"
                      onClick={() => setPerson((person + 2) % 3)}
                    >
                      ‹
                    </button>
                    <button
                      aria-label="Next character"
                      onClick={() => setPerson((person + 1) % 3)}
                    >
                      ›
                    </button>
                  </div>
                ) : i === 5 ? (
                  <>
                    <Clock />
                    <small>18 DECEMBER 2026</small>
                    <button className="replay" onClick={() => jump(0)}>
                      ↺ REPLAY EXPERIENCE
                    </button>
                  </>
                ) : (
                  <a
                    className="next"
                    href={"#ch" + (i + 1)}
                    onClick={(e) => {
                      e.preventDefault();
                      jump(i + 1);
                    }}
                  >
                    NEXT CHAPTER <span>→</span>
                  </a>
                )}
              </div>
            </div>
          </section>
        ))}
      </main>
      <aside aria-label="Chapter shortcuts">
        {scenes.map((s, i) => (
          <button
            key={s}
            className={chapter === i ? "on" : ""}
            aria-label={s}
            onClick={() => jump(i)}
          >
            {num(i)}
            <i />
          </button>
        ))}
      </aside>
      <footer>
        <div className="footmeta">
          <span>
            <i /> CHAPTER SELECT
          </span>
          <span className="scrollhint">SCROLL TO EXPLORE　 ↓</span>
        </div>
        <nav>
          {scenes.map((s, i) => (
            <button
              aria-label={num(i) + " " + s}
              aria-current={i === chapter ? "step" : undefined}
              className={chapter === i ? "active" : ""}
              onClick={() => jump(i)}
              key={s}
            >
              <small>{num(i)}</small>
              <label>{s}</label>
            </button>
          ))}
        </nav>
      </footer>
      <dialog
        ref={dialog}
        onClose={() => {
          setMenu(false);
          scroll.current?.start();
        }}
      >
        <div className="dialoghead">
          CHAPTER SELECT
          <button
            onClick={() => dialog.current?.close()}
            aria-label="Close chapters"
          >
            ×
          </button>
        </div>
        {scenes.map((s, i) => (
          <button className="chapterLink" key={s} onClick={() => jump(i)}>
            <small>{num(i)}</small>
            {s}
            <span>↗</span>
          </button>
        ))}
        <small>
          UNOFFICIAL FAN EXPERIENCE　·　<a href={import.meta.env.BASE_URL + "credits.html"}>CREDITS ↗</a>
        </small>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);


import { useRef } from "react";
import traceScene from "../assets/doodle-reading-side.svg";
import scale from "../assets/doodle-roller-skating.svg";
import phone from "../assets/doodle-laying.svg";
import "./LoginStories.css";

const stories = [
  { title: "Every call leaves a trace.", image: traceScene, copy: "Attica brings the model calls behind one AI interaction into a single timeline. See the retry, the error, and the call that finally worked." },
  { title: "Weigh one release against another.", image: scale, copy: "Compare calls and tokens across releases. Find out whether a feature used more tokens because it made more calls or because each call got larger." },
  { title: "Find out what happened next.", image: phone, copy: "Connect a trace to an outcome from your own app, like a correction or a resolved request. Follow the interaction beyond the model’s reply." },
];

export default function LoginStories() {
  const viewport = useRef<HTMLDivElement>(null);

  function advance(direction: number) {
    const el = viewport.current;
    if (!el) return;
    const page = Math.round(el.scrollTop / el.clientHeight);
    el.scrollTo({ top: ((page + direction + stories.length) % stories.length) * el.clientHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return (
    <aside className="login-stories" aria-label="About Attica">
      <div className="stories-window" ref={viewport} tabIndex={0} role="region" aria-label="Illustrated guide to Attica">
        {stories.map(story => (
          <article key={story.title} className="story-print">
            <div><h2>{story.title}</h2><p>{story.copy}</p></div>
            <img src={story.image} alt="" />
          </article>
        ))}
      </div>
      <nav className="story-controls" aria-label="Browse illustrations">
        <button type="button" onClick={() => advance(-1)} aria-label="Previous illustration">↑</button>
        <button type="button" onClick={() => advance(1)} aria-label="Next illustration">↓</button>
      </nav>
    </aside>
  );
}

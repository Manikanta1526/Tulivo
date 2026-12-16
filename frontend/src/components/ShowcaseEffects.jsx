import { useEffect, useRef, useState } from "react";
import { PRODUCT_ASSET_IMAGES } from "../utils/products";

const HERO_PHRASES = [
  "Lasting beauty.",
  "Bridal radiance.",
  "Festive charm.",
  "Everyday grace.",
];

const MARQUEE_PLACARDS = [
  { tag: "SILK THREAD", text: "Hand-wrapped zari & mirror bangles" },
  { tag: "BRIDAL EDIT", text: "Kundan & pearl heirloom sets" },
  { tag: "FESTIVE STUDS", text: "Floral stone-studded earrings" },
  { tag: "SAREE DRAPES", text: "Antique gold-finish saree pins" },
  { tag: "SMALL BATCH", text: "Crafted in India with love" },
  { tag: "DIRECT STUDIO", text: "Live order approval & dispatch tracking" },
];

const LIVE_STUDIO_PLACARDS = [
  {
    badge: "SIGNATURE BRIDAL",
    title: "Kundan & Pearl Bridal Bangles",
    caption: "Hand-embellished in rich plum & crimson silk thread",
    image: PRODUCT_ASSET_IMAGES.bridalBangles,
    category: "Silk Thread Bangles",
  },
  {
    badge: "ARTISAN CLASSIC",
    title: "Crisscross Zari Silk Bangles",
    caption: "Lightweight stacks finished with delicate mirror work",
    image: PRODUCT_ASSET_IMAGES.bangles,
    category: "Silk Thread Bangles",
  },
  {
    badge: "FESTIVE FAVORITE",
    title: "Floral Stone Stud Earrings",
    caption: "Vibrant jewel tones set in antique gold borders",
    image: PRODUCT_ASSET_IMAGES.earrings,
    category: "Earrings",
  },
  {
    badge: "DRAPE ACCENT",
    title: "Ornate Antique Saree Pins",
    caption: "Emerald, sapphire & ruby stones for effortless drapes",
    image: PRODUCT_ASSET_IMAGES.sareePins,
    category: "Saree Pins",
  },
];

export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    function handleScroll() {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)));
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="scroll-progress-track" aria-hidden="true">
      <div
        className="scroll-progress-fill"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function RotatingHeadlinePhrase() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((current) => (current + 1) % HERO_PHRASES.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <em className="rotating-phrase" key={HERO_PHRASES[index]}>
      {HERO_PHRASES[index]}
    </em>
  );
}

export function LiveMarqueePlacards() {
  return (
    <div className="marquee-band" aria-label="Live studio highlights">
      <div className="marquee-track">
        {[...MARQUEE_PLACARDS, ...MARQUEE_PLACARDS].map((item, idx) => (
          <div className="marquee-placard" key={`${item.tag}-${idx}`}>
            <span className="marquee-tag">{item.tag}</span>
            <span className="marquee-text">{item.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LiveStudioPlacard({ onSelectCategory }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) {
      return undefined;
    }
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % LIVE_STUDIO_PLACARDS.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [paused]);

  const current = LIVE_STUDIO_PLACARDS[activeIndex];

  return (
    <div
      className="live-placard-card"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="live-placard-header">
        <span className="live-pulse-pill">
          <span className="live-dot" aria-hidden="true" />
          LIVE STUDIO SPOTLIGHT
        </span>
        <div className="live-placard-dots" role="tablist" aria-label="Spotlight slides">
          {LIVE_STUDIO_PLACARDS.map((slide, idx) => (
            <button
              key={slide.title}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              aria-label={`Show ${slide.title}`}
              className={idx === activeIndex ? "active" : ""}
              onClick={() => setActiveIndex(idx)}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        className="live-placard-body"
        key={current.title}
        onClick={() => onSelectCategory?.(current.category)}
      >
        <img src={current.image} alt={current.title} />
        <div className="live-placard-copy">
          <span className="live-placard-badge">{current.badge}</span>
          <strong>{current.title}</strong>
          <p>{current.caption}</p>
        </div>
        <span className="live-placard-arrow" aria-hidden="true">
          →
        </span>
      </button>
    </div>
  );
}

export function TiltCard({ children, className = "" }) {
  const [tiltStyle, setTiltStyle] = useState({});

  function handleMouseMove(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 8;
    const rotateX = (0.5 - y) * 8;

    setTiltStyle({
      transform: `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-5px)`,
      "--glow-x": `${(x * 100).toFixed(1)}%`,
      "--glow-y": `${(y * 100).toFixed(1)}%`,
    });
  }

  function handleMouseLeave() {
    setTiltStyle({});
  }

  return (
    <div
      className={`tilt-card ${className}`}
      style={tiltStyle}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </div>
  );
}

export function RevealOnScroll({ children, className = "", delayMs = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return undefined;
    }

    if (typeof IntersectionObserver === "undefined") {
      const id = setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal-block ${visible ? "is-visible" : ""} ${className}`}
      style={{ transitionDelay: `${delayMs}ms` }}
    >
      {children}
    </div>
  );
}

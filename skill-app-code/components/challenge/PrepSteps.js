"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import LessonVideoModal from "@/components/challenge/LessonVideoModal";
import { PREP_STEPS, getLesson } from "@/lib/challenge/curriculum";

// The "Before you start" steps, one at a time: each is a single row
// until tapped, and the first step not done yet opens on its own, so the
// card never shows everything at once. Watching a video or tapping "Done"
// ticks a step on this device (localStorage, like the old welcome video);
// the photos step ticks once a progress photo exists (`photoCount`, from
// the server). Used on the prep screen (`openFirst`) and in the collapsed
// reference card after the 14 days have started.
const STORAGE = {
  welcome: "skill:welcome-video-watched",
  meal: "skill:prep-meal-video",
  shop: "skill:prep-food-shop",
};

function firstUndone(ticked, photoCount) {
  return PREP_STEPS.find((s) => !isDone(s.id, ticked, photoCount))?.id ?? null;
}

function isDone(id, ticked, photoCount) {
  return id === "photos" ? photoCount > 0 : Boolean(ticked[id]);
}

export default function PrepSteps({ photoCount = 0, openFirst = false }) {
  const [ticked, setTicked] = useState({});
  const [open, setOpen] = useState(openFirst ? PREP_STEPS[0].id : null);
  const [video, setVideo] = useState(null);

  useEffect(() => {
    function load() {
      const saved = {};
      for (const [id, key] of Object.entries(STORAGE)) {
        try {
          saved[id] = localStorage.getItem(key) === "1";
        } catch {}
      }
      setTicked(saved);
      if (openFirst) setOpen(firstUndone(saved, photoCount));
    }
    load();
  }, [openFirst, photoCount]);

  function tick(id) {
    const next = { ...ticked, [id]: true };
    setTicked(next);
    try {
      localStorage.setItem(STORAGE[id], "1");
    } catch {}
    return next;
  }

  function playVideo(step) {
    const next = tick(step.id);
    setVideo({ step, next });
  }

  function closeVideo() {
    // Move on to the next step once they're back from the video.
    if (openFirst && video) setOpen(firstUndone(video.next, photoCount));
    setVideo(null);
  }

  function markShopped(id) {
    const next = tick(id);
    if (openFirst) setOpen(firstUndone(next, photoCount));
  }

  const doneCount = PREP_STEPS.filter((s) => isDone(s.id, ticked, photoCount)).length;
  const lesson = video ? getLesson(video.step.lesson) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[14px] font-medium text-muted">
            {doneCount === PREP_STEPS.length ? "All set" : "Go through these 4 steps"}
          </span>
          <span className="text-[13px] font-semibold tabular-nums text-accent">
            {doneCount} of {PREP_STEPS.length} done
          </span>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {PREP_STEPS.map((s) => (
            <span
              key={s.id}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                isDone(s.id, ticked, photoCount) ? "bg-accent" : "bg-fg/15"
              }`}
            />
          ))}
        </div>
      </div>

      <ol className="-mx-2 flex flex-col gap-1">
        {PREP_STEPS.map((s, i) => {
          const done = isDone(s.id, ticked, photoCount);
          const expanded = open === s.id;
          return (
            <li key={s.id} className={`rounded-xl transition-colors ${expanded ? "bg-fg/[0.06]" : ""}`}>
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : s.id)}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors active:bg-fg/5"
              >
                <StepBadge n={i + 1} done={done} current={expanded && !done} />
                <span
                  className={`min-w-0 flex-1 text-[16px] font-semibold leading-snug tracking-[-0.01em] ${
                    done && !expanded ? "text-muted" : "text-fg"
                  }`}
                >
                  {s.title}
                </span>
                <IconChevron
                  className={`h-4 w-4 shrink-0 text-dim transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                />
              </button>

              {expanded ? (
                <div className="flex flex-col items-start gap-3 pb-4 pl-[3.25rem] pr-3">
                  <p className="text-[14px] leading-relaxed text-muted">{s.detail}</p>
                  <StepAction step={s} done={done} onPlay={playVideo} onShopped={markShopped} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      {video ? (
        <LessonVideoModal
          loomId={lesson?.loomId}
          title={lesson?.title ?? video.step.title}
          orientation={lesson?.orientation ?? "horizontal"}
          autoPlay
          onClose={closeVideo}
        />
      ) : null}
    </div>
  );
}

function StepAction({ step, done, onPlay, onShopped }) {
  const primary =
    "inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-[14px] font-semibold text-black transition-transform active:scale-95";
  const secondary =
    "inline-flex items-center gap-2 rounded-full bg-accent-soft px-4 py-2 text-[14px] font-semibold text-accent transition-transform active:scale-95";

  if (step.lesson) {
    return (
      <button type="button" onClick={() => onPlay(step)} className={done ? secondary : primary}>
        <IconPlay className="h-3.5 w-3.5" />
        {done ? "Watch again" : step.cta}
      </button>
    );
  }
  if (step.href) {
    return (
      <Link href={step.href} className={done ? secondary : primary}>
        <IconCamera className="h-4 w-4" />
        {done ? "Add more photos" : step.cta}
      </Link>
    );
  }
  if (done) {
    return <span className="text-[14px] font-semibold text-accent">Done</span>;
  }
  return (
    <button type="button" onClick={() => onShopped(step.id)} className={primary}>
      <IconCheck className="h-4 w-4" />
      {step.cta}
    </button>
  );
}

function StepBadge({ n, done, current }) {
  if (done) {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-black">
        <IconCheck className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums ${
        current ? "bg-accent text-black" : "text-fg ring-1 ring-inset ring-fg/25"
      }`}
    >
      {n}
    </span>
  );
}

function IconChevron(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function IconCheck(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function IconPlay(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function IconCamera(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 8h3l2-2h6l2 2h3v11H4z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  );
}

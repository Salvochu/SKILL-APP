import PrepSteps from "@/components/challenge/PrepSteps";
import StartChallengeButton from "@/components/challenge/StartChallengeButton";
import { getProgressPhotoSummary } from "@/lib/data/photos";

// Shown in place of the Challenge tab (and the logger) while a challenge
// account is still getting set up. The 14-day clock has not started: it
// begins only when they tap "Start my 14 days", so someone who buys at
// night or cannot train today loses no days. The setup is four steps,
// shown one at a time (PrepSteps.js).
export default async function ChallengePrep() {
  const { count: photoCount } = await getProgressPhotoSummary();

  return (
    <div className="flex flex-col gap-6 py-2">
      <header className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-accent">
          14-Day Main Character
        </span>
        <h1 className="text-balance font-display text-[2rem] font-bold leading-[1.05] tracking-[-0.025em] text-fg">
          Get set up, then start
        </h1>
        <p className="text-[15px] leading-relaxed text-muted">
          Four quick steps, then tap start on a day you can actually train. Aim to start within 48 hours of
          signing up.
        </p>
      </header>

      <section className="challenge-start relative flex flex-col gap-5 overflow-hidden rounded-2xl p-5">
        <div
          aria-hidden="true"
          className="cc-bloom pointer-events-none absolute -left-20 -top-16 h-52 w-52 rounded-full blur-3xl"
          style={{ backgroundColor: "var(--panel-glow)" }}
        />
        <div className="relative">
          <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-accent">
            Before you start
          </span>
        </div>

        <div className="relative z-[2]">
          <PrepSteps photoCount={photoCount} openFirst />
        </div>

        <div className="relative z-[2] pt-1">
          <StartChallengeButton />
        </div>
      </section>

      <p className="text-center text-[13px] text-dim">
        Nothing else in the app unlocks until your 14 days are running.
      </p>
    </div>
  );
}

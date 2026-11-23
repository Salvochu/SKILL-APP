import PrepSteps from "@/components/challenge/PrepSteps";
import SectionSummary from "@/components/challenge/SectionSummary";
import { getProgressPhotoSummary } from "@/lib/data/photos";

// "Before you start" - the first of the reference cards under today's
// session on the Challenge tab, collapsed by default. Reaching this card
// at all means "Start my 14 days" has already been pressed (it lives on
// the separate ChallengePrep screen, shown only before that), so the
// steps here all start closed: it's for going back to a video, not a
// to-do list.
export default async function ChallengeStart() {
  const { count: photoCount } = await getProgressPhotoSummary();

  return (
    <details className="group rounded-2xl bg-surface [&_summary::-webkit-details-marker]:hidden">
      <SectionSummary
        icon={<IconList className="h-5 w-5" />}
        title="Before you start"
        detail="The welcome video, your meal plan, food shop and photos"
      />

      <div className="px-4 pb-5 pt-1">
        <PrepSteps photoCount={photoCount} />
      </div>
    </details>
  );
}

function IconList(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2" />
    </svg>
  );
}

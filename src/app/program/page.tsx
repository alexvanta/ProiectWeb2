import { getProgramPageData, resolveSeason } from "@/server/queries/publicQueries";
import { FixturesClient } from "@/components/FixturesClient";

export const dynamic = "force-dynamic";

export default async function ProgramPage({
  searchParams,
}: {
  searchParams: Promise<{ season?: string; round?: string }>;
}) {
  const { season, round } = await searchParams;
  const { current } = await resolveSeason(season);

  if (!current) {
    return (
      <main className="container">
        <div className="panel" style={{ padding: "var(--space-6)" }}>
          Nu există sezoane disponibile.
        </div>
      </main>
    );
  }

  const { fixtures, teams, pitches } = await getProgramPageData(current.id);

  return (
    <main className="container">
      <FixturesClient
        seasonId={current.id}
        seasonName={current.name}
        fixtures={fixtures}
        teams={teams}
        pitches={pitches}
        initialRound={round ?? ""}
      />
    </main>
  );
}

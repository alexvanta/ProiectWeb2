import { prisma } from "@/lib/prisma";
import { getSeasonStandings } from "@/server/services/standingsService";
import { cachedBySeason, cachedSeasons } from "@/server/cache/seasonCache";
import type { StandingsResult } from "@/domain/types";

export interface SeasonOption {
  id: string;
  name: string;
  slug: string;
  status: "DRAFT" | "ACTIVE" | "COMPLETED";
  isActive: boolean;
}

export interface TopScorerItem {
  playerId: string;
  playerName: string;
  playerSlug: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamSlug: string;
  crestColorA: string;
  crestColorB: string;
  goals: number;
  yellowCards: number;
  redCards: number;
}

export async function getAllSeasons(): Promise<SeasonOption[]> {
  return cachedSeasons(["all"], () =>
    prisma.season.findMany({
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        isActive: true,
      },
    }),
  );
}

export async function resolveSeason(
  seasonSlugOrId?: string | null,
): Promise<{ seasons: SeasonOption[]; current: SeasonOption | null }> {
  const seasons = await getAllSeasons();
  if (seasons.length === 0) return { seasons: [], current: null };

  if (seasonSlugOrId) {
    const matched = seasons.find(
      (s) => s.slug === seasonSlugOrId || s.id === seasonSlugOrId,
    );
    if (matched) return { seasons, current: matched };
  }

  const active = seasons.find((s) => s.isActive) ?? seasons[0]!;
  return { seasons, current: active };
}

export async function getSeasonTopScorers(seasonId: string): Promise<TopScorerItem[]> {
  return cachedBySeason(seasonId, ["top-scorers"], async () => {
    const events = await prisma.matchEvent.findMany({
      where: {
        fixture: { seasonId, status: "PLAYED" },
        isAnnulled: false,
        type: { in: ["GOAL", "YELLOW_CARD", "SECOND_YELLOW_RED", "DIRECT_RED"] },
      },
      select: {
        playerId: true,
        type: true,
        player: { select: { id: true, fullName: true, slug: true } },
        team: {
          select: {
            id: true,
            name: true,
            shortName: true,
            slug: true,
            crestColorA: true,
            crestColorB: true,
          },
        },
      },
    });

    const byPlayer = new Map<string, TopScorerItem>();
    for (const ev of events) {
      let item = byPlayer.get(ev.playerId);
      if (!item) {
        item = {
          playerId: ev.player.id,
          playerName: ev.player.fullName,
          playerSlug: ev.player.slug,
          teamId: ev.team.id,
          teamName: ev.team.name,
          teamShortName: ev.team.shortName,
          teamSlug: ev.team.slug,
          crestColorA: ev.team.crestColorA,
          crestColorB: ev.team.crestColorB,
          goals: 0,
          yellowCards: 0,
          redCards: 0,
        };
        byPlayer.set(ev.playerId, item);
      }

      if (ev.type === "GOAL") item.goals += 1;
      else if (ev.type === "YELLOW_CARD") item.yellowCards += 1;
      else if (ev.type === "SECOND_YELLOW_RED" || ev.type === "DIRECT_RED") item.redCards += 1;
    }

    return Array.from(byPlayer.values()).sort(
      (a, b) =>
        b.goals - a.goals ||
        a.yellowCards - b.yellowCards ||
        a.playerName.localeCompare(b.playerName, "ro"),
    );
  });
}

export async function getHomePageData(seasonSlug?: string) {
  const { seasons, current } = await resolveSeason(seasonSlug);
  if (!current) {
    return {
      seasons,
      current: null,
      standings: null as StandingsResult | null,
      teamMeta: {} as Record<string, { slug: string; crestColorA: string; crestColorB: string }>,
      topScorers: [] as TopScorerItem[],
      currentRound: 1,
      totalRounds: 30,
      roundFixtures: [] as Array<{
        id: string;
        roundNumber: number;
        scheduledAt: string;
        status: "SCHEDULED" | "PLAYED" | "POSTPONED" | "INTERRUPTED_REPLAY";
        homeGoals: number | null;
        awayGoals: number | null;
        homeTeam: {
          id: string;
          name: string;
          shortName: string;
          slug: string;
          crestColorA: string;
          crestColorB: string;
        };
        awayTeam: {
          id: string;
          name: string;
          shortName: string;
          slug: string;
          crestColorA: string;
          crestColorB: string;
        };
        pitch: { id: string; name: string } | null;
      }>,
      activeSuspensions: [] as Array<{
        id: string;
        playerName: string;
        playerSlug: string;
        teamName: string | null;
        reason: string;
        remainingRounds: number;
      }>,
    };
  }

  const seasonData = await cachedBySeason(current.id, ["home-page"], async () => {
    const [standings, seasonTeams, topScorers, fixtures, activeSuspensionsRaw] = await Promise.all([
      getSeasonStandings(current.id),
      prisma.seasonTeam.findMany({
        where: { seasonId: current.id },
        select: {
          team: {
            select: { id: true, slug: true, crestColorA: true, crestColorB: true },
          },
        },
      }),
      getSeasonTopScorers(current.id),
      prisma.fixture.findMany({
        where: { seasonId: current.id },
        select: {
          id: true,
          roundNumber: true,
          scheduledAt: true,
          status: true,
          homeGoals: true,
          awayGoals: true,
          homeTeam: {
            select: { id: true, name: true, shortName: true, slug: true, crestColorA: true, crestColorB: true },
          },
          awayTeam: {
            select: { id: true, name: true, shortName: true, slug: true, crestColorA: true, crestColorB: true },
          },
          pitch: { select: { id: true, name: true } },
        },
        orderBy: [{ roundNumber: "asc" }, { scheduledAt: "asc" }],
      }),
      prisma.suspension.findMany({
        where: { originSeasonId: current.id, remainingRounds: { gt: 0 } },
        select: {
          id: true,
          reason: true,
          remainingRounds: true,
          player: {
            select: {
              fullName: true,
              slug: true,
              registrations: {
                where: { seasonId: current.id, leftAt: null },
                select: { team: { select: { name: true } } },
                take: 1,
              },
            },
          },
        },
        orderBy: [{ remainingRounds: "desc" }, { createdAt: "desc" }],
        take: 6,
      }),
    ]);

    const teamMeta: Record<string, { slug: string; crestColorA: string; crestColorB: string }> = {};
    for (const st of seasonTeams) {
      teamMeta[st.team.id] = {
        slug: st.team.slug,
        crestColorA: st.team.crestColorA,
        crestColorB: st.team.crestColorB,
      };
    }

    const firstScheduled = fixtures.find((f) => f.status === "SCHEDULED");
    const lastPlayed = [...fixtures].reverse().find((f) => f.status === "PLAYED");
    const currentRound = firstScheduled?.roundNumber ?? lastPlayed?.roundNumber ?? 1;
    const totalRounds = fixtures.reduce((max, f) => Math.max(max, f.roundNumber), 30);
    const roundFixtures = fixtures
      .filter((f) => f.roundNumber === currentRound)
      .map((f) => ({
        ...f,
        scheduledAt: f.scheduledAt.toISOString(),
      }));

    const activeSuspensions = activeSuspensionsRaw.map((s) => ({
      id: s.id,
      playerName: s.player.fullName,
      playerSlug: s.player.slug,
      teamName: s.player.registrations[0]?.team.name ?? null,
      reason: s.reason,
      remainingRounds: s.remainingRounds,
    }));

    return {
      standings,
      teamMeta,
      topScorers: topScorers.slice(0, 20),
      currentRound,
      totalRounds,
      roundFixtures,
      activeSuspensions,
    };
  });

  return {
    seasons,
    current,
    ...seasonData,
  };
}

export async function getProgramPageData(seasonId: string) {
  return cachedBySeason(seasonId, ["program-page"], async () => {
    const [fixtures, seasonTeams, pitches] = await Promise.all([
      prisma.fixture.findMany({
        where: { seasonId },
        select: {
          id: true,
          roundNumber: true,
          leg: true,
          scheduledAt: true,
          status: true,
          homeGoals: true,
          awayGoals: true,
          homeTeam: {
            select: {
              id: true,
              name: true,
              shortName: true,
              slug: true,
              crestColorA: true,
              crestColorB: true,
            },
          },
          awayTeam: {
            select: {
              id: true,
              name: true,
              shortName: true,
              slug: true,
              crestColorA: true,
              crestColorB: true,
            },
          },
          pitch: { select: { id: true, name: true } },
        },
        orderBy: [{ roundNumber: "asc" }, { scheduledAt: "asc" }],
      }),
      prisma.seasonTeam.findMany({
        where: { seasonId },
        select: { team: { select: { id: true, name: true } } },
        orderBy: { team: { name: "asc" } },
      }),
      prisma.pitch.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return {
      fixtures: fixtures.map((f) => ({
        ...f,
        scheduledAt: f.scheduledAt.toISOString(),
      })),
      teams: seasonTeams.map((st) => st.team),
      pitches,
    };
  });
}

export async function getStatisticsPageData(seasonId: string) {
  return cachedBySeason(seasonId, ["statistics-page"], async () => {
    const [scorers, activeSuspensions] = await Promise.all([
      getSeasonTopScorers(seasonId),
      prisma.suspension.findMany({
        where: { originSeasonId: seasonId, remainingRounds: { gt: 0 } },
        select: {
          id: true,
          reason: true,
          remainingRounds: true,
          originSeasonId: true,
          originSeason: { select: { name: true } },
          player: {
            select: {
              fullName: true,
              slug: true,
              registrations: {
                where: { seasonId },
                select: {
                  team: {
                    select: {
                      name: true,
                      shortName: true,
                      slug: true,
                      crestColorA: true,
                      crestColorB: true,
                    },
                  },
                },
                take: 1,
              },
            },
          },
        },
        orderBy: [{ remainingRounds: "desc" }, { createdAt: "desc" }],
      }),
    ]);

    return {
      topScorers: scorers.filter((s) => s.goals > 0).slice(0, 20),
      topCards: [...scorers]
        .filter((s) => s.yellowCards > 0 || s.redCards > 0)
        .sort((a, b) => b.redCards - a.redCards || b.yellowCards - a.yellowCards)
        .slice(0, 20),
      activeSuspensions,
    };
  });
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return prisma.rescheduleNotification.count({
    where: { userId, readAt: null },
  });
}

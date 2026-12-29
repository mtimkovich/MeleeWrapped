// Everything doubles-specific that isn't UI lives here
import { CHAR_DATA } from './game_data';
import {
  Metadata,
  Feature,
  DoublesGame,
  DoublesResult,
  DoublesData,
}                    from './types';

// A quit-out only counts if a team was down to this many stocks (out of 8)
const QUIT_OUT_MAX_STOCKS = 2;

interface TeamPlayer {
  playerIndex: number;
  teamId: number | null;
}

// Returns the winning team, or null if the game shouldn't count
export const getWinningTeam = (
  team_stocks: { [team: number]: number },
  quitter_team: number | null,
): number | null => {
  const teams = Object.keys(team_stocks).map(Number);
  if (teams.length !== 2) return null;
  const [ a, b ] = teams;
  const stocks_a = team_stocks[a];
  const stocks_b = team_stocks[b];

  const finished = stocks_a === 0 || stocks_b === 0;
  if (!finished && Math.min(stocks_a, stocks_b) > QUIT_OUT_MAX_STOCKS) return null;
  // Whoever quit out loses, even if they were ahead
  if (!finished && quitter_team !== null) return quitter_team === a ? b : a;

  if (stocks_a === stocks_b) return null;
  return stocks_a > stocks_b ? a : b;
};

// Zelda/Sheik players have two entries: take the one with the most frames
const mainCharacter = (characters: { [id: number]: number }) => {
  const [ id ] = Object.entries(characters).sort((a, b) => b[1] - a[1])[0];
  return CHAR_DATA[Number(id)];
};

export const readDoublesGame = (
  settings_players: Array<TeamPlayer>,
  metadata: Metadata,
  latest_frame: any,
  game_end: { lrasInitiatorIndex?: number | null } | null,
): DoublesGame | null => {
  const team_stocks: { [team: number]: number } = {};
  let quitter_team: number | null = null;

  const players = settings_players.map(({ playerIndex, teamId }) => {
    const team = teamId as number;
    // Eliminated players have no data in the last frame
    const stocks = latest_frame?.players?.[playerIndex]?.post?.stocksRemaining || 0;
    team_stocks[team] = (team_stocks[team] || 0) + stocks;
    if (game_end?.lrasInitiatorIndex === playerIndex) quitter_team = team;

    const { names, characters } = (metadata.players as any)[playerIndex];
    return {
      code: names.code,
      netplay: names.netplay,
      team,
      char: mainCharacter(characters),
    };
  });

  const winner = getWinningTeam(team_stocks, quitter_team);
  return winner === null ? null : { players, winner };
};

const count = (
  features: Map<string, Feature>,
  key: string,
  name: string,
  is_win: boolean,
) => {
  const feature = features.get(key) || { name, games: 0, wins: 0, winrate: 0 };
  feature.games += 1;
  feature.wins  += is_win ? 1 : 0;
  feature.winrate = feature.wins / feature.games;
  features.set(key, feature);
};

const mostPlayed = (features: Map<string, Feature>) =>
  Array.from(features.values()).sort((a, b) => b.games - a.games).slice(0, 3);

export const getDoublesData = (
  results: Array<DoublesResult>,
  codes: Array<string>,
): DoublesData | null => {
  let games = 0;
  let wins = 0;
  let playtime = 0;
  const teammates = new Map<string, Feature>();
  const teammate_names = new Map<string, Map<string, number>>();
  const my_chars = new Map<string, Feature>();

  results.forEach(({ metadata, doubles }) => {
    const me = doubles.players.find(p => codes.includes(p.code));
    if (!me) return;
    const mate = doubles.players.find(p => p !== me && p.team === me.team);
    if (!mate) return;
    const is_win = doubles.winner === me.team;

    games += 1;
    wins += is_win ? 1 : 0;
    playtime += metadata.lastFrame;
    count(my_chars, me.char, me.char, is_win);
    count(teammates, mate.code, mate.netplay, is_win);

    const names = teammate_names.get(mate.code) || new Map<string, number>();
    names.set(mate.netplay, (names.get(mate.netplay) || 0) + 1);
    teammate_names.set(mate.code, names);
  });

  if (!games) return null;

  // Show each teammate under their most used name
  const used = new Set<string>();
  teammates.forEach((teammate, code) => {
    const names = Array.from(teammate_names.get(code)!.entries());
    const name = names.sort((a, b) => b[1] - a[1])[0][0];
    // The chart needs unique names
    teammate.name = used.has(name) ? `${name} (${code})` : name;
    used.add(name);
  });

  return {
    games,
    playtime,
    winrate: wins / games,
    teammates: mostPlayed(teammates),
    my_chars: mostPlayed(my_chars),
  };
};

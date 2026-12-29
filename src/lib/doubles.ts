// Everything doubles-specific that isn't UI lives here
import { CHAR_DATA } from './game_data';
import {
  Metadata,
  Feature,
  DoublesGame,
  DoublesResult,
  DoublesData,
  Nemesis,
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

const mostPlayed = (features: Map<string, Feature>, limit: number) =>
  Array.from(features.values()).sort((a, b) => b.games - a.games).slice(0, limit);

const ratio = (count: number, total: number) => total ? count / total : 0;

// Players go by their most used name
const mostUsedName = (names: Map<string, number>) =>
  Array.from(names.entries()).sort((a, b) => b[1] - a[1])[0][0];

const countName = (all: Map<string, Map<string, number>>, code: string, name: string) => {
  const names = all.get(code) || new Map<string, number>();
  names.set(name, (names.get(name) || 0) + 1);
  all.set(code, names);
};

// The charts need unique names
const uniqueNames = (
  features: Map<string, Feature>,
  names: Map<string, Map<string, number>>,
) => {
  const used = new Set<string>();
  features.forEach((feature, code) => {
    const name = mostUsedName(names.get(code)!);
    feature.name = used.has(name) ? `${name} (${code})` : name;
    used.add(feature.name);
  });
};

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
  const op_chars = new Map<string, Feature>();
  const stages = new Map<string, Feature>();
  const opponents = new Map<string, Feature>();
  const opponent_names = new Map<string, Map<string, number>>();
  const total = { inputs: 0, frames: 0, openings: 0, kills: 0, damage: 0 };
  let team_neutral_wins = 0;
  let neutral_wins = 0;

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

    countName(teammate_names, mate.code, mate.netplay);

    const enemies = doubles.players.filter(p => p.team !== me.team);
    enemies.forEach(enemy => {
      count(opponents, enemy.code, enemy.netplay, is_win);
      countName(opponent_names, enemy.code, enemy.netplay);
    });
    // Count a game once even if both opponents picked the same character
    new Set(enemies.map(p => p.char)).forEach(char => count(op_chars, char, char, is_win));
    if (doubles.stage) count(stages, doubles.stage, doubles.stage, is_win);

    doubles.stats?.forEach((stats, i) => {
      neutral_wins += stats.neutral_wins;
      if (doubles.players[i].team === me.team) team_neutral_wins += stats.neutral_wins;
      if (doubles.players[i] !== me) return;
      total.inputs   += stats.inputs;
      total.frames   += stats.frames;
      total.openings += stats.openings;
      total.kills    += stats.kills;
      total.damage   += stats.damage;
    });
  });

  if (!games) return null;

  uniqueNames(teammates, teammate_names);
  uniqueNames(opponents, opponent_names);

  const nemesis: Nemesis[] = mostPlayed(opponents, 5).map(({ name, games, wins, winrate }) => ({
    code: name, names: { [name]: games }, games, wins, winrate,
  }));

  return {
    games,
    playtime,
    winrate: wins / games,
    teammates: mostPlayed(teammates, 3),
    my_chars: mostPlayed(my_chars, 5),
    op_chars: mostPlayed(op_chars, 5),
    stages: Array.from(stages.values()).sort((a, b) => b.winrate - a.winrate),
    nemesis,
    unique_opponents: opponents.size,
    apm: ratio(total.inputs, total.frames / 3600),
    damage_per_opening: ratio(total.damage, total.openings),
    openings_per_kill: ratio(total.openings, total.kills),
    neutral_win_ratio: ratio(team_neutral_wins, neutral_wins),
    kill_count: total.kills,
  };
};

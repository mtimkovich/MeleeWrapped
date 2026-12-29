import { SlippiGame } from "@slippi/slippi-js";
import { current_year } from "./year";
import { readDoublesGame } from "./doubles";
import { getPlayerStats } from "./doublesStats";
import { STAGE_DATA } from "./game_data";

declare var FileReaderSync: any;
declare var self: any;

const invalidMetadata = metadata => {
  if (!metadata || !metadata.lastFrame) return true;
  if (metadata.lastFrame < 60*40) return true;
  if (!metadata.startAt?.startsWith(String(current_year))) return true;
  const players = Object.values(metadata.players);
  // Singles (on ports 1 and 2) or doubles
  if (players.length === 2 && !(metadata.players[0] && metadata.players[1])) return true;
  if (players.length !== 2 && players.length !== 4) return true;
  return players.some(({ names, characters }) =>
    !names?.netplay || !names?.code || Object.keys(characters)[0] > 26
  );
};

const VALID_STAGE_IDs = [2, 3, 8, 28, 31, 32];
const invalidStats = ({ stocks, inputs }, settings) => {
  if (settings.isTeams) return true;
  if (!VALID_STAGE_IDs.includes(settings.stageId)) return true;
  if (![2, 8].includes(settings.gameMode)) return true;

  // Check if both players had 2+ stocks at the end
  const p0_deaths = stocks.filter(s => s.playerIndex === 0 && s.endFrame).length;
  const p1_deaths = stocks.filter(s => s.playerIndex === 1 && s.endFrame).length;
  if (p0_deaths <= 2 && p1_deaths <= 2) return true;

  // Check if when quitting out, both players where grounded
  const player_0_airborne = inputs[0].airborne;
  const player_1_airborne = inputs[1].airborne;
  if (!player_0_airborne && !player_1_airborne) return true;

  return false;
};

const processDoubles = (game, metadata) => {
  const settings = game.getSettings();
  if (!settings.isTeams) return null;
  if (!VALID_STAGE_IDs.includes(settings.stageId)) return null;
  if (![2, 8].includes(settings.gameMode)) return null;

  // getStats() only handles two players, so we don't call it here
  const doubles = readDoublesGame(
    settings.players, metadata, game.getLatestFrame(), game.getGameEnd()
  );
  if (!doubles) return null;
  doubles.stage = STAGE_DATA[settings.stageId];
  doubles.stats = getPlayerStats(game.parser.getFrames(), settings.players); // No getter on the game
  return { metadata, doubles };
};

const reader = new FileReaderSync();
const processGame = file => {
  try {
    const result = reader.readAsArrayBuffer(file);
    const game = new SlippiGame(new Uint8Array(result));

    const metadata = game.getMetadata();
    if (invalidMetadata(metadata)) return null;
    if (Object.keys(metadata.players).length === 4) return processDoubles(game, metadata);
    const settings = game.getSettings();
    const stats = game.getStats();
    const lf = game.getLatestFrame();
    stats.inputs = [ // We add this here for retrocompability, we should do this in marahslp
      { airborne: lf?.players?.[0]?.post?.isAirborne || false },
      { airborne: lf?.players?.[1]?.post?.isAirborne || false },
    ];
    stats.settings = settings;
    stats.last_combo = stats.combos.at(-1);
    stats.combos = [];
    game.input = {};
    console.log('Processed game:', { metadata, settings, stats });
    if (invalidStats(stats, settings)) return null;

    return {
      metadata,
      stats,
    };
  } catch (e) {
    console.log('SLIPPI-JS ERROR:', e);
    return null;
  }
};

self.onmessage = async ({ data }) => {
  const file = data.file;
  const result = processGame(file);
  self.postMessage(result);
};

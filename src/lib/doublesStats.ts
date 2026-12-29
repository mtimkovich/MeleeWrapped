// slippi-js only computes stats for 1v1, so this does it for teams games.
// The definitions follow slippi-js, but hits and kills go to whoever landed them
import { PlayerStats } from './types';

// Frames a victim has to be back in control before their punish is over
const PUNISH_RESET_FRAMES = 45;
const FIRST_FRAME = -123;
const FIRST_PLAYABLE = -39;

const isDamaged = (s: number) => (s >= 0x4b && s <= 0x5b) || s === 0x26;
const isGrabbed = (s: number) => (s >= 0xdf && s <= 0xe8) ||
  (s >= 0x10a && s <= 0x130 && s !== 0x125) || (s >= 0x147 && s <= 0x152);
const isInControl = (s: number) => (s >= 0xe && s <= 0x18) || (s >= 0x27 && s <= 0x29) ||
  (s > 0x2c && s <= 0x40) || s === 0xd4;

// Which of the 8 directions a stick is in, or 0 in the deadzone
const stickRegion = (x: number, y: number) => {
  const h = x >= 0.2875 ? 1 : x <= -0.2875 ? -1 : 0;
  const v = y >= 0.2875 ? 1 : y <= -0.2875 ? -1 : 0;
  return h * 3 + v;
};

const newInputs = (pre: any, prev: any) => {
  let count = 0;
  for (let bits = ~prev.physicalButtons & pre.physicalButtons & 0xfff; bits; bits &= bits - 1) count++;

  [['joystickX', 'joystickY'], ['cStickX', 'cStickY']].forEach(([x, y]) => {
    const region = stickRegion(pre[x], pre[y]);
    if (region !== 0 && region !== stickRegion(prev[x], prev[y])) count++;
  });
  ['physicalLTrigger', 'physicalRTrigger'].forEach(trigger => {
    if (prev[trigger] < 0.3 && pre[trigger] >= 0.3) count++;
  });
  return count;
};

// Returns stats in the same order as the players passed in
export const getPlayerStats = (
  frames: any,
  players: Array<{ playerIndex: number; teamId: number | null }>,
): PlayerStats[] => {
  const stats = players.map(() => ({
    inputs: 0, frames: 0, openings: 0, neutral_wins: 0, kills: 0, damage: 0,
  }));
  // The punish each player is currently on the receiving end of
  const punished = players.map(() => ({ active: false, reset: 0 }));

  for (let f = FIRST_FRAME; frames[f]; f++) {
    players.forEach(({ playerIndex, teamId }, i) => {
      const now = frames[f].players[playerIndex];
      const prev = frames[f - 1]?.players[playerIndex];
      // Eliminated players have no data
      if (!now || !prev) {
        punished[i].active = false;
        return;
      }

      if (f >= FIRST_PLAYABLE) {
        stats[i].frames++;
        stats[i].inputs += newInputs(now.pre, prev.pre);
      }

      const state = now.post.actionStateId;
      const hurt = isDamaged(state) || isGrabbed(state);
      // Teammates can hit each other: that's not an opening, damage or a kill
      const attacker = players.findIndex(p =>
        p.playerIndex === now.post.lastHitBy && p.teamId !== teamId);
      const punish = punished[i];

      if (attacker >= 0 && hurt && !punish.active) {
        punish.active = true;
        punish.reset = 0;
        stats[attacker].openings++;
        // Not a counter-attack
        if (!punished[attacker].active) stats[attacker].neutral_wins++;
      }

      const lost_stock = prev.post.stocksRemaining > now.post.stocksRemaining;
      const damage = (now.post.percent || 0) - (prev.post.percent || 0);
      if (attacker >= 0 && damage > 0 && !lost_stock) stats[attacker].damage += damage;

      if (!punish.active) return;
      if (lost_stock) {
        const killer = players.findIndex(p =>
          p.playerIndex === prev.post.lastHitBy && p.teamId !== teamId);
        if (killer >= 0) stats[killer].kills++;
        punish.active = false;
        return;
      }
      if (hurt) punish.reset = 0;
      if (punish.reset > 0 || isInControl(state)) punish.reset++;
      if (punish.reset > PUNISH_RESET_FRAMES) punish.active = false;
    });
  }
  return stats;
};

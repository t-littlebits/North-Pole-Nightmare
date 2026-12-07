import GameScene from './scenes/GameScene.js';
import { applyUpgrade, STAT_UPGRADES } from '../data/upgrades.js';
import { WEAPONS } from '../data/catalog.js';
import { getSettings } from '../lib/settings.js';
import { bus } from './bus.js';

const CARRY_KEY = 'npn.jackFrostUpgradeCarry.v1';
const ENEMY_HP_BOOST = 1.5;
const ENEMY_SPEED_BOOST = 1.1;
const ENEMY_DAMAGE_BOOST = 1.25;

function readCards() {
  try {
    const value = JSON.parse(localStorage.getItem(CARRY_KEY) || '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((card) => {
      if (!card || typeof card !== 'object') return false;
      if (card.kind === 'stat') return STAT_UPGRADES.some((u) => u.id === card.id) && Number.isFinite(card.mult) && card.mult > 0 && card.mult <= 4;
      return card.kind === 'weapon' && !!WEAPONS[card.id] && Number.isInteger(card.levels) && card.levels > 0 && card.levels <= 4;
    }).map((card) => ({ ...card }));
  } catch { return []; }
}

function changedBy(card, beforeStats, beforeWeapons, stats, weapons) {
  return card.kind === 'weapon'
    ? (beforeWeapons[card.id] || 0) !== (weapons[card.id] || 0)
    : STAT_UPGRADES.find((u) => u.id === card.id)?.id && Object.keys(stats).some((key) => stats[key] !== beforeStats[key]);
}

/** Jack Frost's optional challenge: remembered level-up picks and a tougher enemy roster. */
export default class FrostboundGameScene extends GameScene {
  create() {
    super.create();
    this.frostboundActive = this.cfg.skin === 'elf_jackfrost' && !!getSettings().frostboundUpgrades;
    this.frostboundCards = [];
    if (!this.frostboundActive) return;

    for (const card of readCards()) {
      const beforeStats = { ...this.stats }, beforeWeapons = { ...this.weapons };
      applyUpgrade(card, this.stats, this.weapons);
      if (changedBy(card, beforeStats, beforeWeapons, this.stats, this.weapons)) this.frostboundCards.push(card);
    }
    this.emitHud(true);
    const off = bus.on('gameover', () => {
      try { localStorage.setItem(CARRY_KEY, JSON.stringify(this.frostboundCards)); } catch { /* storage unavailable */ }
    });
    this.events.once('shutdown', off);
  }

  chooseUpgrade(i) {
    const card = this.cards[i];
    if (!card) return super.chooseUpgrade(i);
    const beforeStats = { ...this.stats }, beforeWeapons = { ...this.weapons };
    super.chooseUpgrade(i);
    if (!this.frostboundActive || !['stat', 'weapon'].includes(card.kind)) return;
    if (changedBy(card, beforeStats, beforeWeapons, this.stats, this.weapons)) this.frostboundCards.push({ ...card });
  }

  spawnEnemy(type, x, y, opts = {}) {
    const enemy = super.spawnEnemy(type, x, y, opts);
    if (this.frostboundActive) {
      enemy.maxHp *= ENEMY_HP_BOOST;
      enemy.hp *= ENEMY_HP_BOOST;
      enemy.spd *= ENEMY_SPEED_BOOST;
      enemy.dmgVal *= ENEMY_DAMAGE_BOOST;
    }
    return enemy;
  }

  spawnBoss() {
    super.spawnBoss();
    if (!this.frostboundActive || !this.boss) return;
    this.boss.maxHp *= ENEMY_HP_BOOST;
    this.boss.hp *= ENEMY_HP_BOOST;
    this.boss.spd *= ENEMY_SPEED_BOOST;
    this.boss.dmgVal *= ENEMY_DAMAGE_BOOST;
    this.boss.shots += 2;
    this.bossBroadcast();
  }

  shooterFire(enemy) {
    const start = this.eshots.getLength();
    super.shooterFire(enemy);
    if (this.frostboundActive) {
      for (const shot of this.eshots.getChildren().slice(start)) shot.dmgVal *= ENEMY_DAMAGE_BOOST;
    }
  }

  bossDmg() {
    return super.bossDmg() * (this.frostboundActive ? ENEMY_DAMAGE_BOOST : 1);
  }
}

export { CARRY_KEY, ENEMY_HP_BOOST, ENEMY_SPEED_BOOST, ENEMY_DAMAGE_BOOST };

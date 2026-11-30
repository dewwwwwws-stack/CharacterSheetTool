
// ═══════════════════════════════════════════════════════════════════════
// GOLIATH GIANT ANCESTRY COUNTER
// One Giant Ancestry counter per chosen ancestry (subrace), named after the
// boon and carrying only that boon's text (1:1 from the species list), so
// Quick Play files it by its own wording: Cloud's Jaunt under Bonus Action,
// Stone's Endurance / Storm's Thunder under Reaction, the on-hit ones under
// other limited abilities. Same id as before, so used counts carry over.
// ═══════════════════════════════════════════════════════════════════════
(function () {
  if (typeof RACIAL_RESOURCES === 'undefined' || !Array.isArray(RACIAL_RESOURCES.goliath)) return;
  const BOONS = {
    cloud: ["Cloud's Jaunt", 'As a Bonus Action, you magically teleport up to 30 feet to an unoccupied space you can see.'],
    fire:  ["Fire's Burn", 'When you hit a target with an attack roll and deal damage to it, you can also deal 1d10 Fire damage to that target.'],
    frost: ["Frost's Chill", 'When you hit a target with an attack roll and deal damage to it, you can also deal 1d6 Cold damage to that target and reduce its Speed by 10 feet until the start of your next turn.'],
    hill:  ["Hill's Tumble", 'When you hit a Large or smaller creature with an attack roll and deal damage to it, you can give that target the Prone condition.'],
    stone: ["Stone's Endurance", 'When you take damage, you can take a Reaction to roll 1d12. Add your Constitution modifier to the number rolled and reduce the damage by that total.'],
    storm: ["Storm's Thunder", 'When you take damage from a creature within 60 feet of you, you can take a Reaction to deal 1d8 Thunder damage to that creature.'],
  };
  const list = RACIAL_RESOURCES.goliath;
  const i = list.findIndex(r => r.id === 'giant_trait'); if (i < 0) return;
  const base = list[i];
  const per = Object.entries(BOONS).map(([sub, [nm, txt]]) => ({ ...base, name: `Giant Ancestry: ${nm}`, desc: txt, subraceReq: sub }));
  list.splice(i, 1, ...per);
})();

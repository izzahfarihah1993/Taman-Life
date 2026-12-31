import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adoptPet,
  advanceGardenGrowth,
  advanceJailDay,
  advanceOneYear,
  applyAsramaFastTrack,
  attemptSteal,
  buildUniLdrEvent,
  buyRide,
  canEnterNeighbourHouse,
  createInitialLife,
  divorceSpouse,
  driveOut,
  ensurePrisonerCase,
  enterInterior,
  feedAnimal,
  getBirthOrderLabel,
  getChapterForAge,
  getEligibleUniCourses,
  getSpmGrade,
  harvestPlot,
  haveChild,
  interactFarmAnimal,
  interactNeighbour,
  openLawyerCaseEvent,
  petAnimal,
  plantCrop,
  playWithPet,
  proposeToNeighbour,
  resolveEventOption,
  restAtHome,
  selectJob,
  startDating,
  upgradeCar,
  upgradeHouse,
  waterPlot,
} from './lifeSim';

function makeRng(seq: number[]): () => number {
  let i = 0;
  return () => {
    const v = seq[i % seq.length];
    i += 1;
    return v;
  };
}

test('createInitialLife differentiates B40, M40, T20, and T1 homes, cars, gardens, and parent jobs', () => {
  const b40 = createInitialLife('guy', makeRng([0.2, 0.5]), 'B40');
  assert.equal(b40.houseTier, 0);
  assert.equal(b40.carTier, 0);
  assert.equal(b40.garden.length, 2);
  assert.equal(b40.schoolType, 'gov_school');
  assert.equal(b40.motherJob, 'Peniaga Nasi Lemak Tepi Jalan');
  assert.ok(b40.fatherJob && b40.fatherJob.length > 3);
  assert.equal(driveOut(b40).ok, false);

  const m40 = createInitialLife('girl', makeRng([0.2, 0.5]), 'M40');
  assert.equal(m40.houseTier, 1);
  assert.equal(m40.carTier, 1);
  assert.equal(m40.garden.length, 4);

  const t20 = createInitialLife('guy', makeRng([0.2, 0.5]), 'T20');
  assert.equal(t20.houseTier, 2);
  assert.equal(t20.carTier, 3);
  assert.equal(t20.garden.length, 6);

  const t1 = createInitialLife('girl', makeRng([0.1, 0.2, 0.3, 0.4, 0.8]), 'T1');
  assert.equal(t1.houseTier, 3);
  assert.equal(t1.carTier, 4);
  assert.equal(t1.garden.length, 8);
  assert.equal(t1.schoolType, 'top_private');
  assert.ok(t1.familySize >= 1 && t1.familySize <= 5);
  assert.ok(t1.birthOrder >= 1 && t1.birthOrder <= t1.familySize);
  assert.equal(getBirthOrderLabel(1, 1), 'Anak tunggal');
  assert.equal(getBirthOrderLabel(1, 4), 'Anak sulung (4 beradik)');
  assert.equal(getBirthOrderLabel(4, 4), 'Anak bongsu (ke-4 daripada 4)');
});

test('asrama fast-track jumps to age 17 with good SPM result', () => {
  const state = createInitialLife('guy', makeRng([0.2, 0.5]), 'M40');
  applyAsramaFastTrack(state);
  assert.equal(state.age, 17);
  assert.equal(state.fastTrackedAsrama, true);
  assert.ok(state.spmPoints >= 84);
  assert.ok(state.spmGrade?.includes('A+'));
  assert.equal(state.activeEvent?.kind, 'spm_result');
  assert.ok(getEligibleUniCourses(state).length >= 3);
});

test('SPM grades map poor choices to low education and strong choices to honours', () => {
  assert.equal(getSpmGrade(20).education, 'none');
  assert.equal(getSpmGrade(45).education, 'spm_pass');
  assert.equal(getSpmGrade(65).education, 'spm_good');
  assert.equal(getSpmGrade(90).education, 'honours');
});

test('harder relationships lock neighbour houses under 80% and support teen dating + Uni LDR', () => {
  const state = createInitialLife('guy', makeRng([0.3]), 'M40');
  state.age = 15;
  const qistina = state.neighbours.find((n) => n.name.includes('Qistina')) ?? state.neighbours.find((n) => !n.isKid && n.gender === 'girl')!;
  qistina.relationship = 20;
  qistina.romance = 10;

  assert.equal(canEnterNeighbourHouse(state, qistina.id), false);
  assert.equal(enterInterior(state, 'neighbour', `Rumah ${qistina.name}`, qistina.id).ok, false);

  // Diminishing returns on repeated chatting
  const before = qistina.relationship;
  interactNeighbour(state, qistina.id, 'talk');
  const firstGain = qistina.relationship - before;
  for (let i = 0; i < 4; i++) interactNeighbour(state, qistina.id, 'talk');
  const afterSpam = qistina.relationship;
  interactNeighbour(state, qistina.id, 'talk');
  assert.ok(qistina.relationship - afterSpam <= firstGain);

  // Unlock at 80%
  qistina.relationship = 82;
  assert.equal(canEnterNeighbourHouse(state, qistina.id), true);
  assert.equal(enterInterior(state, 'neighbour', `Rumah ${qistina.name}`, qistina.id).ok, true);

  // Teen dating unlocked at age 15 with >= 80%
  assert.equal(startDating(state, qistina.id).ok, true);
  assert.equal(state.activePartnerId, qistina.id);

  // Age 18 Uni LDR event
  state.age = 18;
  const ldrEv = buildUniLdrEvent(state);
  assert.ok(ldrEv);
  assert.equal(ldrEv.kind, 'uni_ldr');
  state.activeEvent = ldrEv;
  resolveEventOption(state, 'keep-ldr');
  assert.equal(qistina.isLdr, true);
});

test('guy can marry up to 4 wives while girl can marry 1, and rejection preserves life', () => {
  const guy = createInitialLife('guy', makeRng([0.05]), 'T1');
  guy.age = 27;
  guy.neighbours.forEach(n=>{n.age+=27;n.isKid=false;n.isTeen=false;});
  const girlNeighbours = guy.neighbours.filter((n) => n.gender === 'girl' && !n.isKid && n.isSingle);
  assert.ok(girlNeighbours.length >= 3);

  assert.equal(proposeToNeighbour(guy, girlNeighbours[0].id, () => 0.05).accepted, true);
  assert.equal(proposeToNeighbour(guy, girlNeighbours[1].id, () => 0.05).accepted, true);
  assert.equal(proposeToNeighbour(guy, girlNeighbours[2].id, () => 0.05).accepted, true);
  assert.equal(guy.spouses.length, 3);

  const kid = haveChild(guy, guy.spouses[0].id, () => 0.3);
  assert.equal(kid.ok, true);
  assert.equal(guy.children.length, 1);

  assert.equal(divorceSpouse(guy, guy.spouses[0].id, 'Irreconcilable'), true);
  assert.equal(guy.spouses.length, 2);
  assert.equal(guy.exes.length, 1);

  const unlucky = createInitialLife('girl', makeRng([0.5]), 'M40');
  unlucky.age = 26;
  const boyNeighbour = unlucky.neighbours.find((n) => n.gender === 'guy' && !n.isKid && n.isSingle)!;
  const rej = proposeToNeighbour(unlucky, boyNeighbour.id, () => 0.99);
  assert.equal(rej.accepted, false);
  assert.equal(unlucky.alive, true);
  assert.equal(unlucky.deathSummary, null);
  assert.equal(unlucky.age,26);
});

test('upgrades for house, car, ride, job, and gardening expand plots and update state', () => {
  const state = createInitialLife('girl', makeRng([0.3]), 'B40');
  state.stats.money = 200000;
  state.educationLevel = 'degree';

  assert.equal(state.garden.length, 2);
  assert.equal(buyRide(state, 'scooter'), true);
  assert.equal(state.ride, 'scooter');

  assert.equal(upgradeHouse(state, 2), true);
  assert.equal(state.houseTier, 2);
  assert.ok(state.garden.length >= 6);

  assert.equal(upgradeCar(state, 2), true);
  assert.equal(state.carTier, 2);

  assert.equal(selectJob(state, 'engineer'), true);
  assert.equal(state.currentJobId, 'engineer');

  const emptyPlot = state.garden.find((p) => p.cropId === null)!;
  assert.equal(plantCrop(state, emptyPlot.id, 'chili'), true);
  for (let i = 0; i < 6; i++) waterPlot(state, emptyPlot.id);
  const beforeCash = state.stats.money;
  assert.equal(harvestPlot(state, emptyPlot.id), true);
  assert.ok(state.stats.money > beforeCash);
  assert.equal(state.harvestsCount, 1);
});

test('theft leads to lokap jail, countdown, and courthouse trial', () => {
  const state = createInitialLife('guy', makeRng([0.2]), 'B40');
  state.age = 20;
  state.stats.money = 2000;

  // Guaranteed caught (rng returns 0.05 < catchChance)
  const caught = attemptSteal(state, 'Deretan Kedai', () => 0.05);
  assert.equal(caught.caught, true);
  assert.equal(state.isThief, true);
  assert.equal(state.jail.inJail, true);
  assert.equal(state.insideInterior?.kind, 'jail');

  while (state.jail.daysLeft > 0) {
    advanceJailDay(state);
  }
  assert.equal(state.activeEvent?.kind, 'court_trial');
  resolveEventOption(state, 'private-lawyer');
  assert.equal(state.jail.inJail, false);
});

test('lawyer sabotage schedules revenge ambush ending in murdered death', () => {
  const state = createInitialLife('guy', makeRng([0.3]), 'T20');
  state.age = 25;
  state.educationLevel = 'degree';
  assert.equal(selectJob(state, 'lawyer'), true);
  ensurePrisonerCase(state);
  assert.ok(state.prisonerCase);

  const opened = openLawyerCaseEvent(state);
  assert.equal(opened.ok, true);
  assert.equal(state.activeEvent?.kind, 'lawyer_case');

  resolveEventOption(state, 'sabotage');
  assert.ok(state.revengePendingAge !== null);

  // Fast-forward to revenge ambush age
  state.age = state.revengePendingAge! - 1;
  advanceOneYear(state, () => 0.5);
  assert.equal(state.activeEvent?.kind, 'revenge_ambush');
  const firstOption = state.activeEvent!.options[0];
  resolveEventOption(state, firstOption.id);
  assert.equal(state.alive, false);
  assert.equal(state.deathSummary?.cause, 'murdered');
});

test('max age caps at 101 and early death can happen at 46+ with poor health', () => {
  const elder = createInitialLife('guy', () => 0.99, 'T20');
  elder.age = 100;
  elder.stats.health = 95;
  advanceOneYear(elder, () => 0.99);
  assert.equal(elder.age, 101);
  assert.equal(elder.alive, false);
  assert.equal(elder.deathSummary?.cause, 'max_age_101');

  const unhealthy = createInitialLife('guy', () => 0.01, 'B40');
  unhealthy.age = 46;
  unhealthy.stats.health = 10;
  unhealthy.stats.stress = 90;
  advanceOneYear(unhealthy, () => 0.01);
  assert.equal(unhealthy.alive, false);
  assert.equal(unhealthy.deathSummary?.cause, 'early_death');
});

test('stray cats, dogs, and farm livestock (cows & goats) can be cared for', () => {
  const state = createInitialLife('girl', () => 0.4, 'M40');
  const oyen = state.pets.find((p) => p.species === 'cat')!;
  assert.ok(oyen);
  assert.equal(oyen.adopted, false);
  assert.equal(adoptPet(state, oyen.id).ok, false);
  assert.equal(petAnimal(state, oyen.id).ok, true);
  assert.equal(feedAnimal(state, oyen.id).ok, true);
  assert.ok(oyen.affection >= 50);
  assert.equal(adoptPet(state, oyen.id).ok, true);
  assert.equal(oyen.adopted, true);

  const cow = state.farmAnimals.find((a) => a.species === 'cow')!;
  const goat = state.farmAnimals.find((a) => a.species === 'goat')!;
  assert.ok(cow && goat);
  const cashBefore = state.stats.money;
  assert.equal(interactFarmAnimal(state, cow.id, 'milk').ok, true);
  assert.ok(state.stats.money > cashBefore);
  assert.equal(interactFarmAnimal(state, goat.id, 'feed').ok, true);
  assert.equal(interactFarmAnimal(state, goat.id, 'pet').ok, true);

  const baseState = createInitialLife('girl', () => 0.4, 'M40');
  baseState.garden[0].progress = 10;
  state.garden[0].progress = 10;
  advanceGardenGrowth(baseState, 5);
  advanceGardenGrowth(state, 5);
  assert.ok(state.garden[0].progress > baseState.garden[0].progress);
});

test('proximity actions and BM story chapters work accurately', () => {
  const state = createInitialLife('guy', () => 0.4, 'M40');
  state.stats.stress = 40;
  state.stats.health = 70;
  state.stats.money = 500;

  assert.ok(getChapterForAge(7, 0).includes('Bab 1'));
  assert.ok(getChapterForAge(15, 0).includes('Bab 2'));
  assert.ok(getChapterForAge(19, 3).includes('Bab 3'));
  assert.ok(getChapterForAge(30, 0).includes('Bab 4'));
  assert.ok(getChapterForAge(50, 0).includes('Bab 5'));
  assert.ok(getChapterForAge(80, 0).includes('Bab 6'));

  const pet = state.pets[0];
  assert.equal(playWithPet(state, pet.id).ok, true);
  assert.ok(pet.affection > 15);

  const n = state.neighbours[0];
  const prevRep = state.stats.reputation;
  assert.equal(interactNeighbour(state, n.id, 'help').ok, true);
  assert.ok(state.stats.reputation > prevRep);

  assert.equal(restAtHome(state).ok, true);
  assert.ok(state.stats.health > 70);

  const prevMoney = state.stats.money;
  assert.equal(driveOut(state).ok, true);
  assert.equal(state.stats.money, prevMoney - 40);
});

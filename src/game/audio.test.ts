import test from 'node:test';
import assert from 'node:assert/strict';
import {SOFT_CUES,SOFT_MASTER_GAIN} from './audio';
import {WORLD_LANDMARKS} from './worldData';
test('every game sound uses quiet rounded notes rather than sharp treble',()=>{
 assert.ok(SOFT_MASTER_GAIN<=.4);
 for(const cue of Object.values(SOFT_CUES)){
  assert.ok(cue.notes.length<=3);
  for(const note of cue.notes){assert.ok(note.hz<=750);assert.ok((note.endHz??note.hz)<=750);assert.ok(note.level*SOFT_MASTER_GAIN<.02);assert.ok(note.seconds>=.065);}
 }
 assert.ok(SOFT_CUES.step.notes[0].level<SOFT_CUES.click.notes[0].level);
 assert.ok(SOFT_CUES.talk.cooldown>=.3);
 assert.ok(new Set(Object.values(SOFT_CUES).flatMap(c=>c.notes.map(n=>n.timbre))).size>=4);
});
test('nasi lemak map description does not expose the family-income branch',()=>{
 const lm=WORLD_LANDMARKS.nasi_lemak;assert.doesNotMatch(lm.desc,/B40|ibu|jika/i);assert.match(lm.desc,/nasi lemak/i);
});

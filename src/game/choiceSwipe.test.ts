import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classifyChoiceSwipe,nextChoiceIndex} from './choiceSwipe';
test('horizontal swipes browse both ways, not confirm',()=>{
 assert.equal(classifyChoiceSwipe('browse',-100,10,320),'next');
 assert.equal(classifyChoiceSwipe('browse',90,-12,320),'previous');
 assert.equal(classifyChoiceSwipe('browse',4,-100,320),'none');
});
test('short and vertical or diagonal gestures do not browse',()=>{
 assert.equal(classifyChoiceSwipe('browse',-30,4,320),'none');
 assert.equal(classifyChoiceSwipe('browse',-80,100,320),'none');
 assert.equal(classifyChoiceSwipe('browse',-100,90,320),'none');
});
test('only deliberate upward movement on the confirmation handle chooses',()=>{
 assert.equal(classifyChoiceSwipe('confirm',5,-80,320),'confirm');
 assert.equal(classifyChoiceSwipe('confirm',5,-35,320),'none');
 assert.equal(classifyChoiceSwipe('confirm',5,80,320),'none');
 assert.equal(classifyChoiceSwipe('confirm',-90,-60,320),'none');
});
test('first and last options have safe bounds',()=>{
 assert.equal(nextChoiceIndex(0,4,'previous'),0);
 assert.equal(nextChoiceIndex(3,4,'next'),3);
 assert.equal(nextChoiceIndex(0,4,'next'),1);
 assert.equal(nextChoiceIndex(3,4,'previous'),2);
 assert.equal(nextChoiceIndex(0,1,'next'),0);
});

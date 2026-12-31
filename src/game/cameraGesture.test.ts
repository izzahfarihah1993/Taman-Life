import test from 'node:test';
import assert from 'node:assert/strict';
import {CameraGesture,boundedZoom,boundedPitch} from '../three/cameraGesture';
test('tap-to-walk still works and a drag never becomes a walk on release',()=>{
 const g=new CameraGesture();
 g.start(1,{x:100,y:100});assert.equal(g.move(1,{x:102,y:101},true).yaw,0);assert.equal(g.end(1),true);
 g.start(1,{x:100,y:100});const d=g.move(1,{x:155,y:108},true);assert.ok(d.yaw<-.5);assert.ok(d.pitch>0);assert.equal(g.end(1),false);
 g.start(1,{x:100,y:100});g.move(1,{x:100,y:140},true);assert.equal(g.end(1),false);
});
test('two finger pinch changes distance and neither finger triggers a ground tap',()=>{
 const g=new CameraGesture();g.start(1,{x:100,y:100});g.start(2,{x:200,y:100});
 const spread=g.move(2,{x:250,y:100},true);assert.ok(spread.zoomFactor<1);assert.ok(boundedZoom(16,spread.zoomFactor)<16);
 const close=g.move(2,{x:170,y:100},true);assert.ok(close.zoomFactor>1);assert.equal(g.end(2),false);assert.equal(g.end(1),false);
 g.start(3,{x:5,y:5});assert.equal(g.end(3,true),false);
 assert.equal(boundedZoom(16,.001),8.5);assert.equal(boundedZoom(16,100),30);assert.equal(boundedPitch(5),1.03);
});

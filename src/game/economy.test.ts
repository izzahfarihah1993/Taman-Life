import assert from 'node:assert/strict';
import test from 'node:test';
import {PART_TIME_JOBS,UNI_COURSES} from './content';
import {createInitialLife,advanceOneYear,buyRide,selectPartTimeJob,partTimeRequirement,partTimeNetPay,tuitionFunding,projectedSalary,awardChildAllowance,applyAsramaFastTrack} from './lifeSim';
test('part-time options expose wages and have distinct requirements',()=>{
 assert.equal(PART_TIME_JOBS.length,10);assert.ok(PART_TIME_JOBS.every(p=>p.payPerYear>0&&p.minAge>=16));
 const life=createInitialLife('guy',()=>.2,'B40');
 assert.equal(selectPartTimeJob(life,'stall'),false);life.age=16;
 assert.equal(selectPartTimeJob(life,'stall'),true);assert.equal(selectPartTimeJob(life,'rider'),false);
 assert.equal(selectPartTimeJob(life,'unknown'),false);
});
test('rider needs actual motorcycle, not bicycle, electric scooter or family car',()=>{
 const life=createInitialLife('guy',()=>.2,'B40');life.age=20;life.stats.money=10000;life.carTier=2;
 const rider=PART_TIME_JOBS.find(p=>p.id==='rider')!;
 assert.match(partTimeRequirement(life,rider)!,/motosikal/);assert.equal(selectPartTimeJob(life,'rider'),false);
 buyRide(life,'bike');assert.equal(selectPartTimeJob(life,'rider'),false);
 buyRide(life,'scooter');assert.equal(selectPartTimeJob(life,'rider'),false);
 const before=life.stats.money;assert.equal(buyRide(life,'motor'),true);assert.equal(life.stats.money,before-4200);
 assert.equal(selectPartTimeJob(life,'rider'),true);
 // Riding a bicycle after purchase doesn't take away motorcycle ownership.
 buyRide(life,'bike');assert.equal(partTimeRequirement(life,rider),null);
 const afterBike=life.stats.money;buyRide(life,'motor');assert.equal(life.stats.money,afterBike);
 assert.equal(partTimeNetPay(rider),7800);
});
test('part-time wages are paid exactly once per year outside university',()=>{
 const life=createInitialLife('girl',()=>.2,'B40');life.age=28;life.stats.money=0;
 assert.equal(selectPartTimeJob(life,'stall'),true);advanceOneYear(life,()=>.99);
 assert.equal(life.stats.money,3600);assert.equal(life.partTimeJobId,'stall');
});
test('wealthy parents provide a clear head start while low income player can work up',()=>{
 const poor=createInitialLife('girl',()=>.2,'B40'),rich=createInitialLife('girl',()=>.2,'T20');
 poor.age=17;rich.age=17;poor.stats.money=0;rich.stats.money=0;
 advanceOneYear(poor,()=>.99);advanceOneYear(rich,()=>.99);
 assert.equal(poor.ownsMotor,false);assert.equal(rich.ownsMotor,true);assert.ok(rich.stats.money>poor.stats.money+6000);
 assert.equal(selectPartTimeJob(poor,'rider'),false);assert.equal(selectPartTimeJob(rich,'rider'),true);
 const course=UNI_COURSES[0];poor.spmPoints=50;rich.spmPoints=50;assert.equal(tuitionFunding(poor,course).ownFee,course.tuitionPerYear);assert.equal(tuitionFunding(rich,course).ownFee,0);
 poor.spmPoints=86;assert.equal(tuitionFunding(poor,course).ownFee,0);
 assert.ok(projectedSalary(rich,{id:'test',title:'Test',sector:'test',salaryPerYear:10000,minEducation:'none',stress:0,reputationGain:0,description:'test'})>10000);
});
test('unfunded university fee becomes explicit debt, not silently free',()=>{
 const life=createInitialLife('girl',()=>.2,'B40');life.age=18;life.stats.money=0;life.spmPoints=50;life.uniCourseId=UNI_COURSES[0].id;life.uniYearsLeft=3;
 advanceOneYear(life,()=>.99);
 assert.equal(life.educationDebt,UNI_COURSES[0].tuitionPerYear);assert.equal(life.stats.money,0);
});

test('child family savings are paid only at ages 9, 11, 13, 15 and 17 for each bracket',()=>{
 for(const [bracket,amount] of [['B40',10000],['M40',25000],['T20',35000],['T1',50000]] as const){
  const life=createInitialLife('girl',()=>.2,bracket);
  const starting=life.stats.money;
  for(let age=8;age<=17;age++){
   life.activeEvent=null;const before=life.stats.money;advanceOneYear(life,()=>.99);
   assert.equal(life.age,age);assert.equal(life.stats.money-before,age%2===1?amount:0,bracket+' at age '+age);
  }
  assert.equal(life.stats.money-starting,5*amount);
  life.activeEvent=null;const before=life.stats.money;advanceOneYear(life,()=>.99);
  assert.equal(life.age,18);assert.equal(life.log.filter(l=>l.text.startsWith('Duit simpanan daripada keluarga')).length,5);
  assert.ok(life.stats.money-before<amount,'No extra childhood lump sum at 18');
 }
});
test('asrama fast-track counts only the two skipped eligible childhood payments, and does not double-pay',()=>{
 const life=createInitialLife('guy',()=>.2,'M40');life.age=12;advanceOneYear(life,()=>.99);assert.equal(life.age,13);
 const before=life.stats.money;applyAsramaFastTrack(life);assert.equal(life.age,17);assert.equal(life.stats.money-before,50000);
 assert.equal(awardChildAllowance(life,13,17),0);
});
test('no large childhood family transfer when both parents have passed away',()=>{
 const life=createInitialLife('girl',()=>.2,'T20');life.age=8;life.family.filter(f=>f.relation==='father'||f.relation==='mother').forEach(f=>f.alive=false);
 const before=life.stats.money;advanceOneYear(life,()=>.99);assert.equal(life.stats.money,before);
});

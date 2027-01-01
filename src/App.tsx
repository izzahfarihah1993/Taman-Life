import { useCallback, useEffect, useRef, useState } from 'react';
import { EndModal, PauseModal } from './components/EndModal';
import { EventModal } from './components/EventModal';
import { CardTapFeedback } from './components/CardTapFeedback';
import { HudOverlay, type DockTab } from './components/HudOverlay';
import { TitleScreen } from './components/TitleScreen';
import { sound } from './game/audio';
import {isTyping} from './three/cameraGesture';
import {tryForBaby,adoptOutChild,marryAdultChild} from './game/lifeCycle';
import {openTamanMoment} from './game/tamanMoments';
import { connectCatalogue } from './game/matchCatalogue';
import {
  adoptPet,
  advanceGardenGrowth,
  advanceJailDay,
  advanceOneYear,
  attemptSteal,
  buyRide,
  createInitialLife,
  divorceSpouse,
  doHealthyActivity,
  driveOut,
  enterInterior,
  exitInterior,
  feedAnimal,
  getBusFare,
  harvestPlot,
  interactFamilyMember,
  interactFarmAnimal,
  interactNeighbour,
  loadBestRecord,
  meetOnline,
  endDating,
  spendQualityTime,
  openLawyerCaseEvent,
  petAnimal,
  plantCrop,
  playWithPet,
  proposeToNeighbour,
  resolveEventOption,
  restAtHome,
  saveBestRecord,
  selectJob,
  selectPartTimeJob,
  startDating,
  upgradeCar,
  upgradeHouse,
  visitLandmarkAction,
  waterPlot,
} from './game/lifeSim';
import type {
  BestRecord,
  CarTier,
  CropId,
  GamePhase,
  Gender,
  HouseTier,
  InteriorKind,
  LifeState,
  RideType,
} from './game/types';
import { WORLD_LANDMARKS, type LandmarkId } from './game/worldData';
import { TamanWorld, type NearbyInteractable } from './three/TamanWorld';

function cloneState(s: LifeState): LifeState {
  return {
    ...s,
    stats: { ...s.stats },
    garden: s.garden.map((p) => ({ ...p })),
    family: s.family.map((f) => ({ ...f })),
    spouses: s.spouses.map((sp) => ({ ...sp })),
    exes: s.exes.map((ex) => ({ ...ex })),
    children: s.children.map((c) => ({ ...c })),
    memorials:s.memorials.map(m=>({...m})),widowed:s.widowed.map(sp=>({...sp})),pregnancy:s.pregnancy?{...s.pregnancy,spouse:{...s.pregnancy.spouse}}:null,
    neighbours: s.neighbours.map((n) => ({ ...n })),
    pets: s.pets.map((p) => ({ ...p })),
    farmAnimals: s.farmAnimals.map((a) => ({ ...a })),
    jail: { ...s.jail },
    prisonerCase: s.prisonerCase ? { ...s.prisonerCase } : null,
    insideInterior: s.insideInterior ? { ...s.insideInterior } : null,
    log: [...s.log],
    seenEvents: [...s.seenEvents],
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<TamanWorld | null>(null);

  const [selectedGender, setSelectedGender] = useState<Gender>('girl');
  const [phase, setPhase] = useState<GamePhase>('title');
  const [life, setLife] = useState<LifeState>(() => createInitialLife('girl'));
  const [best, setBest] = useState<BestRecord>(() => loadBestRecord());
  const [timeSpeed, setTimeSpeed] = useState<0 | 1 | 2>(0);
  const [muted, setMuted] = useState(false);
  const [nearby, setNearby] = useState<NearbyInteractable | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DockTab>('life');
  const [jodohRequest,setJodohRequest]=useState(0);
  const [memorialRequest,setMemorialRequest]=useState(0);
  const [dockOpen, setDockOpen] = useState(true);
  const [noticeVersion,setNoticeVersion]=useState(0);

  const lifeRef = useRef<LifeState>(life);
  const phaseRef = useRef<GamePhase>(phase);
  const timeSpeedRef = useRef<0 | 1 | 2>(timeSpeed);
  const nearbyRef = useRef<NearbyInteractable | null>(nearby);

  lifeRef.current = life;
  phaseRef.current = phase;
  timeSpeedRef.current = timeSpeed;
  nearbyRef.current = nearby;

  const commitLife = useCallback((mutator: (draft: LifeState) => void) => {
    const next = cloneState(lifeRef.current);
    // Distinguish a fresh action message from unrelated state/clock ticks, even
    // when the player performs the same action twice.
    const priorNotice=next.lastToast;
    next.lastToast=null;
    mutator(next);
    if(next.lastToast!==null)setNoticeVersion(v=>v+1);
    else next.lastToast=priorNotice;
    if(next.age>=26&&next.alive&&next.spouses.length<lifeRef.current.spouses.length){
      setActiveTab('romance');setDockOpen(true);setMenuOpen(false);setJodohRequest(v=>v+1);
    }
    if (!next.alive && next.deathSummary) {
      const updatedBest = saveBestRecord(next.deathSummary);
      setBest(updatedBest);
      next.deathSummary.isNewBestAge = next.deathSummary.finalAge >= updatedBest.bestAge;
      next.deathSummary.isNewBestWorth = next.deathSummary.netWorth >= updatedBest.bestNetWorth;
      setMenuOpen(false);
      setPhase('gameover');
    }
    lifeRef.current = next;
    setLife(next);
    worldRef.current?.syncState(next);
  }, []);

  useEffect(()=>{if(!menuOpen)worldRef.current?.endInteraction();},[menuOpen]);

  useEffect(() => {
    document.body.dataset.state = phase;
    worldRef.current?.setPhase(phase);
  }, [phase]);

  // Mount isolated Three.js canvas once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;
    const world = new TamanWorld(container, {
      onInteriorAction: (action) => {
        commitLife((d) => {
          const kind=d.insideInterior?.kind;
          if(action==='clinic' && kind==='hospital') {
            const result=doHealthyActivity(d,'clinic');d.lastToast=result.message;
          } else if((action==='study_school'&&kind==='school')||(action==='study_library'&&kind==='library')) {
            const result=visitLandmarkAction(d,d.insideInterior!.label,action);d.lastToast=result.message;
          }
          sound.playClick();
        });
      },
      onInteractionEnd:()=>setMenuOpen(false),
      onNearbyChange: (n) => {
        setNearby(n);
        if(world.isInteracting())return;
        if (!n) {
          setMenuOpen(false);
        } else if (!world.isAutoWalking()) {
          if (n.kind === 'neighbour') {
            const cur = lifeRef.current;
            if (cur.activeFocusNeighbourId !== n.id) {
              const next = cloneState(cur);
              next.activeFocusNeighbourId = n.id;
              lifeRef.current = next;
              setLife(next);
            }
          }
          // A nearby prompt is a suggestion, not a commitment. Only an explicit
          // card, character tap, E, or chosen walking destination starts a hold.
          setMenuOpen(false);
        }
      },
      onArriveInteractable: (n) => {
        setNearby(n);
        if (n.kind === 'neighbour') {
          const cur = lifeRef.current;
          if (cur.activeFocusNeighbourId !== n.id) {
            const next = cloneState(cur);
            next.activeFocusNeighbourId = n.id;
            lifeRef.current = next;
            setLife(next);
          }
        }
        setMenuOpen(true);
        sound.playClick();
      },
    });
    worldRef.current = world;
    world.syncState(lifeRef.current);

    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  const startNewLife = useCallback(
    (genderOverride?: Gender) => {
      const g = genderOverride ?? selectedGender;
      const fresh = createInitialLife(g);
      lifeRef.current = fresh;
      setLife(fresh);
      setTimeSpeed(0);
      setActiveTab('life');
      setJodohRequest(0);setMemorialRequest(0);
      setDockOpen(!window.matchMedia('(max-width: 620px), (pointer: coarse)').matches);
      setMenuOpen(false);
      setNearby(null);
      setPhase('playing');
      document.body.dataset.state = 'playing';
      (document.activeElement as HTMLElement | null)?.blur?.();
      worldRef.current?.resetPlayerPosition();
      worldRef.current?.syncState(fresh);
      sound.playStart();
    },
    [selectedGender],
  );

  // Leave a clear world view when a handheld first rotates to a short landscape screen.
  useEffect(()=>{
    const isShortLandscape=()=>window.matchMedia('(pointer: coarse)').matches&&window.innerWidth>window.innerHeight&&window.innerHeight<=520;
    let wasShort=isShortLandscape();
    const onResize=()=>{const short=isShortLandscape();if(short&&!wasShort&&phaseRef.current==='playing')setDockOpen(false);wasShort=short;};
    window.addEventListener('resize',onResize);return ()=>window.removeEventListener('resize',onResize);
  },[]);

  // ?autostart=1 support
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startNewLife('girl');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Slow cozy life clock (1 Hz discrete updates)
  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = window.setInterval(() => {
      const speed = timeSpeedRef.current;
      const cur = lifeRef.current;
      if (speed === 0 || !cur.alive || cur.activeEvent) return;

      commitLife((draft) => {
        advanceGardenGrowth(draft, speed === 2 ? 2.2 : 1.0);
        if (!draft.jail.inJail) {
          draft.yearProgress += speed === 2 ? 0.1 : 0.042;
          if (draft.yearProgress >= 1) {
            advanceOneYear(draft);
            sound.playYearChime();
          }
        }
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, commitLife]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if(isTyping(e.target))return;
      const k = e.key.toLowerCase();
      if (phaseRef.current === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startNewLife();
        return;
      }
      if (k === 'm') {
        setMuted(sound.toggleMute());
        return;
      }
      if (k === 'escape' || k === 'p') {
        if (menuOpen) {
          worldRef.current?.endInteraction();
          setMenuOpen(false);
          return;
        }
        if (phaseRef.current === 'playing' && !lifeRef.current.activeEvent) {
          setPhase('paused');
        } else if (phaseRef.current === 'paused') {
          setPhase('playing');
        }
        return;
      }
      if (phaseRef.current === 'playing' && !lifeRef.current.activeEvent) {
        if (k === 'e' && nearbyRef.current) {
          sound.playClick();
          if(menuOpen){worldRef.current?.endInteraction();setMenuOpen(false);}
          else if(!worldRef.current?.openInteraction(nearbyRef.current))worldRef.current?.walkToInteractable(nearbyRef.current.kind,nearbyRef.current.id);
        }
        if (k === 'h') setDockOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [startNewLife, menuOpen]);

  return (
    <main className="game-viewport relative overflow-hidden bg-[#cbe3ef]">
      <div
        ref={canvasMountRef}
        data-testid="taman-canvas"
        className="absolute inset-0 h-full w-full"
      />

      {phase === 'title' && (
        <TitleScreen
          gender={selectedGender}
          onSelectGender={(g) => {
            sound.playClick();
            setSelectedGender(g);
          }}
          onStart={() => startNewLife()}
          best={best}
        />
      )}

      {(phase === 'playing' || phase === 'paused') && (
        <HudOverlay
          life={life}
          noticeVersion={noticeVersion}
          timeSpeed={timeSpeed}
          muted={muted}
          nearby={nearby}
          menuOpen={menuOpen}
          activeTab={activeTab}
          dockOpen={dockOpen}
          onRotateCamera={direction=>worldRef.current?.rotateCamera(direction)}
          onZoomCamera={direction=>worldRef.current?.zoomCamera(direction)}
          onResetCamera={()=>worldRef.current?.resetCamera()}
          onMoveDirection={(direction,pressed)=>worldRef.current?.setVirtualMove(direction,pressed)}
          onSetTab={(t) => {
            sound.playClick();
            setActiveTab(t);
            worldRef.current?.cancelInteractionSelection();
            setMenuOpen(false);
            setDockOpen(true);
          }}
          onToggleDock={() => {
            sound.playClick();
            setDockOpen((o) => !o);
          }}
          onSetTimeSpeed={(s) => {
            sound.playClick();
            setTimeSpeed(s);
          }}
          onAdvanceYear={() => {
            if (lifeRef.current.activeEvent) return;
            sound.playYearChime();
            commitLife((d) => advanceOneYear(d));
          }}
          onToggleMute={() => setMuted(sound.toggleMute())}
          onPause={() => setPhase('paused')}
          onRestart={() => startNewLife()}
          onOpenNearbyMenu={() => {
            if (nearbyRef.current) {
              sound.playClick();
              const chosen=nearbyRef.current;
              if(!worldRef.current?.openInteraction(chosen))worldRef.current?.walkToInteractable(chosen.kind,chosen.id);
            }
          }}
          onCloseNearbyMenu={() => {
            sound.playClick();
            worldRef.current?.endInteraction();
            setMenuOpen(false);
          }}
          onWalkTo={(kind, id) => {
            sound.playClick();
            setMenuOpen(false);
            worldRef.current?.walkToInteractable(kind, id);
          }}
          onEndDating={id=>commitLife(d=>{const res=endDating(d,id);d.lastToast=res.message;})}
          onQualityTime={id=>commitLife(d=>{const res=spendQualityTime(d,id);d.lastToast=res.message;if(res.ok)sound.playLove();})}
          jodohRequest={jodohRequest} memorialRequest={memorialRequest}
          onTamanMoment={()=>commitLife(d=>{if(openTamanMoment(d))sound.playTalk();})}
          onAdoptOut={id=>commitLife(d=>{const res=adoptOutChild(d,id);d.lastToast=res.message;})}
          onMarryChild={(id,partnerId)=>commitLife(d=>{const res=marryAdultChild(d,id,partnerId);d.lastToast=res.message;if(res.ok)sound.playLove();})}
          onConnectCatalogue={id=>commitLife(d=>{const res=connectCatalogue(d,id);d.lastToast=res.message;if(res.ok)sound.playTalk();})}
          onMeetOnline={()=>commitLife(d=>{const res=meetOnline(d);d.lastToast=res.message;if(res.ok)sound.playTalk();else sound.playBad();})}
          onFocusNeighbour={(id) => {
            commitLife((d) => {
              d.activeFocusNeighbourId = id;
            });
          }}
          onDoActivity={(a) => {
            commitLife((d) => {
              const res = doHealthyActivity(d, a);
              if (res.ok) sound.playClick();
              else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
            worldRef.current?.spawnBurstAtPlayer('#7ad17b');
          }}
          onRestHome={() => {
            commitLife((d) => restAtHome(d));
            sound.playClick();
            worldRef.current?.spawnBurstAtPlayer('#8ecae6');
          }}
          onDriveOut={() => {
            commitLife((d) => {
              const res = driveOut(d);
              if (res.ok) {
                sound.playStart();
                worldRef.current?.spawnBurstAtPlayer('#f5c951');
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onPlant={(plotId, cropId: CropId) => {
            commitLife((d) => {
              if (plantCrop(d, plotId, cropId)) {
                sound.playWater();
                worldRef.current?.spawnBurstAtGarden('#75c46a');
              } else {
                sound.playBad();
              }
            });
          }}
          onWater={(plotId) => {
            commitLife((d) => {
              if (waterPlot(d, plotId)) {
                sound.playWater();
                worldRef.current?.spawnBurstAtGarden('#5bb8e8');
              }
            });
          }}
          onHarvest={(plotId) => {
            commitLife((d) => {
              if (harvestPlot(d, plotId)) {
                sound.playHarvest();
                worldRef.current?.spawnBurstAtGarden('#ebba34');
              }
            });
          }}
          onPet={(petId) => {
            commitLife((d) => {
              const res = petAnimal(d, petId);
              if (res.ok) {
                if (res.species === 'cat') sound.playMeow();
                else sound.playBark();
                worldRef.current?.spawnBurstAtPlayer('#f28aa3');
              }
            });
          }}
          onFeedPet={(petId) => {
            commitLife((d) => {
              const res = feedAnimal(d, petId);
              if (res.ok) {
                if (res.species === 'cat') sound.playMeow();
                else sound.playBark();
                worldRef.current?.spawnBurstAtPlayer('#f5c951');
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onPlayPet={(petId) => {
            commitLife((d) => {
              const res = playWithPet(d, petId);
              if (res.ok) {
                if (res.species === 'cat') sound.playMeow();
                else sound.playBark();
                worldRef.current?.spawnBurstAtPlayer('#7ad17b');
              }
            });
          }}
          onAdoptPet={(petId) => {
            commitLife((d) => {
              const res = adoptPet(d, petId);
              if (res.ok) {
                sound.playAdopt();
                worldRef.current?.spawnBurstAtPlayer('#f28aa3');
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onFarmAction={(animalId, action) => {
            commitLife((d) => {
              const res = interactFarmAnimal(d, animalId, action);
              if (res.ok) {
                if (action === 'milk') sound.playCash();
                else sound.playTalk();
                worldRef.current?.spawnBurstAtPlayer('#a3d977');
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onUpgradeHouse={(tier: HouseTier) => {
            commitLife((d) => {
              if (upgradeHouse(d, tier)) {
                sound.playCash();
                worldRef.current?.spawnBurstAtPlayer('#f5c951');
              } else {
                sound.playBad();
              }
            });
          }}
          onUpgradeCar={(tier: CarTier) => {
            commitLife((d) => {
              if (upgradeCar(d, tier)) {
                sound.playCash();
                worldRef.current?.spawnBurstAtPlayer('#f5c951');
              } else {
                sound.playBad();
              }
            });
          }}
          onBuyRide={(ride: RideType) => {
            commitLife((d) => {
              if (buyRide(d, ride)) {
                sound.playCash();
                worldRef.current?.spawnBurstAtPlayer('#4ecdc4');
              } else {
                sound.playBad();
              }
            });
          }}
          onSelectJob={(jobId) => {
            commitLife((d) => {
              if (selectJob(d, jobId)) sound.playCash();
            });
          }}
          onSelectPartTime={(ptId) => {
            commitLife((d) => {
              selectPartTimeJob(d, ptId);
              sound.playClick();
            });
          }}
          onNeighbourAction={(id, action) => {
            commitLife((d) => {
              d.activeFocusNeighbourId = id;
              const res = interactNeighbour(d, id, action);
              if (res.ok) {
                if (action === 'flirt') sound.playLove();
                else sound.playTalk();
                worldRef.current?.spawnBurstAtPlayer(
                  action === 'flirt' ? '#e87997' : '#f2c14e',
                );
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onFamilyAction={(id, action) => {
            commitLife((d) => {
              const res = interactFamilyMember(d, id, action);
              if (res.ok) {
                sound.playTalk();
                worldRef.current?.spawnBurstAtPlayer('#f2b849');
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onStartDating={(id) => {
            commitLife((d) => {
              d.activeFocusNeighbourId = id;
              const res = startDating(d, id);
              if (res.ok) {
                sound.playLove();
                worldRef.current?.spawnBurstAtPlayer('#eb6e90');
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onPropose={(id) => {
            commitLife((d) => {
              const res = proposeToNeighbour(d, id);
              if (res.accepted) {
                sound.playLove();
                worldRef.current?.spawnBurstAtPlayer('#eb6e90');
              } else if (!d.alive) {
                sound.playRejected();
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onDivorce={(spouseId) => {
            commitLife((d) => {
              if (divorceSpouse(d, spouseId, 'Memilih untuk berpisah')) {
                sound.playBad();
              }
            });
          }}
          onHaveChild={(spouseId) => {
            commitLife((d) => {
              const res = tryForBaby(d,spouseId??d.spouses[0]?.id??'');
              if (res.ok) {
                sound.playLove();
                worldRef.current?.spawnBurstAtPlayer('#f2b849');
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onEnterInterior={(kind: InteriorKind, label: string, neighbourId?: string) => {
            setMenuOpen(false);
            const trial=cloneState(lifeRef.current);
            const res=enterInterior(trial,kind,label,neighbourId);
            if(!res.ok){commitLife(d=>{d.lastToast=res.message;});sound.playBad();return;}
            const enter=()=>{setDockOpen(false);commitLife(d=>{enterInterior(d,kind,label,neighbourId);sound.playClick();});};
            if(worldRef.current)worldRef.current.requestEntrance(kind,neighbourId,enter);else enter();
          }}
          onExitInterior={() => {
            setMenuOpen(false);
            if(lifeRef.current.jail.inJail){commitLife(d=>{d.lastToast='Anda masih ditahan di dalam lokap!';});sound.playBad();return;}
            const leave=()=>{setDockOpen(true);commitLife(d=>{exitInterior(d);sound.playClick();});};
            if(worldRef.current)worldRef.current.requestExit(leave);else leave();
          }}
          onLandmarkAction={(landmark, action) => {
            if(action==='memorial'){setActiveTab('romance');setDockOpen(true);setMenuOpen(false);setMemorialRequest(v=>v+1);}
            commitLife((d) => {
              const res = visitLandmarkAction(d, landmark, action);
              if (res.ok) {
                if (action === 'buy_gift' || action === 'help_ibu') sound.playCash();
                else sound.playClick();
                worldRef.current?.spawnBurstAtPlayer('#7ad17b');
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onBoardBus={(dest: LandmarkId) => {
            setMenuOpen(false);
            let boarded = false;
            commitLife((d) => {
              if (d.jail.inJail) {
                d.lastToast = 'Tidak boleh naik bas semasa dalam lokap!';
                sound.playBad();
                return;
              }
              const fare = getBusFare(d);
              if (d.stats.money < fare) {
                d.lastToast = `Tak cukup wang tambang bas (RM ${fare}).`;
                sound.playBad();
                return;
              }
              d.stats.money -= fare;
              exitInterior(d);
              const lm = WORLD_LANDMARKS[dest];
              d.lastToast = `Tiba di ${lm.name} naik Bas Taman! (-RM ${fare})`;
              boarded = true;
              sound.playStart();
            });
            if (boarded) {
              worldRef.current?.teleportToLandmark(dest);
              worldRef.current?.spawnBurstAtPlayer('#f5c951');
            }
          }}
          onSteal={(sourceLabel: string) => {
            setMenuOpen(false);
            commitLife((d) => {
              const res = attemptSteal(d, sourceLabel);
              if (res.caught) {
                sound.playBad();
              } else if (res.ok) {
                sound.playCash();
                worldRef.current?.spawnBurstAtPlayer('#e6b800');
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
          onAdvanceJailDay={() => {
            commitLife((d) => {
              advanceJailDay(d);
              if (d.activeEvent?.kind === 'court_trial') {
                sound.playYearChime();
              } else {
                sound.playClick();
              }
            });
          }}
          onOpenLawyerCase={() => {
            setMenuOpen(false);
            commitLife((d) => {
              const res = openLawyerCaseEvent(d);
              if (res.ok) {
                sound.playYearChime();
              } else {
                d.lastToast = res.message;
                sound.playBad();
              }
            });
          }}
        />
      )}

      {phase === 'playing' && life.activeEvent && (
        <EventModal
          event={life.activeEvent}
          age={life.age}
          onChoose={(optionId) => {
            sound.playClick();
            commitLife((d) => resolveEventOption(d, optionId));
          }}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          onResume={() => setPhase('playing')}
          onRestart={() => startNewLife()}
          onTitle={() => setPhase('title')}
        />
      )}

      {phase === 'gameover' && life.deathSummary && (
        <EndModal
          summary={life.deathSummary}
          best={best}
          onRespawn={() => startNewLife()}
          onTitle={() => setPhase('title')}
        />
      )}
      <CardTapFeedback/>
    </main>
  );
}

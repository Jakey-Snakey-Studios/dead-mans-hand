// Dead Man's Hand - Vertical Slice 0.1.0 (Jakey Snakey Studios)
// The Dry Creek bank job: turn-based XCOM-style shootout on a Wild West main street.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const VERSION = '0.10.0';
export const CHANGES = [
  ['0.10.0', 'PC first: on a desktop with a strong graphics card the town draws at full screen resolution, with sharper shadows (4096) and sharper textures at an angle, capped at 60 fps. iPads and phones keep their settings.', 'Keyboard play: 1-8 use the action bar (each button shows its number), Tab picks the next lawman, Shift+Tab the next outlaw, Enter ends the turn (in Dead Eye it fires), Esc backs out, M sound. A key list sits at the bottom right on a PC; H hides it.', 'The HUD grows on a 2560x1440 screen. A touch-screen laptop now counts as a PC, not a tablet.'],
  ['0.9.1', 'Mouse pointer hides once a controller or light gun is used; moving the mouse brings it back.'],
  ['0.9.0', 'Full controller play, start to finish. The left stick moves a ground cursor (the white corners in the middle of the screen) with the move path drawn to it: A there selects an outlaw, targets a lawman (A again fires), or picks a tile (A again moves)',
    'D-pad left and right pick any action on the bar and X uses it: Fan Hammer, Quick Draw, Reload, Hunker, Dynamite (aim it with the cursor, A or X throws), Plant Charge, Grab The Money, Ride Out. LB cycles the lawmen, RB the outlaws, B backs out, Back twice ends the turn, Start opens the log, D-pad up Ricochet, D-pad down sound',
    'Hold A to fast-forward the lawmen turn, tap it to skip the camera. The title, the job pick, Changes and Ride Again all work on the pad (Start rides in). PlayStation pads show their own buttons'],
  ['0.8.13', 'Quicker turns: shorter pauses before and after each shot, a quicker Lawmen Turn banner and round shot, and lawmen who do nothing no longer hold the camera. A shot takes about 2 seconds (was 2.5) and the lawmen turn about half as long'],
  ['0.8.12', 'Revolver men keep the gun out once they have fired: they stand, walk and run with it raised in both hands (recorded Mixamo pistol moves), instead of holstering between shots'],
  ['0.8.12', 'A long-gun man hit square from the front doubles over with the gun across him (the big reaction ducked his head into his arms, so an arm went over his hat and the gun swung down)'],
  ['0.8.11', 'A man shot while on overwatch lowers his gun as he reels from the hit and raises it again after (his arms used to stay locked in the aim and fold over his head)'],
  ['0.8.10', 'Overwatch kneel: the free hand now wraps around the gun hand, so revolver men hold the gun in both hands instead of letting the other hand hang open below it'],
  ['0.8.9', 'Thumbs: every hand that holds a gun now lays its thumb down on the grip beside the fingers, instead of sticking straight up off the gun'],
  ['0.8.8', 'Riflemen take hits with Mixamo rifle hit reactions, gun kept in both hands, reeling away from the side the shot came from (and a flinch of their own when hit in cover). Gunslingers on overwatch in cover kneel with both hands on the revolver (Mixamo Pistol Kneeling Idle)'],
  ['0.8.7', 'Riflemen stand, crouch and walk in the recorded Mixamo rifle stances: both hands on the gun, elbows bent the natural way (a scripted arm pose was overriding them every frame)'],
  ['0.8.6', 'Riflemen no longer use the new hit reactions (their elbows bent the wrong way round the rifle); revolver men keep them'],
  ['0.8.5', 'Recorded hit reactions: a man reels away from the side he was hit on (front, back, left or right), a big stagger for heavy hits, and riflemen keep both hands on the rifle while they reel'],
  ['0.8.4', 'The Gilded Spur stands on Main Street in the bank town: the Assay Office on one side, the Bank on the other, the water tower behind, the stagecoach and wagon out front'],
  ['0.8.3', 'Music: a spaghetti western on the title, its own tune for each job, and a duel piece under Dead Eye (off with the sound button)', 'Dead Eye keeps its colour (it used to drain the screen to brown)', 'A flipped table tips over where it stands, on its own tile (it used to land half on the next one)'],
  ['0.8.2', 'Rifle and shotgun men hold the fore-end properly: palm up under the wood, fingers wrapped round it (the hand used to hang open under thin air below the gun)',
    'The Gilded Spur has an outside: its false front, porch and roof on the title, and the camera swings in off the street as the roof lifts away',
    'The white haze over the card table is gone (the bar mirror and bottles caught every lamp); the back bar, the cabinet and the bartender show through',
    'Desert and mesas round the saloon, and the bottles sit on the cabinet instead of floating on the wall'],
  ['0.8.1', 'Kill cam after Fallout 4: a hard cut to the man, slow motion only on the killing shot and his fall, then a hard cut back (about 2.5 seconds). Other shots no longer crawl',
    'Rifles and shotguns stay fixed in the hand (they used to turn up to 75 degrees in the fist), are shouldered to fire, and the other hand holds the barrel',
    'White shirts and sleeves no longer glow in the sun',
    'Saloon Standoff: the Gilded Spur stands on its own (no bank street around it), opens on the card table, the draw starts on the marshal, fewer chairs and crates, warmer light'],
  ['0.8.0', 'New job: Saloon Standoff. Pick it on the title screen. A card game at the Gilded Spur with crooked Marshal Crowe ends in a draw: mark up to 3 of his men with Dead Eye and your gang fires first, then they answer',
    'Flip Table: next to a table, tip it over (1 action) for full cover on its tile; three hits shoot it through',
    'Drop the marshal, grab his $1,800 pot from the card table, and the man holding it walks out the front doors. If he goes down, the pot drops where he fell',
    'More of the marshal\'s men come in through the back door from round 3; the walls between you and the room drop away so you can always see in'],
  ['0.7.1', 'Hands close round their guns: every man\'s fingers now wrap the grip, and the rifle and shotgun men hold the fore-end in a closed left hand',
    'Revolvers sit in the fist instead of floating beside the hand, and stay in hand in cover, the crouch walk and reloads'],
  ['0.7.0', 'The job opens unseen: the law doesn\'t know you\'re in town until you fire, something blows, or one of your men stops in the open within 6 tiles of a lawman. Use it to get into cover first',
    'Shots from hiding get Ambush +15. By the law\'s round-2 turn word has reached the sheriff anyway, and the posse always knows',
    'The odds line in portrait wraps and no longer runs under End Turn'],
  ['0.6.22', 'Deaths play the recorded falls all the way to the ground (no more ragdoll taking over mid-fall), and the blood pools under where he lands',
    'Fixed: six of the ten falls stood the man back up on their last frame',
    'Less black flicker at the start of a game: the resolution no longer drops and climbs back while the game is warming up'],
  ['0.6.21', 'Sharper town on desktop: the buildings, wagons and street props load 1024 px textures (twice as sharp) on a desktop with a strong graphics card. iPad and phones keep the lighter ones to stay inside their memory'],
  ['0.6.20', 'Loading: no more stray explosion in the street on load (and no scorch mark left from it); the bar counts the download, the town fades in whole once it is ready',
    'Overwatch is now called Quick Draw',
    'Fan The Hammer: each fanned shot is −15 aim (was −20), the button shows the real odds of each shot, and two misses in a row steady the next one (+20)',
    'A lawman who surrenders crouches and cowers, keeps his tile and can still be shot (it costs the $300 he was worth)',
    'One man to a tile: nobody can walk onto a surrendered man any more',
    'Rifles and shotguns are held in both hands (the Pinkerton posse carried his upside down in one); a man sets his long gun down to throw dynamite',
    'Ragdolls: knees can no longer buckle out sideways and arms and legs never fold up tight',
    'The end of the job gets a slow high camera circle over whoever holds the street before the end card'],
  ['0.6.19', 'Special attacks (Fan The Hammer, Both Barrels, Dead Eye, Quickdraw): once the gun is up the camera cuts to a close shot of the target and time slows, so every shot lands on screen; fanned shots come one at a time, about 0.7 s apart',
    'Better kill cam: when a shot kills, time drops to a crawl and the camera stays close on him, slowly circling as he goes down (after a special attack it keeps the same shot; otherwise it swings in low and close)',
    'Ragdolls settle sooner: no twitching on the ground, and every body is at rest within 3.5 s'],
  ['0.6.18', 'Ragdolls calmer: knees only bend forward and elbows only back, hands and feet stop swinging once he is down, and a dead man no longer keeps sliding',
    'The vault blast no longer hurts the gang (they set it); it still catches lawmen at the door',
    'The telegraph pole in the street is half cover',
    'Balance: each outlaw has 1 more health (Cole and Elias 8, Mae and the Kid 6). In test games the gang went from winning 1 in 5 to about 2 in 5'],
  ['0.6.17', 'Camera beats: each new round opens on a wide look over the street with the round, how many are left and any riders coming; riders get a low roadside camera that pans with them as they run in; the vault blowing gets its own low shot on the bank door; riding out ends on a shot of him at the horses. Tap to skip any of them',
    'The Ride Out spot is now beside the horse (he used to stand inside it)'],
  ['0.6.16', 'Reinforcements: from round 4, every 3 rounds two more lawmen ride in from the east or west road (not while 6 are already up), and the camera follows them in. The turn bar counts them down (Riders In 2, Riders Next Round)',
    'Ride Out: once the money is grabbed, get any outlaw to the horses by the rail and press Ride Out to end the job, or clear the street as before',
    'Combat log under the job card: who moved, who shot whom at what odds and what it did, wounds, dynamite, cover shot away, riders arriving. Tap it (or press L) to see the whole job',
    'Wider action buttons: Overwatch and Fan Hammer no longer run past their edges'],
  ['0.6.15', 'Running into cover he drops into the crouch at the end of the run, boots kicking up dirt, gun still in his hands. When you aim at a man behind half cover that has been shot at, the odds line says how many more misses it takes to break it (Breaks In 2, Breaks In 1)'],
  ['0.6.14', 'Dynamite is thrown standing: he rises from cover, lights the stick, winds back and lobs it overhand, letting go at the top of the swing (it used to be a slow crouched toss)'],
  ['0.6.13', 'The odds line now shows what a hit will do: the damage range, "Can Kill" when a hit could finish him, and the 50% critical chance when you have him flanked (it used to just say Flanked). On phones it wraps to two lines so it never runs under the Wanted cards'],
  ['0.6.12', 'Upright screens: the action bar sits at the bottom with the Wanted cards above it and the name panel above them, with End Turn and Dead Eye moved up on the right (they used to overlap and hide the name)'],
  ['0.6.11', 'Overwatch and Hunker now show on the man: on watch he kneels over cover with the gun up and on the nearest foe (lowered when the watch ends); hunkered he folds down behind cover with his head tucked. The dynamite now leaves the hand on the throw, not a second before the arm moves'],
  ['0.6.10', 'Animation review: revolver men crouch in cover with the gun held low in both hands (no more archery crouch) and creep in the same way; they aim and fire one-handed with the free hand at the side and the wrist as recorded; head hits snap the head back; a near-miss crack at the camera no longer stops the turn'],
  ['0.6.9', 'New deaths: a recorded death picked by where the shot came from (front, back, left, right, head, or from a crouch), then physics takes over as his knees go, so he falls the way the shot pushed him and lands on what is really there.'],
  ['0.6.8', 'Smoother camera: eased dives into and out of the action camera, the kill cam swings round to the falling man instead of cutting and slowly circles him, slow motion ramps in and out, and shots wait for the camera to land. Snappier turns.'],
  ['0.6.7', 'Ragdolls fixed: arms and legs no longer fold through the body, a shot man goes over instead of sitting up, and he lands sprawled instead of in a heap.'],
  ['0.6.6', 'Sound is back (0.6.4 and 0.6.5 played nothing).'],
  ['0.6.5', 'Real ragdoll deaths: a man who is shot goes limp under physics, pushed away from the shot (harder for rifles, buckshot and dynamite), knees buckling, landing against whatever is there.'],
  ['0.6.4', 'Smooth movement: one easy speed curve from start to stop, no stutter at each tile, legs matched to the ground (no more skating or rubber-banding on rifle men).',
    'Real Wild West guns: a black-powder .44 revolver, Marlin and Winchester lever rifles and a 20-gauge, with a real hammer cock and lever. No more double shots.',
    'Men shot in cover fall from where they are instead of standing up first; labels over heads no longer jiggle; smoother on laptops.'],
  ['0.6.3', 'Bloom is on for high-end devices: the sun, glints on metal, lanterns, muzzle flashes and dynamite glow softly; the move grid stays crisp. Older devices keep the lighter look.',
    'Recenter button (or C, or click the right stick) brings the camera back to your outlaw.',
    'With a gamepad connected, the button prompts show on screen: A Target, X Fire, Y Dead Eye, B Cancel, RB Next Outlaw, R3 Recenter. X now fires the normal shot too.'],
  ['0.6.2', 'Sharper characters and guns: the outlaws, lawmen and the three guns now use 1024 px textures (were 512).'],
  ['0.6.1', 'Rifles and shotguns are now carried, shouldered and aimed with recorded rifle motion (idle, aim, crouch, walk and run), not posed arms: the stock sits in the shoulder, the cheek on the stock and both hands on the gun.'],
  ['0.6.0', 'Graphics: weathered wood grain and grime on every building, tin roofs, dirt splashed up the walls, deeper signs, a boardwalk, loose boards along the walls, soft contact shadows under every man, a street with no hard edges, warm sun and cool shade, dust haze, a soft glow round the sun and the lanterns, a mild western grade.', 'Muzzle smoke hangs in the air; boots kick up dust when men run; the Wanted posters and the shot card are on aged paper with Rye lettering.', 'Sharper on high-end iPads and iPhones (bigger shadows, higher resolution); older devices get a lighter setting automatically.'],
  ['0.5.4', 'Flow: the action camera is kept for the shots that matter (likely kills, Dead Eye, quickdraws, Fan Hammer, Both Barrels, a lawman with a real chance on you); everyday shots stay overhead.', 'Lawmen who move off screen move at double speed. Hold a finger down (or Space) to fast-forward the lawmen turn or any cinematic; tap to skip the camera.'],
  ['0.5.3', 'Rifles and shotguns sit in the shoulder pocket with the cheek on the stock (they were up at ear height) and the off hand is on the fore-end; long guns push back into the shoulder on recoil.', 'Revolvers: the arm reaches out at eye line with the elbow down, and the muzzle rises on recoil.'],
  ['0.5.2', 'Smoother: shaders and effects are prepared while loading, so the first shot and the first dynamite no longer stutter; the town no longer recalculates itself every frame.'],
  ['0.5.1', 'The aim line is always a straight line from your outlaw to the target.', 'Ricochets are never chosen for you: when one is possible, a Ricochet button under your outlaw lets you switch it on, and the line then bends through a marked iron point.'],
  ['0.5.0', 'Dead Eye Showdown: mark targets for several outlaws (tap another Wanted poster while in Dead Eye) and they all fire together.',
    'Wounds last the job: leg hits cost 2 moves, shoulder hits cost 15 aim. With the sheriff down or the law outnumbered, hurt lawmen may surrender for extra loot.',
    'Half cover breaks under fire: three missed shots and it is gone.',
    'Ricochet shots: revolvers and rifles can bounce a shot off iron (lantern brackets, rails, trough bands) onto a man behind full cover, when it beats the straight shot.'],
  ['0.4.0', 'Six-shooters: the Wanted posters show the rounds in each gun. Revolvers can Fan The Hammer (every round left, fast, each at −20 aim); the shotgun can fire Both Barrels (+3 damage, bigger knock-back).',
    'Overwatch is now a Quickdraw for your outlaws: he fires first, with no penalty, at the first lawman who moves in sight, on a duel camera.',
    'Gun Sound 2: each shot blends a close and a distant recording by distance, echoes tight between buildings or rolls away in the open street, and far shots arrive a beat late.'],
  ['0.3.0', 'Near misses: you hear the bullet whiz past, it smacks what is behind him, and he is Rattled (−10 aim on his next shot).',
    'Hit chances you can trust: the odds are broken down (aim, cover, range, flanked, Dead Eye) under your outlaw and on the shot card; after two misses on good odds, your next good shot leans your way.',
    'Dynamite shows its throw arc and tells you how many lawmen (and any of your own) are in the blast ring.'],
  ['0.2.2', 'Fix: no more pale glow on the characters (falls included); they are lit by the scene only.', 'Fix: the new signs on the repainted buildings now cover the old painted SHERIFF board.'],
  ['0.2.1', 'A calmer, more deliberate pace: moves, shots, kills and turn changes take their time again (still smooth).',
    'The town is filled in: new buildings in the gaps (telegraph, gunsmith, doctor, undertaker, boarding house), repainted copies, fences and back alleys, outhouses, a second water tower, and open desert out to the mesas.',
    'The wind no longer sounds like the ocean: a dry desert wind bed with the low rumble taken out.',
    'Now in the Showcase gallery: the demo plays itself there.'],
  ['0.2.0', 'Smoother, quicker moves along a curve; crouch-walk into nearby cover; quicker dynamite throw with a smoking fuse.',
    'Every gun has its own recorded shot with a long echo off the buildings, hammer cocks, levers, pumps and reloads with falling brass.',
    'Town sounds: gusting wind, birds, creaking signs, horses at the rails, dogs out past town.',
    'The camera rides along with moves, finds a new angle for every shot and cuts to slow motion on kills. Tap to hurry it.',
    'Free camera any time, Dead Eye too: drag to pan, pinch to zoom, twist to turn (mouse, keys and gamepad work too).',
    'Idle life: everyone shifts, glances round and checks his gun while waiting.',
    'Stronger sun and colour, dry earth, ruts, hoofprints, straw and grass in the street; clearer lawman tags; a soft light under every man.',
    'Quicker turns and banners; clearer move preview (Move or Dash, cover, how many lawmen can see you there).',
    'The town carries on at both ends: assay office, livery, hotel, barber, more horses, lanterns and wagons.'],
  ['0.1.7', 'Long guns held properly in cover and on the move: low ready across the body, both hands on the gun, the gun kept upright (no twisted wrists).',
    'No more standing up to die: lawmen shot in cover fall from the crouch, and hits in cover stay in cover.',
    'Removed the arms-out "T" death fall; head shots now drop backward clutching.'],
  ['0.1.6', 'Fix: a gut or leg hit no longer leaves the body stuck bent over; every hit now springs back.'],
  ['0.1.5', 'Hits land where the bullet does: head shots snap the head back, chest hits stagger and twist, gut shots double them over, leg shots buckle a knee.',
    'Each gun hits differently: the revolver is a sharp twitch, the rifle spins them off line, the shotgun throws them back.',
    'Deaths match the hit (head shots drop fast, gut shots crumple, shotgun kills fly back), bodies stop at walls and settle with a puff of dust when they land.'],
  ['0.1.4', 'Guns are held properly: revolvers stay holstered until the outlaw draws to aim; rifles and shotguns are carried at low ready in both hands and shouldered to fire.',
    'Dynamite works from any distance it can reach (11 tiles): tap a spot or a lawman, then tap again or press Throw. Too far tells you so.',
    'Hits and deaths have weight: flinch away from the shot, knock-back, deaths that match the direction of the shot, dropped guns and a blood pool.',
    'New targeting arc over everyone\'s heads onto a spinning reticle; the bank door is a beam of light; the bank sits on the ground; lighter characters for smoother play.'],
  ['0.1.3', 'Smoother: the move grid only redraws when it changes (fewer hitches on iPad).'],
  ['0.1.2', 'Gun handling: revolvers come up one-handed at eye line, rifles and shotguns to the shoulder with both hands, aimed at the target before every shot, with recoil.',
    'Before a shot the camera shows the target with a status card (hit chance and cover), holds for the shot and result, then returns to your outlaw.',
    'The bank door objective is now a labelled ring instead of a dashed square.'],
  ['0.1.1', 'Shot cam: the camera swings over the outlaw\'s shoulder for Dead Eye shots and shots that can drop a lawman.'],
  ['0.1.0', 'Playable: the Dry Creek bank job.',
    'Turn-based shootout: two actions each, move between cover, shoot with real hit chances, half and full cover, flanking.',
    'Blow the vault with dynamite, grab the money, and hold the street when the Pinkertons ride in.',
    'Bravado: a kill gives the shooter an action back. Dead Eye fills as you hit; spend it to mark up to three lawmen and fire them all.',
    'Overwatch, Hunker, Reload and Dynamite that wrecks cover.',
    'Recorded gunshots, ricochets and explosions; muzzle flash and gunsmoke.',
    'Downed outlaws are wounded, not killed: they sit out the next jobs.'],
  ['0.0.2', 'Style Frame: the Dry Creek bank job at golden hour.'],
  ['0.0.1', 'Project started: pitch and reference study.'],
];

// Touch: a phone or tablet. A PC with a touch screen still has a mouse (any-pointer:fine), so it counts as a PC (0.10.0)
const TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && !matchMedia('(any-pointer:fine)').matches);
const SHOWCASE = /showcase/.test(location.hash);
// Showcase gallery: mark the page as a demo, and hold 'sc-wait' until the scene is really running
if (SHOWCASE) document.documentElement.classList.add('showcase', 'sc-wait');
const scCap = (t, s) => { if (SHOWCASE && parent !== window) try { parent.postMessage({ jssCap: { t, s: s || '' } }, '*'); } catch (e) {} };
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = THREE.MathUtils.clamp;

// =====================================================================
// Renderer, scene, light
// =====================================================================
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// Target: higher-end iOS (M-series iPad, recent iPhone Pro). Older or weaker devices (few cores) get the lighter setting.
// Cores alone over-rate laptops with integrated graphics (20-core Intel UHD ran the high setting at ~27 fps), so a
// known weaker GPU gets the light setting too. Apple GPUs (iPad, iPhone, Mac) keep the high one.
const GPU = (() => { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch (_) { return ''; } })();
const WEAKGPU = /Intel|UHD|Iris|Mali|Adreno \(TM\) [1-6]|PowerVR|SwiftShader|llvmpipe|Microsoft Basic/i.test(GPU);
const HIGH = (navigator.hardwareConcurrency || 4) >= 6 && !WEAKGPU;
// PC first (Jacob, Dec 20 2026): a desktop browser with a strong graphics card gets the PC setting: full draw resolution
// (up to 2x), a 4096 sun shadow map, the sharpest texture filtering and a 60 fps cap. iPads and phones keep the high and
// light settings as before. ?pc forces it on, ?nopc off.
const PC = /nopc/.test(location.search + location.hash) ? false : (HIGH && !TOUCH) || /[?&#]pc\b/.test(location.search + location.hash);
const ANISO = PC ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 4;
// Bloom: on by default on the high setting, off on the light one (?bloom forces it on, ?nobloom off)
const QS = location.search + location.hash;
// Deaths play the recorded Mixamo falls start to finish (Jacob: "the ragdoll are not working ... use animations?");
// the physics ragdoll that used to take over mid-fall is kept behind ?ragdoll
const RAGDOLL = /ragdoll/.test(QS);
// The job opens unseen (Jacob: "I got slaughtered" in rounds 1-3, the law's return volley from 11 m): the law
// doesn't know the gang is in town until a shot, a blast, or one of them ends a move in the open close to a lawman,
// and by the law's round-2 turn word has reached the sheriff anyway. Shots from hiding get +15 (Ambush). ?noambush: off
const NOAMBUSH = /noambush/.test(QS);
// Saloon Standoff (0.8.0): the second job, picked on the title screen (?job=saloon). Indoors at the Gilded Spur: a card
// game with a crooked marshal, a Dead Eye draw to open, tables to flip for cover, his pot to take and the front doors out
const SAL = /job=saloon/.test(QS);
const BLOOM = /nobloom/.test(QS) ? false : HIGH || /bloom/.test(QS);
const HDR = BLOOM ? 2.2 : 1;   // bright sources (muzzle flashes, sparks, lantern glow) are pushed past the bloom threshold
renderer.setPixelRatio(Math.min(devicePixelRatio, PC ? 2 : TOUCH ? (HIGH ? 1.6 : 1.2) : 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;   // more contrast and warmth than AgX (props read grey under AgX)
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd6a57a, 0.0062);   // dust haze toward the mesas
const camera = new THREE.PerspectiveCamera(38, 1, 0.3, 900);

const sky = new Sky(); sky.scale.setScalar(800); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = 9; su.rayleigh.value = 2.2; su.mieCoefficient.value = 0.006; su.mieDirectionalG.value = 0.82;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 9), THREE.MathUtils.degToRad(-78));
su.sunPosition.value.copy(sunDir);
{
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(800);
  s2.material.uniforms.sunPosition.value.copy(sunDir); s2.material.uniforms.turbidity.value = 9; envScene.add(s2);
  scene.environment = pm.fromScene(envScene, 0.04).texture; scene.environmentIntensity = 0.38;
}
const sun = new THREE.DirectionalLight(0xffbb78, 5.4);   // late-afternoon warm key
sun.position.copy(sunDir).multiplyScalar(60);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(PC ? 4096 : HIGH ? 2048 : 1024);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 26, bottom: -26, near: 1, far: 160 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0x6f90c8, 0x5a3e2a, 0.36));   // cool sky fill in the shadows, warm bounce from the dirt

const tl = new THREE.TextureLoader();
function tex(name, srgb, rep) {
  const t = tl.load(`assets/tex/${name}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t;
}
const DETAIL = {};
Object.assign(DETAIL, { plank: tex('planks_col', 0, 1), tin: tex('tin_col', 0, 1), mottle: tex('paint4_col', 0, 1) });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 160), groundMaterial());
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
// Ground: the ambientCG street, broken up with dry cracked earth and sun-burnt grass (ambientCG Ground037, Grass005)
// along the boardwalks and the edges of town, painted through a low-res mask so it never tiles the same way twice.
function groundMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: tex('street_col', 1, 36), normalMap: tex('street_nrm', 0, 36), roughnessMap: tex('street_rgh', 0, 36), color: 0xe2c6a0 });
  const dry = tex('dry_col', 1, 30), grass = tex('grass_col', 1, 44);
  const mc = document.createElement('canvas'); mc.width = 256; mc.height = 192; const g = mc.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 192);
  const W2P = (x, z) => [(x + 110) / 220 * 256, (z + 80) / 160 * 192];
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blob = (x, z, r, ch, a) => { const [px, py] = W2P(x, z), rr = r / 220 * 256; const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(${ch === 0 ? 255 : 0},${ch === 1 ? 255 : 0},0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr * 2, rr * 2); };
  g.globalCompositeOperation = 'lighter';
  for (let n = 0; n < 70; n++) { const x = R() * 200 - 100, z = R() * 140 - 70, street = Math.abs(z + 1) < 7 && Math.abs(x) < 34; blob(x, z, 3 + R() * 7, 0, street ? 0.25 : 0.6); }
  for (let n = 0; n < 140; n++) { const x = R() * 210 - 105, z = R() * 150 - 75, d = Math.abs(z + 1); if (d < 8.5 && Math.abs(x) < 38) continue; blob(x, z, 1.2 + R() * (d > 14 ? 6 : 2.5), 1, d > 14 ? 0.7 : 0.45); }
  // tufts along the foot of the boardwalks
  for (let n = 0; n < 60; n++) blob(R() * 70 - 35, -9.2 - R() * 1.2, 0.6 + R() * 0.9, 1, 0.6);
  const mask = new THREE.CanvasTexture(mc);
  m.onBeforeCompile = sh => {
    sh.uniforms.tDry = { value: dry }; sh.uniforms.tGrass = { value: grass }; sh.uniforms.tMask = { value: mask };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGuv;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvGuv = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tDry, tGrass, tMask; varying vec2 vGuv;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 mk = texture2D(tMask, vGuv).rg;
        float n = texture2D(tDry, vGuv * 9.0).g;
        vec3 dryC = texture2D(tDry, vGuv * 30.0).rgb * vec3(1.05, 0.88, 0.66);
        vec3 grC = texture2D(tGrass, vGuv * 44.0).rgb; grC = mix(vec3(dot(grC, vec3(.3,.59,.11))), grC, 0.35) * vec3(1.25, 1.05, 0.55);
        float kd = smoothstep(0.15, 0.65, mk.r + (n - 0.5) * 0.6), kg = smoothstep(0.2, 0.6, mk.g + (n - 0.5) * 0.8);
        diffuseColor.rgb = mix(diffuseColor.rgb, dryC, kd * 0.8);
        diffuseColor.rgb = mix(diffuseColor.rgb, grC, kg);`);
  };
  return m;
}
// Street wear: wagon ruts, hoofprint trails and loose straw, on one decal over the street
{
  const X0 = -42, X1 = 42, Z0 = -10.5, Z1 = 9.5, PX = TOUCH ? 12 : 24;   // 24 px per metre
  const c = document.createElement('canvas'); c.width = (X1 - X0) * PX; c.height = (Z1 - Z0) * PX; const g = c.getContext('2d');
  const P = (x, z) => [(x - X0) * PX, (z - Z0) * PX];
  let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Wagon ruts: two pairs of wandering wheel tracks down the street
  for (const [zc, w] of [[-1.6, 1.5], [1.4, 1.45]]) for (const side of [-0.5, 0.5]) {
    for (let pass = 0; pass < 3; pass++) {
      g.beginPath(); g.lineCap = 'round';
      for (let x = X0; x <= X1; x += 0.5) { const z = zc + side * w + Math.sin(x * 0.07 + zc) * 0.35 + (R() - 0.5) * 0.05 + pass * 0.06; const [px, py] = P(x, z); x === X0 ? g.moveTo(px, py) : g.lineTo(px, py); }
      g.strokeStyle = pass ? 'rgba(235,200,150,.10)' : 'rgba(62,38,20,.34)'; g.lineWidth = pass ? 3 : 7; g.stroke();
    }
  }
  // Hoofprint trails
  const hoof = (x, z, a) => { const [px, py] = P(x, z); g.save(); g.translate(px, py); g.rotate(a); g.strokeStyle = 'rgba(55,32,16,.5)'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 3.4, 0.5, Math.PI * 2 - 0.5); g.stroke(); g.fillStyle = 'rgba(40,24,12,.25)'; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill(); g.restore(); };
  for (let t = 0; t < 6; t++) {
    let x = X0 + R() * 10, z = -7 + R() * 14; const dz = (R() - 0.5) * 0.08;
    while (x < X1) { const a = Math.atan2(dz, 1); hoof(x, z - 0.18, a); hoof(x + 0.35, z + 0.18, a); x += 0.85 + R() * 0.2; z += dz + (R() - 0.5) * 0.06; }
  }
  // Boot scuffs near cover
  for (let n = 0; n < 220; n++) { const [px, py] = P(X0 + R() * (X1 - X0), Z0 + R() * (Z1 - Z0)); g.fillStyle = `rgba(${R() < 0.5 ? '60,36,18' : '238,206,160'},${0.08 + R() * 0.1})`; g.beginPath(); g.ellipse(px, py, 3 + R() * 5, 1.5 + R() * 2, R() * 3, 0, 7); g.fill(); }
  // Loose straw: thin pale stalks, thick near the hay and the hitching rails
  const straw = (x, z, r, n) => { for (let k = 0; k < n; k++) { const a = R() * 6.28, d = Math.sqrt(R()) * r, [px, py] = P(x + Math.cos(a) * d, z + Math.sin(a) * d), L = 5 + R() * 9, b = R() * 6.28; g.strokeStyle = `rgba(${215 + R() * 30 | 0},${178 + R() * 30 | 0},${95 + R() * 30 | 0},${0.55 + R() * 0.35})`; g.lineWidth = 1 + R(); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * L, py + Math.sin(b) * L); g.stroke(); } };
  straw(-16, 5.5, 3.2, 260); straw(13.5, 0.8, 2.6, 200); straw(-14, 9, 2.2, 120); straw(6.5, -5.2, 1.6, 70); straw(-9.5, -4, 2.5, 90);
  for (let n = 0; n < 20; n++) straw(X0 + R() * (X1 - X0), Z0 + R() * (Z1 - Z0), 0.6, 8);
  g.globalCompositeOperation = 'destination-in';
  const fx = g.createLinearGradient(0, 0, c.width, 0); fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(0.08, '#000'); fx.addColorStop(0.92, '#000'); fx.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fx; g.fillRect(0, 0, c.width, c.height);
  const fz = g.createLinearGradient(0, 0, 0, c.height); fz.addColorStop(0, 'rgba(0,0,0,0)'); fz.addColorStop(0.1, '#000'); fz.addColorStop(0.9, '#000'); fz.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fz; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  const wear = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1 }));
  wear.rotation.x = -Math.PI / 2; wear.position.set((X0 + X1) / 2, 0.012, (Z0 + Z1) / 2); wear.receiveShadow = true; scene.add(wear);
}

// =====================================================================
// Audio (recorded library sounds; unlocked on first tap)
// =====================================================================
const AC = window.AudioContext || window.webkitAudioContext;
const audio = { ctx: null, buf: {}, master: null, echo: null, on: true };
// All recorded (Sonniss GDC bundles, cut by tools/audio/cut_sfx.sh): close shot + distant take + echo off the buildings
const SFX = ['bp1', 'bp2', 'bp3', 'bp4', 'marlin1', 'marlin2', 'marlin3', 'marlin4', 'marlin5', 'win405', 'g20', 'sa_cock', 'lever_cyc', 'lever_cyc2',
  'cock1', 'cock2', 'cyl', 'click1', 'click2', 'pump1', 'pump2', 'shells1', 'shells2', 'lever1',
  'ricochet1', 'ricochet2', 'ricochet3', 'wood', 'dynamite', 'horse', 'wind', 'birds', 'creak1', 'creak2', 'creak3', 'dogs', 'snort1', 'snort2', 'paper', 'whiz1', 'whiz2', 'metal1', 'metal2'];
function audioInit() {
  if (audio.ctx) { if (audio.ctx.state === 'suspended') audio.ctx.resume(); return; }
  try { audio.ctx = new AC(); } catch (e) { return; }
  const C = audio.ctx;
  const comp = C.createDynamicsCompressor(); comp.threshold.value = -8; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.25; comp.connect(C.destination);   // gentle: lets the crack of a shot through
  audio.master = C.createGain(); audio.master.gain.value = 0.85; audio.master.connect(comp);
  // Echo bus: the shot slaps off the false fronts on both sides of the street, then rolls away down the valley
  // Two spaces: 'tight' (between the false fronts: quick hard slap-back off both walls) and 'open' (out in the street
  // or past the edge of town: fewer, later echoes rolling away down the valley). Each shot picks by where it's fired.
  const bus = (taps, roll, rollGain, lpf) => {
    const echo = C.createGain(); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lpf; echo.connect(lp);
    for (const [t, g, pan] of taps) {
      const d = C.createDelay(1.5); d.delayTime.value = t; const gg = C.createGain(); gg.gain.value = g;
      const pn = C.createStereoPanner ? C.createStereoPanner() : null;
      lp.connect(d); d.connect(gg); if (pn) { pn.pan.value = pan; gg.connect(pn); pn.connect(audio.master); } else gg.connect(audio.master);
    }
    const fb = C.createDelay(2); fb.delayTime.value = roll; const fbg = C.createGain(); fbg.gain.value = rollGain; const fblp = C.createBiquadFilter(); fblp.type = 'lowpass'; fblp.frequency.value = 1100;
    lp.connect(fb); fb.connect(fblp); fblp.connect(fbg); fbg.connect(fb); fbg.connect(audio.master);
    return echo;
  };
  audio.echo = bus([[0.031, 0.32, -0.7], [0.043, 0.3, 0.7], [0.058, 0.26, -0.4], [0.077, 0.22, 0.5], [0.097, 0.18, -0.3], [0.121, 0.14, 0.3], [0.149, 0.1, -0.5]], 0.23, 0.22, 2200);
  audio.echoOpen = bus([[0.11, 0.16, -0.5], [0.15, 0.15, 0.6], [0.2, 0.13, -0.3], [0.26, 0.11, 0.4], [0.33, 0.08, -0.6]], 0.41, 0.3, 1400);   // dense and low: a roll, not a repeat
  musicInit();
  for (const n of SFX) fetch(`assets/sfx/${n}.mp3`).then(r => r.arrayBuffer()).then(b => C.decodeAudioData(b)).then(b => { audio.buf[n] = b; if (n === 'wind' || n === 'birds') ambience(n); }).catch(() => {});
}
addEventListener('pointerdown', audioInit, { passive: true });
// at: world position (distance falloff and stereo pan from the camera); echo: send level to the street echo
function sfx(name, vol = 1, rate = 1, at = null, { echo = 0, delay = 0, lp = 0, open = false } = {}) {
  if (!audio.ctx || !audio.on) return;
  const b = audio.buf[name]; if (!b) return;
  const C = audio.ctx, s = C.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (deadEye.on || deadEye.firing ? 0.75 : 1);
  const g = C.createGain(); let v = vol, node = s;
  if (lp) { const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; node.connect(f); node = f; }
  node.connect(g); node = g;
  if (at) {   // (a sound at the camera itself projects to NaN: centre it)
    const d = at.distanceTo(camera.position); v *= clamp(1.5 - d / 45, 0.35, 1);
    if (C.createStereoPanner) { const pn = C.createStereoPanner(); _va.copy(at).project(camera); pn.pan.value = Number.isFinite(_va.x) ? clamp(_va.x * 0.7, -0.8, 0.8) : 0; node.connect(pn); node = pn; }
  }
  g.gain.value = v; node.connect(audio.master);
  if (echo && audio.echo) { const e = C.createGain(); e.gain.value = echo; node.connect(e); e.connect(open ? audio.echoOpen : audio.echo); }
  s.start(C.currentTime + delay);
}
function ambience(n) {
  const b = audio.buf[n]; if (!b) return;
  const s = audio.ctx.createBufferSource(); s.buffer = b; s.loop = true;
  const g = audio.ctx.createGain(); g.gain.value = n === 'wind' ? 0.2 : 0.06; s.connect(g); g.connect(audio.master); s.start();
  // (0.2.1: no more swelling gusts on the wind bed; with the old rumbling loop they sounded like surf)
}
// Music (Pixabay Music, licensed for games; see CREDITS): a slow-building spaghetti western on the title, a bed for each
// job's turns, and a duel piece for Dead Eye. Streamed (not decoded whole: three minutes of decoded audio is 60 MB on
// an iPad), crossfaded, through the same mixer as the guns, off with the mute button.
const MUSIC = { title: ['title', 0.36], play: [SAL ? 'saloon' : 'bank', 0.26], duel: ['duel', 0.34] };
const music = { el: {}, g: {}, cur: null };
function musicInit() {
  const C = audio.ctx;
  for (const [k, [file]] of Object.entries(MUSIC)) {
    const el = new Audio(`assets/music/${file}.mp3`); el.loop = true; el.preload = k === 'title' ? 'auto' : 'metadata';
    try { const src = C.createMediaElementSource(el), g = C.createGain(); g.gain.value = 0; src.connect(g); g.connect(audio.master); music.el[k] = el; music.g[k] = g; } catch (e) {}
  }
}
function musicTick() {
  if (!audio.ctx || !music.g.title) return;
  const want = !audio.on ? null : game.state !== 'play' ? 'title' : (deadEye.on || deadEye.firing) ? 'duel' : game.over ? null : 'play';
  if (want === music.cur) return;
  const C = audio.ctx, t = C.currentTime;
  for (const [k, g] of Object.entries(music.g)) {
    const on = k === want, el = music.el[k], f = on ? (k === 'duel' ? 0.4 : 1.6) : (k === 'duel' ? 1.2 : 0.8);
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(on ? MUSIC[k][1] : 0, t + f);
    if (on) { if (k === 'duel') el.currentTime = 0; el.play().catch(() => {}); }
    else if (k === music.cur) setTimeout(() => { if (music.cur !== k) el.pause(); }, f * 1000 + 100);   // paused, so the bed picks up where it left off
  }
  music.cur = want;
}
// Town life between the shots: creaking signs and shutters, horses at the rails, dogs out past the edge of town
const AMB = [
  { n: ['creak1', 'creak2', 'creak3'], every: [5, 12], vol: [0.12, 0.25], at: () => new THREE.Vector3(rnd(-20, 20), 3, rnd(-14, -10)) },
  { n: ['snort1', 'snort2', 'horse'], every: [9, 20], vol: [0.18, 0.32], at: () => new THREE.Vector3(-14, 1.5, 9.5) },
  { n: ['dogs'], every: [22, 45], vol: [0.08, 0.14], at: () => new THREE.Vector3(rnd(-60, 60), 1, -40), lp: 1600 },
];
function ambientTick(dt) {
  if (!audio.ctx || game.state !== 'play') return;
  for (const a of AMB) {
    a.t = (a.t ?? rnd(...a.every) * 0.5) - dt;
    if (a.t <= 0) { a.t = rnd(...a.every); sfx(a.n[(Math.random() * a.n.length) | 0], rnd(...a.vol), rnd(0.92, 1.06), a.at(), { lp: a.lp || 0 }); }
  }
}
const oneOf = a => a[(Math.random() * a.length) | 0];
// Gun Sound 3: period recordings (Freesound, CC0): a .44 black-powder cap-and-ball revolver, a Marlin lever-action and
// a .405 Winchester, a 20-gauge shotgun. One real shot per trigger pull, with its own natural tail. At a distance the
// same shot is heard muffled and a beat late (speed of sound) instead of a second recording on top, so there is never
// a "ba-bang". The street adds a soft, smeared echo, tighter between buildings.
function shotSpace(at) {
  let near = 1e9;
  for (const p of props) { if (!p.o.h || p.o.h < 5) continue; const b = p.box; const dx = Math.max(b.min.x - at.x, 0, at.x - b.max.x), dz = Math.max(b.min.z - at.z, 0, at.z - b.max.z); near = Math.min(near, Math.hypot(dx, dz)); }
  return near < 7 ? 'tight' : 'open';
}
const GUNTAKES = {
  revolver: { takes: ['bp1', 'bp2', 'bp3', 'bp4'], rate: [0.95, 1.05], vol: 1.0 },
  lever_rifle: { takes: ['win405', 'marlin1', 'marlin2', 'marlin3', 'marlin4', 'marlin5'], rate: [0.93, 1.03], vol: 1.0 },
  shotgun: { takes: ['g20'], rate: [0.86, 0.97], vol: 1.1 },
};
let lastTake = '';
function gunShot(kind, at, gain = 1) {
  const G = GUNTAKES[kind], d = at.distanceTo(camera.position), open = shotSpace(at) === 'open';
  let take = oneOf(G.takes); if (take === lastTake && G.takes.length > 1) take = oneOf(G.takes.filter(t => t !== lastTake)); lastTake = take;
  const late = d > 20 ? (d - 20) / 340 : 0, far = clamp((d - 18) / 30, 0, 1);
  // near: full bandwidth; far: the same shot, low-passed and quieter (one sound, never two)
  sfx(take, G.vol * gain * (1 - 0.45 * far), rnd(...G.rate), at, { echo: open ? 0.3 : 0.42, delay: late, open, lp: far > 0 ? 9000 - 6500 * far : 0 });
  if (kind === 'lever_rifle') { sfx(oneOf(['lever_cyc', 'lever_cyc2']), 0.6, rnd(0.97, 1.05), at, { delay: late + 0.42 }); sfx(oneOf(['shells1', 'shells2']), 0.25, 1.1, at, { delay: late + 0.85 }); }
}
const GUNSFX = { revolver: (at, far, g) => gunShot('revolver', at, g), lever_rifle: (at, far, g) => gunShot('lever_rifle', at, g), shotgun: (at, far, g) => gunShot('shotgun', at, g) };
const COCKSFX = { revolver: at => sfx(oneOf(['sa_cock', 'sa_cock', 'cock1']), 0.6, rnd(0.95, 1.06), at), lever_rifle: at => sfx('lever_cyc2', 0.45, 1.05, at), shotgun: at => sfx(oneOf(['pump1', 'pump2']), 0.55, 1, at) };
function reloadSfx(u) {
  const at = u.g.position;
  if (u.gun === 'revolver') { sfx('cyl', 0.5, 1, at); sfx(oneOf(['shells1', 'shells2']), 0.45, 1, at, { delay: 0.35 }); sfx('click1', 0.45, 1.1, at, { delay: 1.1 }); sfx('sa_cock', 0.55, 1, at, { delay: 1.35 }); }
  else if (u.gun === 'lever_rifle') { for (let n = 0; n < 4; n++) sfx('click1', 0.35, rnd(0.9, 1.1), at, { delay: 0.25 + n * 0.22 }); sfx('lever_cyc', 0.6, 1.0, at, { delay: 1.2 }); }
  else { sfx('click2', 0.4, 0.9, at, { delay: 0.2 }); sfx('click2', 0.4, 0.95, at, { delay: 0.6 }); sfx(oneOf(['pump1', 'pump2']), 0.6, 1, at, { delay: 1.1 }); }
}

// =====================================================================
// Level layout
// =====================================================================
// h: height in metres; floor: share of height below ground (stray geometry); cover: 'full'|'half'
const PROPS = [
  ['bank', { h: 13.2, floor: 0.302, x: 0.5, z: -13.0, ry: 0, cover: 'full', bank: true }],
  ['saloon', { h: 10, x: -15.5, z: -12.5, ry: 0.02, cover: 'full', big: true }],
  ['general_store', { h: 7.2, x: 15.5, z: -12.0, ry: -0.03, cover: 'full', big: true }],
  ['sheriff_office', { h: 6, x: 29, z: -10.5, ry: -0.18 }],
  ['water_tower', { h: 12, x: -31, z: -23.5, ry: 0.4 }],
  ['telegraph_pole', { h: 8, x: -24, z: -5.8, ry: 0, cover: 'half', pole: true }], ['telegraph_pole', { h: 8, x: 8, z: -6.3, ry: 0, cover: 'half', pole: true }], ['telegraph_pole', { h: 8, x: 38, z: -8, ry: 0 }],
  ['cactus', { h: 5.5, x: -38, z: 2.0, ry: 0.5 }], ['cactus', { h: 4.2, x: 41, z: -1.0, ry: 2 }],
  ['outhouse', { h: 2.6, x: 23, z: -19.5, ry: 0.3 }],
  ['horse', { h: 1.75, x: -14, z: 9.5, ry: -1.9 }],
  // Outlaw side
  ['covered_wagon', { h: 3.3, x: -9.5, z: 3.8, ry: Math.PI - 0.12, cover: 'full', big: true }],
  ['crates', { h: 1.9, x: -2.6, z: 2.6, ry: 0.2, cover: 'full' }],
  ['barrels', { h: 1.15, x: 3.4, z: 3.0, ry: -0.3, cover: 'half' }],
  ['water_trough', { h: 0.85, x: 9.2, z: 2.8, ry: 0.04, cover: 'half' }],
  ['hay_bales', { h: 2.0, x: -16, z: 5.5, ry: 0.4, cover: 'full' }],
  // Middle of the street
  ['barrels', { h: 1.1, x: -5.5, z: -1.2, ry: 0.9, cover: 'half' }],
  ['crates', { h: 1.5, x: 6.2, z: -1.5, ry: -0.5, cover: 'full' }],
  ['hay_bales', { h: 1.4, x: 13.5, z: 0.8, ry: 1.3, cover: 'full' }],
  // Lawmen side
  ['stagecoach', { h: 3.0, x: -8.5, z: -4.0, ry: 0.08, cover: 'full', big: true }],
  ['hitching_post', { h: 1.15, x: 6.5, z: -5.2, ry: 0, cover: 'half' }],
  ['wanted_board', { h: 2.5, x: 14.2, z: -8.6, ry: -0.25, cover: 'half' }],
  ['barrels', { h: 1.1, x: 18.5, z: -7.3, ry: 1, cover: 'half' }],
  ['crates', { h: 1.7, x: -14, z: -7.4, ry: -0.4, cover: 'full' }],
  ['water_trough', { h: 0.85, x: -1.5, z: -5.6, ry: 0.1, cover: 'half' }],
  // 0.2.0 town build-out: the street runs on past the fight at both ends, with life on the boardwalks
  ['sheriff_office', { h: 6.2, x: -30.5, z: -12.5, ry: 0.12, sign: 'Assay Office', tint: 0x9aa8b8 }],
  ['general_store', { h: 6.8, x: -29, z: 14.5, ry: Math.PI + 0.1, sign: 'Livery & Feed', tint: 0xb07a52 }],
  ['saloon', { h: 9, x: 31.5, z: 14, ry: Math.PI - 0.1, sign: 'Hotel', tint: 0xd6c39a }],
  ['general_store', { h: 6.5, x: 41, z: -12.5, ry: -0.25, sign: 'Barber', tint: 0x8fa38a }],
  // 0.2.1: fill the gaps on Main Street and finish the ends
  ['sheriff_office', { h: 5.4, x: -7.2, z: -15.5, ry: 0.05, sign: 'Telegraph', tint: 0xc9b48a }],
  ['sheriff_office', { h: 5.6, x: 8.8, z: -15.8, ry: -0.04, sign: 'Gunsmith', tint: 0x7d8f9e }],
  ['general_store', { h: 6.2, x: -19.5, z: 15.5, ry: Math.PI, sign: 'Undertaker', tint: 0x6f6a66 }],
  ['sheriff_office', { h: 5.8, x: 19, z: 15.5, ry: Math.PI + 0.06, sign: 'Doctor', tint: 0xa9c0c8 }],
  ['saloon', { h: 8.5, x: -42, z: 14.5, ry: Math.PI + 0.2, sign: 'Boarding House', tint: 0xb9a07a }],
  ['gunsmith_bench', { h: 1.0, x: 8.6, z: -11.2, ry: 0 }],
  ['bar_counter', { h: 1.1, x: 31, z: 9.6, ry: Math.PI }],
  ['vault_door', { h: 2.2, x: 6.2, z: -12.6, ry: -0.7 }],
  ['outhouse', { h: 2.5, x: -23.5, z: -18.5, ry: 0.4 }], ['outhouse', { h: 2.4, x: 24, z: 20, ry: 2.9 }],
  ['water_trough', { h: 0.8, x: 24.5, z: 10.5, ry: 0.1 }], ['hitching_post', { h: 1.1, x: -24, z: 10.6, ry: 0 }], ['horse', { h: 1.7, x: -26, z: 10, ry: 1.5 }],
  ['barrels', { h: 1.0, x: -12.5, z: 11.2, ry: 0.3 }], ['crates', { h: 1.2, x: 12.8, z: 11.4, ry: -0.2 }], ['hay_bales', { h: 1.2, x: 35, z: -9.6, ry: 0.5 }],
  ['water_tower', { h: 11, x: 44, z: 24, ry: 1.1 }], ['stagecoach', { h: 2.8, x: 50, z: -3, ry: 1.75 }],
  ['cactus', { h: 5, x: -60, z: -6, ry: 0.4 }], ['cactus', { h: 4.2, x: 62, z: 4, ry: 1.9 }], ['cactus', { h: 3.4, x: -18, z: 34, ry: 2.2 }], ['cactus', { h: 4.8, x: 22, z: -36, ry: 0.7 }], ['cactus', { h: 3.8, x: -35, z: -34, ry: 1.2 }],
  ['telegraph_pole', { h: 8, x: 55, z: -8, ry: 0 }], ['telegraph_pole', { h: 8, x: 72, z: -8.5, ry: 0 }], ['telegraph_pole', { h: 8, x: -56, z: -6.6, ry: 0 }],
  ['horse', { h: 1.75, x: 21.5, z: -9.9, ry: 1.45 }], ['hitching_post', { h: 1.15, x: 21.6, z: -10.9, ry: 0 }],
  ['horse', { h: 1.7, x: -23.5, z: -9.9, ry: -1.6 }], ['hitching_post', { h: 1.15, x: -23.4, z: -10.9, ry: 0 }],
  ['poker_table', { h: 0.95, x: -21, z: 10.5, ry: 0.4 }],
  ['lantern', { h: 0.5, x: -10.2, z: -10.6, ry: 0, lamp: 1 }], ['lantern', { h: 0.5, x: 10.8, z: -10.4, ry: 0, lamp: 1 }], ['lantern', { h: 0.5, x: 25, z: -10.4, ry: 0, lamp: 1 }],
  ['barrels', { h: 1.0, x: 26.5, z: -9.6, ry: 0.4 }], ['crates', { h: 1.3, x: -26.5, z: -10, ry: 0.2 }], ['crates', { h: 1.2, x: 27, z: 10.5, ry: -0.6 }],
  ['water_trough', { h: 0.8, x: -19.5, z: -10.2, ry: 0 }], ['hay_bales', { h: 1.3, x: -33, z: 9.5, ry: 0.8 }],
  ['covered_wagon', { h: 3.2, x: -40, z: 2.5, ry: 1.4 }], ['outhouse', { h: 2.5, x: 36.5, z: 19, ry: -2.6 }],
  ['cactus', { h: 4.6, x: -47, z: -18, ry: 1 }], ['cactus', { h: 3.6, x: 49, z: 16, ry: 2.6 }], ['cactus', { h: 3, x: -45, z: 17, ry: 0.2 }],
  ['telegraph_pole', { h: 8, x: -40, z: -7, ry: 0 }],
];
// Painted signs for the main buildings (planks board, lettering in the game's Rye face)
const SIGNS = { bank: 'Dry Creek Bank', saloon: 'Saloon', general_store: 'General Store', sheriff_office: 'Sheriff' };
// The Gilded Spur, inside: tile centres are x = -10.4 + 1.6 i, z = -7.2 + 1.6 j. The bar runs across the room with room
// behind it, the poker game is in the middle, round tables (flip: tip one over for full cover) round the floor, the
// front doors on the west wall (the way out) and the back door on the east wall (where the marshal's men come in)
const SALOON = [
  ['bar_counter', { h: 1.15, x: -1.6, z: -4.0, ry: 0, cover: 'full', len: 9.4 }],
  ['back_cabinet', { h: 2.1, x: -1.6, z: -7.55, ry: 0, cover: 'full' }],
  ['bottles', { h: 0.34, x: -2.15, z: -7.5, y: 2.1, ry: 0.2 }], ['bottles', { h: 0.34, x: -1.05, z: -7.5, y: 2.1, ry: -0.4 }],   // (on the cabinet top: it spans x -2.55 to -0.65)
  ['bottles', { h: 0.3, x: 1.4, z: -4.0, y: 1.15, ry: 1.1 }], ['bottles', { h: 0.3, x: -4.6, z: -4.05, y: 1.15, ry: 2.4 }],
  ['bar_mirror', { h: 1.5, x: -1.6, z: -7.92, y: 2.55, ry: 0 }],
  ['grandfather_clock', { h: 2.3, x: -10.45, z: -7.45, ry: 0, cover: 'full' }],
  ['poker_table', { h: 0.95, x: 0.8, z: 0.8, ry: 0, cover: 'half', flip: true }],
  ['lantern', { h: 0.42, x: 1.25, z: 0.55, y: 0.95, ry: 0, lamp: 1 }], ['lantern', { h: 0.42, x: -5.2, z: -3.95, y: 1.15, ry: 0, lamp: 1 }],
  ['saloon_table', { h: 0.8, x: -5.6, z: -0.8, ry: 0.3, cover: 'half', flip: true }],
  ['saloon_table', { h: 0.8, x: 5.6, z: 2.4, ry: 1.1, cover: 'half', flip: true }],
  ['saloon_table', { h: 0.8, x: -2.4, z: 4.0, ry: 2.0, cover: 'half', flip: true }],
  ['saloon_table', { h: 0.8, x: 7.2, z: -2.4, ry: 0.7, cover: 'half', flip: true }],
  ['saloon_chair', { h: 1.0, x: -6.45, z: -0.5, ry: 1.9 }], ['saloon_chair', { h: 1.0, x: 6.45, z: 2.0, ry: -1.4 }],
  ['barrels', { h: 1.1, x: 8.8, z: 0.8, ry: 0.3, cover: 'half' }],
  ['crates', { h: 1.5, x: 5.6, z: -5.6, ry: 0.1, cover: 'full' }],
  // its own building on the edge of town: a horse at the rail outside the front doors, open country beyond
  ['hitching_post', { h: 1.1, x: -14.0, z: 4.6, ry: Math.PI / 2 }], ['horse', { h: 1.7, x: -15.4, z: 4.2, ry: 0.1 }],
];
// Units. aim: base hit %. gun: revolver | lever_rifle | shotgun
const ROSTER = SAL ? [
  // the gang: Cole at the card table across from the marshal, the others spread round the room
  { id: 'cole', file: 'outlaw', side: 'o', name: 'Cole Harlan', role: 'Gunslinger', h: 1.82, x: 0.8, z: 2.4, gun: 'revolver', hp: 8, aim: 72 },
  { id: 'mae', file: 'sharpshooter', side: 'o', name: 'Mae Turner', role: 'Sharpshooter', h: 1.7, x: -8.8, z: -2.4, gun: 'lever_rifle', hp: 6, aim: 80 },
  { id: 'kid', file: 'young_outlaw', side: 'o', name: 'Kid Reyes', role: 'Scout', h: 1.74, x: -3.2, z: 2.4, gun: 'revolver', hp: 6, aim: 66, move: 8 },
  { id: 'elias', file: 'old_gunslinger', side: 'o', name: 'Elias Crane', role: 'Shotgunner', h: 1.78, x: -4.0, z: 5.6, gun: 'shotgun', hp: 8, aim: 64 },
  // the marshal deals; his men hold the bar, the back and the corner
  { id: 'sheriff', file: 'sheriff', side: 'l', name: 'Marshal Crowe', h: 1.85, x: 0.8, z: -0.8, gun: 'revolver', hp: 12, aim: 72, boss: true },
  { id: 'deputy', file: 'deputy', side: 'l', name: 'Deputy Pike', h: 1.8, x: -0.8, z: -5.6, gun: 'lever_rifle', hp: 5, aim: 66 },
  { id: 'pink', file: 'pinkerton', side: 'l', name: 'Agent Voss', h: 1.83, x: 8.8, z: -2.4, gun: 'revolver', hp: 6, aim: 70 },
  { id: 'heavy', file: 'pinkerton_heavy', side: 'l', name: 'Agent Brand', h: 1.95, x: 7.2, z: 5.6, gun: 'shotgun', hp: 9, aim: 62 },
] : [
  { id: 'cole', file: 'outlaw', side: 'o', name: 'Cole Harlan', role: 'Gunslinger', h: 1.82, x: -2.6, z: 4.2, gun: 'revolver', hp: 8, aim: 72 },
  { id: 'mae', file: 'sharpshooter', side: 'o', name: 'Mae Turner', role: 'Sharpshooter', h: 1.7, x: 9.3, z: 4.1, gun: 'lever_rifle', hp: 6, aim: 80 },
  { id: 'kid', file: 'young_outlaw', side: 'o', name: 'Kid Reyes', role: 'Scout', h: 1.74, x: 3.6, z: 4.5, gun: 'revolver', hp: 6, aim: 66, move: 8 },
  { id: 'elias', file: 'old_gunslinger', side: 'o', name: 'Elias Crane', role: 'Shotgunner', h: 1.78, x: -9.5, z: 6.2, gun: 'shotgun', hp: 8, aim: 64 },
  { id: 'sheriff', file: 'sheriff', side: 'l', name: 'Sheriff Hale', h: 1.85, x: -3.2, z: -6.6, gun: 'revolver', hp: 7, aim: 72 },
  { id: 'deputy', file: 'deputy', side: 'l', name: 'Deputy Pike', h: 1.8, x: 6.6, z: -6.6, gun: 'lever_rifle', hp: 5, aim: 66 },
  { id: 'pink', file: 'pinkerton', side: 'l', name: 'Agent Voss', h: 1.83, x: -9.5, z: -5.6, gun: 'revolver', hp: 6, aim: 70 },
  { id: 'heavy', file: 'pinkerton_heavy', side: 'l', name: 'Agent Brand', h: 1.95, x: 13.0, z: -7.0, gun: 'shotgun', hp: 9, aim: 62 },
];
// Reinforcements when the vault blows
const REINF = [
  { id: 'pink2', file: 'pinkerton', side: 'l', name: 'Agent Crowe', h: 1.83, x: 19, z: -3.5, gun: 'lever_rifle', hp: 6, aim: 70 },
  { id: 'deputy2', file: 'deputy', side: 'l', name: 'Deputy Shaw', h: 1.8, x: 19, z: 1.5, gun: 'revolver', hp: 5, aim: 64 },
];
const GUN = {
  revolver: { ammo: 6, dmg: [3, 4], range: 12, len: 0.3, grip: 0.12 },
  lever_rifle: { ammo: 5, dmg: [3, 5], range: 18, len: 1.02, grip: 0.36 },
  shotgun: { ammo: 2, dmg: [4, 6], range: 7, len: 0.95, grip: 0.34 },
};
const CLIP = {
  idle: 'Idle', alert: 'Alert', walk: 'Walk', run: 'Run', cover: 'CrouchLookAroundBow', aim: 'Female Crouch Pick Gun Point Forward',
  hit: 'Gunshot Reaction', die: 'dying backwards', throw: 'Crouch Pull and Throw', reload: 'Standing Reload', creload: 'Kneeling Reload',
};
const AIM_FROM = 1.05, AIM_FIRE = 1.72;
const DYN_RANGE = 11;   // tiles (XCOM grenades reach about 10 to 11)   // inside the crouch-aim clip: rise from cover, gun forward

// =====================================================================
// Loading
// =====================================================================
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = {};
// Sharper props on desktop: the street props and buildings ship with 512 px textures to fit phone and iPad memory;
// on the high setting with a mouse (not touch) they load from assets/models/hd, built from the 1024 px Meshy masters
// (same geometry, about 250 MB more texture memory, which an iPad can't hold). ?hdtex forces them on, ?nohd off.
const HD_MODELS = new Set(['bank', 'barrels', 'cactus', 'covered_wagon', 'crates', 'general_store', 'hay_bales', 'hitching_post', 'horse', 'lantern', 'outhouse', 'poker_table', 'saloon', 'sheriff_office', 'stagecoach', 'telegraph_pole', 'wanted_board', 'water_tower', 'water_trough']);
const HDTEX = /nohd/.test(QS) ? false : (HIGH && !TOUCH) || /hdtex/.test(QS);
const load = f => (cache[f] ||= loader.loadAsync(`assets/models/${HDTEX && HD_MODELS.has(f) ? 'hd/' : ''}${f}.glb`));
let toLoad = 0, loaded = 0;
function loadBar(f, label) {   // downloads fill the bar to 90%; getting the effects ready fills the rest
  const b = $('#loadFill'), t = $('#loadTxt'); if (b) b.style.width = (100 * f) + '%';
  if (t) t.textContent = label || `Loading The Town · ${Math.round(100 * f)}%`;
}
function loadTick() { loaded++; loadBar(0.9 * loaded / toLoad); }
function fitHeight(obj, h, floor = 0) {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  obj.scale.multiplyScalar(h / Math.max(1e-6, b.max.y - b.min.y)); obj.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(obj);
  obj.position.x -= (b2.min.x + b2.max.x) / 2; obj.position.z -= (b2.min.z + b2.max.z) / 2; obj.position.y -= b2.min.y + floor * h;
}
function prep(root, kind) { root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) {
  // see-through glass (the bar's bottles): a lamp's pinpoint highlight on mirror-smooth glass bloomed into a white haze
  // across the card-table shot, and transmission costs a whole extra render of the scene. Plain tinted glass instead.
  if (o.material.transmission > 0) { const g = o.material; o.material = new THREE.MeshStandardMaterial({ color: g.color, map: g.map, transparent: true, opacity: 0.6, roughness: Math.max(0.45, g.roughness), metalness: 0, depthWrite: false }); o.castShadow = false; }
  o.material.envMapIntensity = 0.8; if (kind) look(o.material, kind);
  if (PC) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) if (o.material[k]) o.material[k].anisotropy = ANISO;
  // characters: Meshy's metal maps read cloth and skin as part-metal, which mirrors the bright sky as a pale sheen
  if (kind === 'o' || kind === 'l') { o.material.metalness = Math.min(o.material.metalness, 0.12); o.material.envMapIntensity = 0.45; o.material.emissiveIntensity = 0; }
} } }); }
// Look pass on the Meshy textures (they come out flat and grey): props get more saturation and contrast so paint and
// wood grain read in the sun; characters get a warm rim so they stand off the dirt.
const looked = new WeakSet();
function look(m, kind) {
  if (looked.has(m)) return; looked.add(m);
  const rim = null;   // 0.2.2: no rim glow on characters (it washed them out, worst in falls); they are lit by the scene only
  m.customProgramCacheKey = () => 'look2-' + kind;
  const wood = kind === 'bld' || kind === 'prop';
  m.onBeforeCompile = sh => {
    if (wood) {
      // Weathered wood: the ambientCG planks grain and a grime mottle laid over the Meshy paint in world space
      // (triplanar), tin on the roofs, dirt splashed up the bottom of the walls. Buildings get it strongest.
      Object.assign(sh.uniforms, { tPlank: { value: DETAIL.plank }, tTin: { value: DETAIL.tin }, tMottle: { value: DETAIL.mottle }, uDet: { value: kind === 'bld' ? 0.62 : 0.3 } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWNrm;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNrm = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWNrm; uniform sampler2D tPlank, tTin, tMottle; uniform float uDet;');
    }
    if (wood) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = max(mix(vec3(l), diffuseColor.rgb, 1.3), 0.0);
        diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.15)) * 1.1;
        vec3 an = abs(normalize(vWNrm)); float side = an.x + an.z + 1e-3;
        float gx = dot(texture2D(tPlank, vWPos.zy * vec2(0.5, 0.55)).rgb, vec3(0.33)), gz = dot(texture2D(tPlank, vWPos.xy * vec2(0.5, 0.55)).rgb, vec3(0.33));
        float grain = (gx * an.x + gz * an.z) / side;
        float mot = texture2D(tMottle, vWPos.xz * 0.07 + vec2(vWPos.y * 0.09, 0.0)).r;
        vec3 det = vec3(0.62 + 0.95 * grain) * (0.82 + 0.36 * mot);
        if (vWNrm.y > 0.55) { float tin = dot(texture2D(tTin, vWPos.xz * 0.3).rgb, vec3(0.33)); det = mix(det, vec3(0.55 + 0.8 * tin) * vec3(1.0, 0.93, 0.86), smoothstep(0.55, 0.8, vWNrm.y) * step(1.8, vWPos.y)); }
        diffuseColor.rgb *= mix(vec3(1.0), det, uDet);
        diffuseColor.rgb *= mix(vec3(0.72, 0.62, 0.5), vec3(1.0), smoothstep(0.0, 1.1, vWPos.y));   // dirt splashed up the base
      }`);
    // characters: white shirts and sleeves came in at full white (albedo 1.0) and blew out in the sun (Jacob: "textures
    // are a mess"); real white cloth reflects about 75%, so only the near-white texels are pulled down
    if (kind === 'o' || kind === 'l') sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float hi = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b); diffuseColor.rgb *= mix(1.0, 0.74, smoothstep(0.55, 0.95, hi)); }`);
    if (rim) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float f = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0); totalEmissiveRadiance += vec3(${rim}) * pow(f, 3.0) * 0.55; }`);
  };
}
function place(inner, x, z, ry) { const g = new THREE.Group(); g.add(inner); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); return g; }

// =====================================================================
// Grid, cover, line of sight
// =====================================================================
const TS = 1.6, GX0 = SAL ? -11.2 : -20.8, GZ0 = SAL ? -8 : -10.4, NX = SAL ? 14 : 28, NZ = SAL ? 10 : 13;   // the saloon room: 14 x 10 tiles
const tx = i => GX0 + (i + 0.5) * TS, tz = j => GZ0 + (j + 0.5) * TS;
const ti = x => Math.floor((x - GX0) / TS), tj = z => Math.floor((z - GZ0) / TS);
const inGrid = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ;
const K = (i, j) => j * NX + i;
const blocked = new Uint8Array(NX * NZ);
const coverOf = new Int8Array(NX * NZ);
const props = [];
let doorTile = null;
function rebuildGrid() {
  gridVer++; blocked.fill(0); coverOf.fill(0);
  for (const p of props) if (p.alive && p.o.cover) {
    // a pole is thinner than a tile: the tile it stands on is half cover (Jacob: "that pole is cover")
    if (p.o.pole) { const c = p.box.getCenter(new THREE.Vector3()), i = ti(c.x), j = tj(c.z); if (inGrid(i, j)) { blocked[K(i, j)] = 1; coverOf[K(i, j)] = Math.max(coverOf[K(i, j)], 1); } continue; }
    const b = p.box, sh = p.o.bank ? 0.6 : 0.1, pad = TS * 0.35;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = tx(i), z = tz(j);
      if (x > b.min.x + sh - pad && x < b.max.x - sh + pad && z > b.min.z + sh - pad && z < b.max.z - sh + pad) {
        blocked[K(i, j)] = 1; coverOf[K(i, j)] = Math.max(coverOf[K(i, j)], p.o.cover === 'full' ? 2 : 1);
      }
    }
  }
  if (doorTile) { blocked[K(...doorTile)] = 0; coverOf[K(...doorTile)] = 0; }
  for (const p of props) if (p.flipped && p.alive) { const c = p.tile; blocked[K(...c)] = 1; coverOf[K(...c)] = 2; }   // a flipped table holds its own tile
}
const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function coverAt(i, j, sx, sz) {
  let best = 0; const dx = sx - tx(i), dz = sz - tz(j), dl = Math.hypot(dx, dz) || 1;
  for (const [a, b] of DIR4) {
    const ni = i + a, nj = j + b; if (!inGrid(ni, nj)) continue;
    const c = coverOf[K(ni, nj)]; if (!c) continue;
    if ((a * dx + b * dz) / dl > 0.35) best = Math.max(best, c);
  }
  return best;
}
function hasCover(i, j) { let m = 0; for (const [a, b] of DIR4) if (inGrid(i + a, j + b)) m = Math.max(m, coverOf[K(i + a, j + b)]); return m; }
function los(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.4);
  const ai = ti(ax), aj = tj(az), bi = ti(bx), bj = tj(bz);
  for (let s = 1; s < n; s++) {
    const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n, i = ti(x), j = tj(z);
    if (!inGrid(i, j)) continue;
    if (coverOf[K(i, j)] === 2 && Math.max(Math.abs(i - ai), Math.abs(j - aj)) > 1 && Math.max(Math.abs(i - bi), Math.abs(j - bj)) > 1) return false;
  }
  return true;
}
function reach(u, maxCost) {
  const dist = new Float32Array(NX * NZ).fill(Infinity), prev = new Int32Array(NX * NZ).fill(-1);
  const occ = new Set(units.filter(o => standing(o) && o !== u).map(o => K(o.i, o.j)));
  const s = K(u.i, u.j); dist[s] = 0; const open = [s];
  while (open.length) {
    let bi = 0; for (let q = 1; q < open.length; q++) if (dist[open[q]] < dist[open[bi]]) bi = q;
    const c = open.splice(bi, 1)[0], ci = c % NX, cj = (c / NX) | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const ni = ci + a, nj = cj + b; if (!inGrid(ni, nj)) continue;
      const n = K(ni, nj); if (blocked[n] || occ.has(n)) continue;
      if (u.side === 'l' && doorTile && ni === doorTile[0] && nj === doorTile[1]) continue;
      if (a && b && (blocked[K(ci + a, cj)] || blocked[K(ci, cj + b)])) continue;
      const nd = dist[c] + (a && b ? 1.41 : 1); if (nd > maxCost || nd >= dist[n]) continue;
      dist[n] = nd; prev[n] = c; open.push(n);
    }
  }
  return { dist, prev };
}
function pathTo(r, i, j) { const out = []; let c = K(i, j); while (c >= 0) { out.unshift([c % NX, (c / NX) | 0]); c = r.prev[c]; } return out; }

// =====================================================================
// Units
// =====================================================================
const units = [];
// Soft team-coloured pool of light under each man (gold outlaws, red lawmen) so they read against the street
const DISC_GEO = new THREE.PlaneGeometry(1.5, 1.5);
const discTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.55, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const DISC_O = new THREE.MeshBasicMaterial({ map: discTex, color: 0xffc35a, transparent: true, opacity: 0.13, depthWrite: false });
const DISC_L = new THREE.MeshBasicMaterial({ map: discTex, color: 0xff5236, transparent: true, opacity: 0.12, depthWrite: false });
const CONTACT = new THREE.MeshBasicMaterial({ map: discTex, color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });   // soft contact shadow: plants him on the ground
const claimed = new Set();
async function makeUnit(d) {
  const gltf = await load(d.file);
  const m = skClone(gltf.scene);
  // knuckles first: the copies share geometry already weighted to them, and sizing him reads the skin
  const hb = {}; m.traverse(o => { if (o.isBone) hb[o.name] = o; });
  const knR = hb.RightHand && addKnuckles(m, hb.RightHand, 'Right'), knL = hb.LeftHand && addKnuckles(m, hb.LeftHand, 'Left');
  const thR = knR && addThumb(m, hb.RightHand, 'Right', knR), thL = knL && addThumb(m, hb.LeftHand, 'Left', knL);   // after both knuckles, in the same order on every man
  prep(m, d.side); fitHeight(m, d.h);
  // one man to a tile (Jacob): riders are made together and each waits on its model and clips before it joins the
  // list, so a tile is claimed the moment it's chosen, or two riders could both pick it
  let i = clamp(ti(d.x), 0, NX - 1), j = clamp(tj(d.z), 0, NZ - 1);
  const taken = (a, b) => blocked[K(a, b)] || claimed.has(K(a, b)) || units.some(o => standing(o) && o.i === a && o.j === b);
  if (taken(i, j)) {
    outer: for (let r = 1; r < 5; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const ni = i + a, nj = j + b; if (inGrid(ni, nj) && !taken(ni, nj)) { i = ni; j = nj; break outer; } }
  }
  claimed.add(K(i, j));
  const g = place(m, tx(i), tz(j), d.side === 'o' ? Math.PI : 0);
  const mixer = new THREE.AnimationMixer(m);
  const acts = {}; for (const c of gltf.animations) acts[c.name] = mixer.clipAction(c);
  // Long guns: recorded rifle idle, aim, crouch, walk and run (Mixamo Pro Rifle Pack retargeted onto this Meshy rig,
  // tools/retarget) so the gun is carried and shouldered by real motion, not IK on top of pistol-hand clips
  let C = { ...CLIP, sneak: 'Cautious Crouch Walk Forward', aim: CLIP.alert };
  if (d.gun === 'revolver') {
    // Revolvers: recorded pistol idle, aim, shoot and reload (Quaternius Universal Animation Library, CC0, retargeted
    // with tools/retarget/rt_ual.html) so the arm and the grip come from real motion, not IK on top of the Alert clip
    const pc = await animClips(d.file, 'pistol');
    if (pc) { for (const c of pc) acts[c.name] = mixer.clipAction(c); C = { ...C, aim: 'P Pistol Aim Neutral', fire: 'P Pistol Shoot', reload: 'P Pistol Reload', creload: 'P Pistol Reload', pistol: true }; }
    // In cover and creeping into it: a real crouch (Quaternius) with the gun held low and ready in both hands, in
    // place of the archery crouch whose arms spread wide and empty
    const hc = await animClips(d.file, 'hit'), pi = acts['P Pistol Idle'];
    if (hc && pi) {
      for (const c of hc) acts[c.name] = mixer.clipAction(c);
      const ci = acts['P Crouch Idle'], cf = acts['P Crouch Fwd'];
      if (ci) { const c = withArms(ci.getClip(), pi.getClip(), 'P Crouch Pistol'); acts[c.name] = mixer.clipAction(c); C.cover = c.name; }
      if (cf) { const c = withArms(cf.getClip(), pi.getClip(), 'P Crouch Walk Pistol'); acts[c.name] = mixer.clipAction(c); C.sneak = c.name; }
    }
    // Aim and fire one-handed, the gunslinger way: the recorded two-hand aim left the empty left hand hanging in the air
    // by his face; it now stays down at his side
    // Overwatch in cover: the cover crouch with the gun arm up and pointed down the lane
    const ca = acts['P Crouch Idle'], pa = acts['P Pistol Aim Neutral'];
    if (ca && pa) { const c = withArms(ca.getClip(), acts[C.aim].getClip(), 'P Crouch Aim', [...ARMB.slice(4), 'Spine', 'Spine01', 'Spine02', 'neck', 'Head']); acts[c.name] = mixer.clipAction(c); C.owc = c.name; }   // crouched legs and free hand, upright torso and gun arm
    const rest = acts[C.idle];
    if (rest) for (const k of ['aim', 'fire']) { const a = acts[C[k]]; if (!a) continue;
      const c = withArms(a.getClip(), rest.getClip(), C[k] + ' One Hand', ARMB.slice(0, 4)); acts[c.name] = mixer.clipAction(c); C[k] = c.name; }
  } else {
    const rc = await animClips(d.file, 'rifle');
    if (rc) { for (const c of rc) acts[c.name] = mixer.clipAction(c); C = { ...C, idle: 'R Idle', alert: 'R Idle', cover: 'R Idle Crouching', walk: 'R Walk Forward', run: 'R Run Forward', sneak: 'R Walk Crouching Forward', aim: 'R Idle Aiming', owc: 'R Idle Crouching Aiming', rifle: true }; }
  }
  // Recorded deaths for every man: front, back, side and head shots, and one from a crouch (Mixamo Pro Rifle Pack and
  // Pro Magic Pack, retargeted with tools/retarget/rt_death.html); physics takes over partway through each one
  animClips(d.file, 'death').then(dc => { if (dc) for (const c of dc) { trimDeath(c); acts[c.name] = mixer.clipAction(c); } });   // in the background: not needed until someone dies
  animClips(d.file, 'react').then(rc => { if (rc) for (let c of rc) {   // Mixamo Pro Magic Pack hit reactions
    const h = c.tracks[0] && c.tracks[0].times; if (h && h.length > 2) { c.duration = h[h.length - 2]; c.trim(); }   // (the last key snaps back to the first: cut)
    if (acts['R Idle']) continue;   // riflemen: these are spell-casting reactions; even with the rifle arms grafted on, the rifle swings down and back as he bends. They keep their rifle reaction until a rifle hit-reaction set comes from Mixamo
    acts[c.name] = mixer.clipAction(c); } });
  if (d.gun !== 'revolver') animClips(d.file, 'rreact').then(rc => { if (rc) for (const c of rc) acts[c.name] = mixer.clipAction(c); });   // Mixamo rifle hit reactions (mixamo.com, 0.8.8)
  else animClips(d.file, 'mpistol').then(pc => { if (!pc) return;   // Mixamo Pistol/Handgun Locomotion Pack and Pistol Kneeling Idle (mixamo.com, 0.8.8)
    // Gun drawn after his first shot (0.8.12, Jacob): the pack's recorded pistol idle, walk and run, so he stops
    // holstering between shots and carries it through the fight. Before the first shot he stays holstered as before.
    const DRAWN = { 'R Pistol Idle': 'P Pistol Drawn Idle', 'R Pistol Walk': 'P Pistol Drawn Walk', 'R Pistol Run': 'P Pistol Drawn Run' };
    for (const c of pc) if (DRAWN[c.name]) { c.name = DRAWN[c.name]; if (!/Idle/.test(c.name)) flattenTravel(c); acts[c.name] = mixer.clipAction(c); }
    if (acts['P Pistol Drawn Idle'] && acts['P Pistol Drawn Walk'] && acts['P Pistol Drawn Run'])
      C.drawnSet = { idle: 'P Pistol Drawn Idle', alert: 'P Pistol Drawn Idle', walk: 'P Pistol Drawn Walk', run: 'P Pistol Drawn Run' };
    const k = pc.find(c => c.name === 'R Pistol Kneeling Idle'); if (!k) return;
    // overwatch in cover: a real kneel, both hands on the revolver, in place of the cover crouch with a pistol arm grafted on
    k.name = 'P Pistol Kneel Aim'; acts[k.name] = mixer.clipAction(k); C.owc = k.name; });
  animClips(d.file, 'drop').then(dc => { if (dc) { dc[0].name = 'Drop To Crouch'; acts[dc[0].name] = mixer.clipAction(dc[0]); } });   // run into cover: drop into the crouch (Mixamo Standing Idle To Crouch)
  animClips(d.file, 'throw').then(tc => { if (!tc) return; const c = tc[0];
    // the source is a goalkeeper's throw with a run-up: pin the hips over his tile (height kept) so he throws from where he stands
    for (const t of c.tracks) if (t.name === 'Hips.position') { const v = t.values; for (let k = 0; k < v.length; k += 3) { v[k] = v[0]; v[k + 2] = v[2]; } }
    c.name = 'Throw Overhand'; acts[c.name] = mixer.clipAction(c); });   // standing overhand throw (Mixamo, retargeted with tools/retarget/rt_throw.html)
  if (d.gun !== 'revolver') animClips(d.file, 'hit').then(hc => { if (hc) for (const c of hc) if (!acts[c.name]) acts[c.name] = mixer.clipAction(c); });   // head and chest hit reactions
  const bones = {}; m.traverse(o => { if (o.isBone) bones[o.name] = o; });
  for (const k of ['walk', 'run', 'sneak']) if (acts[C[k]]) flattenTravel(acts[C[k]].getClip());
  const hand = bones.RightHand;
  const u = Object.assign({}, d, { C, g, m, mixer, acts, hand, bones, aimW: 0, aimGoal: 0, aimAt: new THREE.Vector3(), kick: 0, springs: [], jl: new Map(), i, j, max: d.hp, ap: 2, ammo: GUN[d.gun].ammo, alive: true, down: false, ow: false, hunker: false, cur: null, muzzle: null, tag: null });
  u.muzzle = await attachGun(hand, d.gun);
  u.knR = knR; u.knL = knL; u.thR = thR; u.thL = thL; seatGun(u);
  u.disc = new THREE.Mesh(DISC_GEO, d.side === 'o' ? DISC_O : DISC_L); u.disc.rotation.x = -Math.PI / 2; u.disc.renderOrder = 3; scene.add(u.disc);
  u.contact = new THREE.Mesh(DISC_GEO, CONTACT); u.contact.rotation.x = -Math.PI / 2; u.contact.scale.setScalar(0.62); u.contact.renderOrder = 3; scene.add(u.contact);
  u.hip0 = bones.Hips.getWorldPosition(new THREE.Vector3()).y - g.position.y;   // standing hips height (rest pose)
  units.push(u); claimed.delete(K(i, j));
  setIdle(u, true);
  mixer.update(Math.random() * 3);
  return u;
}
// Some locomotion clips still carry their forward travel: the hips glide ~2 m ahead over one loop, then snap back
// when it repeats (a rubber-band pop every half second on the rifle run). Take that travel out of the Hips track
// (the game moves the man) and keep it as the clip's own ground speed, so the legs can be paced to the ground.
function flattenTravel(clip) {
  if (clip.userData && clip.userData.flat) return;
  clip.userData = clip.userData || {}; clip.userData.flat = true;
  const tr = clip.tracks.find(t => /(^|[.:])Hips\.position$/.test(t.name)); if (!tr || tr.times.length < 2) return;
  // fit the forward drift over the keys (the last key is often a copy of the first: a sawtooth, not a ramp)
  const v = tr.values, n = tr.times.length, t0 = tr.times[0], T = tr.times[n - 1] - t0, m = n - 1;
  let st = 0, sx = 0, sz = 0, stt = 0, stx = 0, stz = 0;
  for (let k = 0; k < m; k++) { const t = tr.times[k] - t0; st += t; sx += v[3 * k]; sz += v[3 * k + 2]; stt += t * t; stx += t * v[3 * k]; stz += t * v[3 * k + 2]; }
  const den = m * stt - st * st; if (m < 2 || !den) return;
  const kx = (m * stx - st * sx) / den, kz = (m * stz - st * sz) / den, D = Math.hypot(kx, kz) * T;
  if (D < 0.15 * Math.abs(v[1])) return;                                  // in place already
  const saw = Math.hypot(v[3 * m] - v[0], v[3 * m + 2] - v[2]) < 0.25 * D;
  for (let k = 0; k < n; k++) { if (k === m && saw) { v[3 * k] = v[0]; v[3 * k + 2] = v[2]; continue; } const t = tr.times[k] - t0; v[3 * k] -= kx * t; v[3 * k + 2] -= kz * t; }
  clip.userData.travel = D;
}
// Ground speed (m/s) the legs of a locomotion clip are made for, on this man. Clips that came in place were measured
// (planted foot slips least): the Meshy Run at 4.6 m/s and Walk at 1.4 m/s.
const NATSPD = { Run: 4.6, Walk: 1.4 };
function natSpeed(u, name) {
  const c = u.acts[name] && u.acts[name].getClip(); if (!c) return 0;
  const k = c.userData.travel > 0.05 ? c.userData.travel * u.bones.Hips.parent.getWorldScale(_va).x / c.duration : NATSPD[name] || 0;
  return k;
}
const rcCache = {};
// A body clip with the arms (shoulders down to the hands) held in another clip's pose, e.g. a crouch with the gun up
const ARMB = ['LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'];
function withArms(body, arms, name, bones = ARMB) {
  const isArm = t => bones.some(b => t.name === b + '.quaternion');
  const tracks = body.tracks.filter(t => !isArm(t)).map(t => t.clone());
  for (const t of arms.tracks) if (isArm(t)) { const v = t.values.slice(0, 4); tracks.push(new THREE.QuaternionKeyframeTrack(t.name, [0, body.duration], [...v, ...v])); }
  return new THREE.AnimationClip(name, body.duration, tracks);
}
function animClips(file, kind) { return (rcCache[file + kind] ||= fetch(`assets/anim/${file}_${kind}.json`).then(r => r.ok ? r.json() : null).then(j => j && j.clips.map(c => THREE.AnimationClip.parse(c))).catch(() => null)); }
// Hands that close. None of the rigs has finger bones: the hands are modelled flat and skinned to the wrist alone, so
// every gun sat against an open palm (the gun-handling audit). At load each hand gets one knuckle bone: the vertices
// past the knuckle line move onto it (blended over the last of the palm), and turning it curls the fingers round the
// grip like a mitten. Every rig has the hand's +Y along the fingers, the thumb on -X (right) / +X (left), and the
// which way the fingers close is found per hand (curlSide). Clones share geometry, so the weights are moved once and later clones only add the bone.
function addKnuckles(root, hand, side) {
  let F = null;
  root.traverse(m => {
    if (F || !m.isSkinnedMesh) return; const sk = m.skeleton, hi = sk.bones.indexOf(hand); if (hi < 0) return;
    const geo = m.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    const B = new THREE.Matrix4().copy(sk.boneInverses[hi]).multiply(m.bindMatrix), p = new THREE.Vector3();
    const kd = (geo.userData.knuckles ||= {});
    let L = kd[side] && kd[side].L;
    if (!L) { L = 0; for (let k = 0; k < pos.count; k++) for (let c = 0; c < 4; c++) if (si.getComponent(k, c) === hi && sw.getComponent(k, c) > 0.5) { p.fromBufferAttribute(pos, k).applyMatrix4(B); L = Math.max(L, p.y); } }
    if (!(L > 0)) return;
    const ky = 0.55 * L;
    F = new THREE.Bone(); F.name = side + 'Knuckles'; F.position.set(0, ky, 0); hand.add(F);
    const fi = sk.bones.length; sk.bones.push(F);
    // (a cloned skeleton shares its boneInverses array with the model it was cloned from: copy it first, or the next
    // man cloned from that model gets a mismatched list and a broken skin; the posse riders did)
    sk.boneInverses = sk.boneInverses.slice(0, fi);
    sk.boneInverses.push(new THREE.Matrix4().makeTranslation(0, -ky, 0).multiply(sk.boneInverses[hi]));
    sk.boneMatrices = new Float32Array(sk.bones.length * 16); if (sk.boneTexture) { sk.boneTexture.dispose(); sk.boneTexture = null; }
    F.userData.L = L;
    if (kd[side]) { if (kd[side].fi !== fi) console.warn('knuckle bone index differs', side); return; }
    kd[side] = { L, fi };
    for (let k = 0; k < pos.count; k++) {
      p.fromBufferAttribute(pos, k).applyMatrix4(B);
      const f = clamp((p.y - 0.48 * L) / (0.12 * L), 0, 1); if (f <= 0) continue;
      let hs = -1, free = -1; for (let c = 0; c < 4; c++) { if (si.getComponent(k, c) === hi && sw.getComponent(k, c) > 0) hs = c; if (sw.getComponent(k, c) === 0) free = c; }
      if (hs < 0) continue; const w = sw.getComponent(k, hs);
      if (f >= 1 || free < 0) { if (f >= 0.5) si.setComponent(k, hs, fi); continue; }
      sw.setComponent(k, hs, w * (1 - f)); si.setComponent(k, free, fi); sw.setComponent(k, free, w * f);
    }
    si.needsUpdate = true; sw.needsUpdate = true;
  });
  return F;
}
// The thumb. The hands are modelled with it standing straight up off the palm (+Z), so on the gun it stuck up above the
// hammer (Jacob, 0.8.8: "finger down next to the rest on the handle"). Each body's thumb sits differently, so it is found
// on the mesh: its tip is the vertex furthest out past the palm on the thumb side, and the thumb is every vertex within a
// thumb's length of the tip along the surface (UV seams joined), softened over the last of it so the root bends rather
// than tears. A bone at the root takes those vertices; turning it lays the thumb down.
function addThumb(root, hand, side, kn) {
  let T = null;
  root.traverse(m => {
    if (T || !m.isSkinnedMesh) return; const sk = m.skeleton, hi = sk.bones.indexOf(hand), ki = sk.bones.indexOf(kn); if (hi < 0) return;
    const geo = m.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    const kd = (geo.userData.knuckles ||= {}), key = side + 'Thumb', L = kn.userData.L, sx = side === 'Right' ? -1 : 1;
    let td = kd[key];
    if (!td) {
      const B = new THREE.Matrix4().copy(sk.boneInverses[hi]).multiply(m.bindMatrix), p = new THREE.Vector3();
      const P = new Map(), hw = k => { let w = 0; for (let c = 0; c < 4; c++) { const b = si.getComponent(k, c); if (b === hi || b === ki) w += sw.getComponent(k, c); } return w; };
      for (let k = 0; k < pos.count; k++) if (hw(k) > 0.3) P.set(k, p.fromBufferAttribute(pos, k).applyMatrix4(B).clone());
      let tip = -1, best = -Infinity;
      for (const [k, q] of P) if (q.y > 0.25 * L && q.y < 0.64 * L && sx * q.x > 0) { const sc = q.z + 0.5 * sx * q.x; if (sc > best) { best = sc; tip = k; } }
      if (tip < 0) return;
      // seams: vertices at one spot are one vertex
      const grp = new Map(), gk = q => `${Math.round(q.x * 1e3)},${Math.round(q.y * 1e3)},${Math.round(q.z * 1e3)}`;
      for (const [k, q] of P) { const g = gk(q); (grp.get(g) || grp.set(g, []).get(g)).push(k); }
      const nb = new Map(), link = (a, b) => { if (!P.has(a) || !P.has(b)) return; (nb.get(a) || nb.set(a, []).get(a)).push(b); };
      const idx = geo.index, nT = idx ? idx.count : pos.count, at = i => idx ? idx.getX(i) : i;
      for (let i = 0; i < nT; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); link(a, b); link(b, a); link(b, c); link(c, b); link(a, c); link(c, a); }
      for (const ks of grp.values()) for (const a of ks) for (const b of ks) if (a !== b) link(a, b);
      // distance from the tip along the surface (Dijkstra, a few hundred vertices)
      const D = new Map([[tip, 0]]), open = [tip], R = 0.42 * L;
      while (open.length) {
        let bi = 0; for (let i = 1; i < open.length; i++) if (D.get(open[i]) < D.get(open[bi])) bi = i;
        const a = open.splice(bi, 1)[0], da = D.get(a); if (da > R) continue;
        for (const b of nb.get(a) || []) { const d = da + P.get(a).distanceTo(P.get(b)); if (d < (D.get(b) ?? Infinity)) { if (!D.has(b)) open.push(b); D.set(b, d); } }
      }
      const W = new Map(); let root = new THREE.Vector3(), rn = 0;
      for (const [k, d] of D) { const f = clamp((R - d) / (0.14 * L), 0, 1); if (f > 0) W.set(k, f); if (d > R - 0.14 * L && d <= R) { root.add(P.get(k)); rn++; } }
      if (!rn) return; root.divideScalar(rn);
      td = kd[key] = { W, piv: root, ti: -1, done: false };
    }
    const piv = td.piv;
    T = new THREE.Bone(); T.name = side + 'Thumb'; T.position.copy(piv); hand.add(T);
    const ti = sk.bones.length; sk.bones.push(T);
    sk.boneInverses = sk.boneInverses.slice(0, ti);
    sk.boneInverses.push(new THREE.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z).multiply(sk.boneInverses[hi]));
    sk.boneMatrices = new Float32Array(sk.bones.length * 16); if (sk.boneTexture) { sk.boneTexture.dispose(); sk.boneTexture = null; }
    if (td.done) { if (td.ti !== ti) console.warn('thumb bone index differs', side); return; }
    td.done = true; td.ti = ti;
    for (const [k, f] of td.W) {
      let free = -1; for (let c = 0; c < 4; c++) if (sw.getComponent(k, c) === 0) free = c;
      for (let c = 0; c < 4; c++) {
        const b = si.getComponent(k, c), w = sw.getComponent(k, c); if (w <= 0 || (b !== hi && b !== ki)) continue;
        if (f >= 1 || free < 0) { if (f >= 0.5) si.setComponent(k, c, ti); }
        else { sw.setComponent(k, c, w * (1 - f)); si.setComponent(k, free, ti); sw.setComponent(k, free, w * f); free = -1; }
      }
    }
    si.needsUpdate = true; sw.needsUpdate = true;
  });
  return T;
}
// The gun in the fist: the grip in the palm under the curled fingers, the barrel along the knuckles, the top of the gun
// on the thumb side (it was hung 7 cm off the wrist bone, so it floated beside the hand on most bodies)
function seatGun(u) {
  const F = u.knR, piv = u.muzzle && u.muzzle.parent; if (!F || !piv) return;
  const Lm = F.userData.L * u.hand.getWorldScale(new THREE.Vector3()).x, long = u.gun !== 'revolver';
  piv.position.set(long ? -0.015 : -0.03, 0.5 * Lm, -0.025);
  piv.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1)));
  piv.userData.q0 = null; u.pv0 = null; u.pvFix = null;
}
// How far each hand is closed: the gun hand shut round the grip whenever the gun is in it; the other hand shut round a
// long gun's fore-end, cupped under a revolver held in both hands, and loose otherwise
function handCurl(u, dt) {
  if (!u.knR) return;
  const h = u.muzzle && u.muzzle.userData.holder, inHand = !!h && h.visible && h.parent === u.hand && u.alive && !u.rag;
  let r = inHand ? 1.3 : 0.35, l = 0.35;
  if (inHand && u.knL) {
    const d = u.bones.LeftHand.getWorldPosition(_gr1).distanceTo(u.hand.getWorldPosition(_gr2));
    if (u.gun !== 'revolver') l = d > 0.12 && d < 0.8 ? 1.15 : 0.35; else l = d < 0.2 ? (d < 0.11 ? TWOHAND.curl : 0.8) : 0.35;   // wrapped round the gun hand (gripTwoHand) closes fully
  }
  if (!u.alive) r = l = 0.5;
  if (inHand) { curlSide(u, u.knR); if (l > 0.5) curlSide(u, u.knL); }
  const k = Math.min(1, dt * 10);
  // the thumb folds down beside the fingers whenever that hand holds the gun (0.8.8; mirrored for the left hand)
  for (const [T, on, sz] of [[u.thR, r > 1, -1], [u.thL, l > 0.5, 1]]) if (T) { const R = T.rotation, q = on ? 1 : 0; R.x += (-0.9 * q - R.x) * k; R.z += (0.55 * sz * q - R.z) * k; }
  u.knR.rotation.x += (r * (u.knR.userData.s || -1) - u.knR.rotation.x) * k;
  if (u.knL) {   // on a long gun's fore-end the left hand closes about Z (see gripLongGun), otherwise as before
    const wrap = u.gun === 'revolver' && l >= TWOHAND.curl, z = wrap ? TWOHAND.ax === 'z' : u.knL.userData.ax === 'z' && u.gun !== 'revolver', K = u.knL.rotation;
    if (z) { K.z += (l * (wrap ? TWOHAND.zs : u.knL.userData.s) - K.z) * k; K.x += (0 - K.x) * k; } else { K.x += (l * (u.knL.userData.s || 1) - K.x) * k; K.z += (0 - K.z) * k; }
  }
}
// Which way a hand closes: the rigs don't agree (the deputy's left hand opened away from the barrel), so the first time
// a hand is on the gun it tries both ways and keeps the one that brings the fingertips to the gun
function curlSide(u, F) {
  if (F.userData.s) return;
  const hand = F.parent, L = F.userData.L, piv = u.muzzle.parent;
  hand.updateWorldMatrix(true, false); piv.updateWorldMatrix(true, false);
  const a = hand.worldToLocal(piv.getWorldPosition(new THREE.Vector3())), b = hand.worldToLocal(u.muzzle.getWorldPosition(new THREE.Vector3()));
  const seg = (p) => { const ab = b.clone().sub(a), t = clamp(p.clone().sub(a).dot(ab) / Math.max(1e-9, ab.lengthSq()), 0, 1); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
  const tip = s => new THREE.Vector3(0, 0.42 * L, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), 1.2 * s).add(F.position);
  F.userData.s = seg(tip(-1)) <= seg(tip(1)) ? -1 : 1;
}
async function attachGun(hand, kind) {
  const fit = GUN[kind];
  const gun = (await load(kind)).scene.clone(true); prep(gun);
  gun.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(gun), sz = b.getSize(new THREE.Vector3());
  gun.scale.multiplyScalar(fit.len / Math.max(sz.x, sz.y, sz.z)); gun.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(gun), c = bb.getCenter(new THREE.Vector3());
  gun.position.sub(new THREE.Vector3(bb.max.x - fit.grip * fit.len, c.y, c.z));
  const pivot = new THREE.Group(); pivot.add(gun); pivot.rotation.set(0, Math.PI, 0); pivot.position.set(0, 0.07, 0.02);
  const muzzle = new THREE.Object3D(); muzzle.position.set(-(1 - fit.grip) * fit.len, 0, 0); pivot.add(muzzle);
  hand.updateMatrixWorld(true);
  const ws = new THREE.Vector3(); hand.getWorldScale(ws);
  const holder = new THREE.Group(); holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); holder.add(pivot); hand.add(holder);
  muzzle.userData.holder = holder;
  if (kind === 'revolver') holder.visible = false;   // holstered until drawn
  return muzzle;
}
// Six of the ten recorded deaths end on a copy of their first frame (a loop closure from the retarget), so a dead man
// stood back up on the last frame and stayed standing. Cut each death at its last frame with the hips down low.
function trimDeath(c) {
  const h = c.tracks.find(t => /(^|[.:])Hips\.position$/.test(t.name)); if (!h) return;
  const v = h.values, n = h.times.length, y0 = v[1];
  let k = n - 1; while (k > 0 && v[3 * k + 1] > y0 * 0.6) k--;
  if (k > 0 && k < n - 1) { c.duration = h.times[k]; c.trim(); }
}
function play(u, name, { loop = true, fade = 0.25, from = 0, speed = 1 } = {}) {
  const a = u.acts[name]; if (!a) return null;
  if (u.cur === a && loop && a.isRunning()) return a;
  a.reset(); a.time = from; a.timeScale = speed; a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop;
  a.enabled = true; a.setEffectiveWeight(1); a.play();
  if (u.cur && u.cur !== a) u.cur.crossFadeTo(a, fade, false); else if (fade) a.fadeIn(fade);
  u.cur = a; return a;
}
// A revolver man who has fired keeps the gun out: his idle, walk and run become the recorded drawn-pistol clips
// (the clips load in the background, so this is checked again whenever he settles or moves)
function applyDrawn(u) {
  if (!u.drawn || !u.alive || !u.C.drawnSet || u.C.isDrawn) return;
  Object.assign(u.C, u.C.drawnSet, { isDrawn: true });
}
function setIdle(u, instant) {
  if (!u.alive) return;
  applyDrawn(u);
  const c = hasCover(u.i, u.j);
  // Overwatch: gun up and on the nearest foe (crouched over cover, or standing aimed in the open), so the
  // board shows who is watching; it drops when the watch ends
  const ow = u.ow && u.ammo > 0, pose = ow ? (c ? u.C.owc || u.C.cover : u.C.aim) : c ? u.C.cover : (u.side === 'o' ? u.C.idle : u.C.alert);
  play(u, pose, { fade: instant ? 0 : 0.35 });
  const f = faceFoe(u);
  if (ow && f) { u.owAim = true; u.aimGoal = 1; u.aimAt.set(f.g.position.x, f.h * 0.7, f.g.position.z); }
  else if (u.owAim) { u.owAim = false; u.aimGoal = 0; }
}
// Idle life while waiting: every so often each man shifts his weight, checks his gun, glances down the street.
// Each character gets his own timing and clip speed so no two move in step.
// Two hands on a long gun: the rifle or shotgun is turned each frame so its barrel runs through his left hand. The
// mount is the same for every man, but the rigs' hand bones sit at different angles, so on the Pinkerton body the
// rifle hung straight down from one hand (Jacob: "posse is holding his rifle wrong")
const _gr1 = new THREE.Vector3(), _gr2 = new THREE.Vector3(), _gr3 = new THREE.Vector3(), _grq = new THREE.Quaternion(), _grq2 = new THREE.Quaternion(), _grq3 = new THREE.Quaternion();
// Revolver held in both hands (the overwatch kneel, Mixamo Pistol Kneeling Idle): the recorded support hand was made for a
// thicker hand and on these bodies hung open 12-17 cm off the gun hand (0.8.10). Bring the left wrist in beside the
// right one, a little under it, so the left hand wraps the gun hand and closes (handCurl closes it within 20 cm).
function gripTwoHand(u) {
  if (u.gun !== 'revolver' || !u.alive || u.rag || !u.cur || !TWOHAND_CLIPS.has(u.cur.getClip().name)) return;
  const B = u.bones, lh = B.LeftHand, rh = B.RightHand; if (!lh || !rh || !B.LeftArm) return;
  const w = clamp(u.cur.getEffectiveWeight(), 0, 1); if (w < 0.01) return;
  u.m.updateMatrixWorld(true);
  const r = rh.getWorldPosition(new THREE.Vector3()), side = lh.getWorldPosition(new THREE.Vector3()).sub(r), len = side.length(); if (len < 1e-4) return;
  const tgt = r.addScaledVector(side, Math.min(1, TWOHAND.gap / len)).addScaledVector(UP, TWOHAND.down);
  const pole = B.LeftArm.getWorldPosition(new THREE.Vector3()).addScaledVector(UP, -0.6);
  twoBoneIK(B.LeftArm, B.LeftForeArm, lh, tgt, pole, w);
}
// the drawn idle, walk and run hold it in both hands too (0.8.12): same open support hand, same fix
const TWOHAND_CLIPS = new Set(['P Pistol Kneel Aim', 'P Pistol Drawn Idle', 'P Pistol Drawn Walk', 'P Pistol Drawn Run']);
const TWOHAND = { gap: 0.07, down: -0.02, curl: 1.2, ax: 'z', zs: -1 };   // the left hand wraps the gun hand closing about its Z (checked on all four revolver men)
function gripLongGun(u) {
  if (u.gun === 'revolver' || !u.alive || u.rag || !u.muzzle) return;
  const h = u.muzzle.userData.holder, lh = u.bones.LeftHand, B = u.bones; if (!h || !h.visible || h.parent !== u.hand || !lh) return;
  const pv = h.children[0], aiming = (u.aimW || 0) > 0.5;
  const knuckles = () => u.knL ? lh.localToWorld(_gr2.set(1.5 / Math.max(1e-6, lh.getWorldScale(_gr3).x) * 0.01, 0.45 * u.knL.userData.L, 0)) : lh.getWorldPosition(_gr2);
  // 1) The gun is part of the right fist. The rigs' hand bones sit at different angles, so the mount is lined up once,
  // the first time his left hand is on the gun, and then kept: it never turns in his hand again (Jacob: "guns aren't
  // straight and are moving in hands" — it used to be re-aimed at the left hand every frame, 30-75 degrees a clip)
  if (u.pvFix) pv.quaternion.copy(u.pvFix);
  else {
    if (!u.pv0) u.pv0 = pv.quaternion.clone();
    pv.quaternion.copy(u.pv0); pv.updateWorldMatrix(true, false);
    const rp = pv.getWorldPosition(_gr1), lp = knuckles(), d = lp.distanceTo(rp);
    if (d < 0.12 || d > 0.8) { if (!aiming) return; }   // not lined up yet: keep the mount as it is, but still bring the hand
    else {
    const cur = _gr3.set(-1, 0, 0).transformDirection(pv.matrixWorld), want = lp.sub(rp).normalize();
    _grq.setFromUnitVectors(cur, want);
    pv.getWorldQuaternion(_grq2); pv.parent.getWorldQuaternion(_grq3).invert();
    pv.quaternion.copy(_grq3.multiply(_grq.multiply(_grq2)));
    u.pvFix = pv.quaternion.clone();
    }
  }
  pv.updateWorldMatrix(true, false);
  // 2) The left hand goes to the gun (as in Fallout 4: the rifle stays in the shooting hand, the support hand holds the
  // fore-end), only while the clip already has it near the gun
  if (!B.LeftArm || !B.LeftForeArm) return;
  const rp = pv.getWorldPosition(new THREE.Vector3()), mz = u.muzzle.getWorldPosition(new THREE.Vector3()), len = mz.distanceTo(rp);
  const bar = mz.sub(rp).normalize(), lp0 = knuckles().clone(), d = lp0.distanceTo(rp);
  if (!aiming && (d < 0.12 || d > 0.8)) return;   // aiming, the support hand is always on the fore-end
  const t = aiming ? len * 0.38 : clamp(lp0.clone().sub(rp).dot(bar), 0.22, len * 0.75);
  // the palm goes under the wood itself: the grip-to-muzzle line runs through the middle of the gun's box, 4-8 cm below
  // a rifle's barrel (the stock drops), so the hand used to hold thin air under the gun
  const fe = foreEnd(pv, t), upB = new THREE.Vector3(0, 1, 0).transformDirection(pv.matrixWorld);
  const palm = fe.clone().addScaledVector(upB, -0.004);
  const pole = B.LeftArm.getWorldPosition(new THREE.Vector3()).addScaledVector(UP, -0.7).addScaledVector(bar, 0.2);
  // A support grip (Fallout 4's rifle stance): palm up under the fore-end, fingers across it to the far side and a little
  // forward, thumb along the near side. Seen close up, the left hands have the fingers on +Y and the palm on +X (the
  // thumb on +Z), so build that frame, put the wrist where it lands the palm under the wood, and close the fingers
  // about Z, up the far side (handCurl). Laying the hand along the barrel left the fingers open, pointing at the muzzle.
  upB.addScaledVector(bar, -upB.dot(bar)).normalize();
  const right = new THREE.Vector3().crossVectors(bar, upB).normalize();
  const fy = right.clone().multiplyScalar(0.82).addScaledVector(bar, 0.5).addScaledVector(upB, -0.1).normalize();
  const fx = upB.clone().addScaledVector(fy, -upB.dot(fy)).normalize(), fz = new THREE.Vector3().crossVectors(fx, fy);
  const Qh = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fx, fy, fz));
  const sc = lh.getWorldScale(new THREE.Vector3()).x, Lk = u.knL ? u.knL.userData.L : 0.08 / sc;
  const off = new THREE.Vector3(0.015, 0.45 * Lk * sc, 0).applyQuaternion(Qh);   // the palm's face, short of the knuckles
  const wrist = palm.clone().sub(off);
  for (let k = 0; k < 2; k++) { twoBoneIK(B.LeftArm, B.LeftForeArm, lh, wrist, pole, 1); B.LeftArm.updateMatrixWorld(true); }
  lh.quaternion.copy(lh.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(Qh)); lh.updateMatrixWorld(true);
  if (u.knL) { u.knL.userData.ax = 'z'; u.knL.userData.s = -1; }   // close toward the palm (+X): up round the fore-end
}
// The underside of a long gun at a distance t (m) from the grip toward the muzzle, in world space. Measured once per gun
// by casting 32 rays up at it along the barrel (its long low-poly faces leave gaps a vertex scan misses)
const _feRay = new THREE.Raycaster();
function foreEnd(pv, t) {
  let P = pv.userData.fe;
  if (!P) {
    const gun = pv.children[0]; pv.updateWorldMatrix(true, true);   // (the gun model; the muzzle marker comes after it)
    const bb = new THREE.Box3(), inv = new THREE.Matrix4().copy(pv.matrixWorld).invert(), M = new THREE.Matrix4();
    gun.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld))); } });
    const N = 32, up = new THREE.Vector3(0, 1, 0).transformDirection(pv.matrixWorld), ys = [];
    for (let i = 0; i < N; i++) {
      const x = bb.min.x + (bb.max.x - bb.min.x) * (i + 0.5) / N;
      _feRay.set(pv.localToWorld(new THREE.Vector3(x, bb.min.y - 0.2, 0)), up); _feRay.far = bb.max.y - bb.min.y + 0.4;
      const h = _feRay.intersectObject(gun, true)[0]; ys.push(h ? pv.worldToLocal(h.point.clone()).y : null);
    }
    for (let i = 0; i < N; i++) if (ys[i] === null) {   // a miss (a gap between parts): the nearest hit either side
      let a = i - 1, b = i + 1; while (a >= 0 && ys[a] === null) a--; while (b < N && ys[b] === null) b++;
      ys[i] = a >= 0 && b < N ? (ys[a] + ys[b]) / 2 : a >= 0 ? ys[a] : b < N ? ys[b] : 0;
    }
    P = pv.userData.fe = { x0: bb.min.x, x1: bb.max.x, ys, sc: pv.getWorldScale(new THREE.Vector3()).x };
  }
  const N = P.ys.length, x = -t / P.sc, f = clamp((x - P.x0) / (P.x1 - P.x0) * N - 0.5, 0, N - 1), i = Math.floor(f), j = Math.min(N - 1, i + 1);
  return pv.localToWorld(new THREE.Vector3(x, P.ys[i] + (P.ys[j] - P.ys[i]) * (f - i), 0));
}
function idleLife(u, dt) {
  if (!u.alive) return;
  const n = u.cur && u.cur.getClip().name, idle = n === u.C.idle || n === u.C.alert || n === u.C.cover;
  if (!idle || u.aimGoal || game.busy && game.sel === u) { u.idleT = rnd(2.5, 6); return; }
  u.idleT = (u.idleT ?? rnd(1, 7)) - dt; if (u.idleT > 0) return;
  u.idleT = rnd(3.5, 8.5);
  const r = Math.random(), look = (s = 1) => jolt(u, UP, [['Head', 0.7], ['neck', 0.3], ['Spine02', 0.2]], rnd(1.6, 3) * s * (Math.random() < 0.5 ? -1 : 1), 10, 6.5);
  if (n === u.C.cover) {
    if (r < 0.55) look(); else { u.cur.timeScale = rnd(0.75, 1.2); jolt(u, new THREE.Vector3(Math.cos(u.g.rotation.y), 0, -Math.sin(u.g.rotation.y)), [['Spine01', 0.3], ['Spine02', 0.3]], rnd(-1.5, 1.5), 12, 7); }
    return;
  }
  if (r < 0.3 && !u.C.rifle && !u.C.isDrawn && u.acts['Gesture with Hand on Gun']) {   // hand on the holstered gun: not once it's out
    const a = play(u, 'Gesture with Hand on Gun', { loop: false, fade: 0.4, speed: rnd(0.85, 1.1) });
    if (a) wait((a.getClip().duration / a.timeScale - 0.45) * 1000).then(() => { if (u.cur === a && u.alive) setIdle(u); });
  } else if (r < 0.55) {
    play(u, n === u.C.idle && u.C.alert !== u.C.idle ? u.C.alert : u.C.idle, { fade: 0.7, speed: rnd(0.85, 1.12) });
  } else if (r < 0.8) look(1.3);
  else { u.cur.timeScale = rnd(0.8, 1.2); look(0.6); }
}
function faceFoe(u) {
  const foes = units.filter(o => o.alive && o.side !== u.side); if (!foes.length) return;
  let best = foes[0], bd = Infinity; for (const f of foes) { const d = Math.hypot(f.g.position.x - u.g.position.x, f.g.position.z - u.g.position.z); if (d < bd) { bd = d; best = f; } }
  u.faceTo = Math.atan2(best.g.position.x - u.g.position.x, best.g.position.z - u.g.position.z);
  return best;
}
let timers = [], tweens = [], clock = 0;

// ---------------------------------------------------------------------
// Aiming: the arms are posed toward the target after the animation runs.
// Revolver: one hand, arm out at eye line. Long guns: shouldered, left hand on the fore-end.
// ---------------------------------------------------------------------
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
function pointBone(bone, child, target, w) {
  const bp = bone.getWorldPosition(_a), cp = child.getWorldPosition(_b);
  const d0 = cp.sub(bp).normalize(), d1 = _c.copy(target).sub(bp).normalize();
  _q1.setFromUnitVectors(d0, d1);
  bone.getWorldQuaternion(_q2); _q1.multiply(_q2);
  bone.parent.getWorldQuaternion(_q3).invert(); _q3.multiply(_q1);
  bone.quaternion.slerp(_q3, w); bone.updateMatrixWorld(true);
}
function twoBoneIK(root, mid, end, target, pole, w) {
  const rp = root.getWorldPosition(new THREE.Vector3()), mp = mid.getWorldPosition(new THREE.Vector3()), ep = end.getWorldPosition(new THREE.Vector3());
  const la = rp.distanceTo(mp), lb = mp.distanceTo(ep);
  const toT = target.clone().sub(rp); const c = clamp(toT.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3); toT.normalize();
  const cosA = clamp((la * la + c * c - lb * lb) / (2 * la * c), -1, 1), A = Math.acos(cosA);
  const n = new THREE.Vector3().crossVectors(toT, pole.clone().sub(rp)).normalize();
  if (n.lengthSq() < 1e-6) n.set(0, 1, 0);
  const elbowDir = toT.clone().applyAxisAngle(n, -A);
  let elbow = rp.clone().addScaledVector(elbowDir, la);
  if (elbow.clone().sub(rp).dot(pole.clone().sub(rp)) < 0) elbow = rp.clone().addScaledVector(toT.clone().applyAxisAngle(n, A), la);
  pointBone(root, mid, elbow, w);
  pointBone(mid, end, rp.clone().addScaledVector(toT, c), w);
}
// Pick a clip by name from what this character actually has (names vary in case and spacing)
function clipLike(u, ...names) {
  const keys = Object.keys(u.acts), norm = x => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  const found = names.map(n => keys.find(k => norm(k) === norm(n))).filter(Boolean);
  return found.length ? found[(Math.random() * found.length) | 0] : null;
}
// Jolts: damped springs that rotate chosen bones about a world axis, layered on top of whatever clip is playing.
// This is the cheap stand-in for RDR2-style physical reactions: each hit zone and each gun kicks different bones.
const UP = new THREE.Vector3(0, 1, 0), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _va = new THREE.Vector3(), _vc = new THREE.Vector3();
const HUNCH = [['Spine01', 0.22], ['Spine02', 0.3], ['neck', 0.3], ['Head', 0.35]];
function jolt(u, axis, bones, imp, k = 160, c = 13) { u.springs.push({ axis: axis.clone().normalize(), bones, x: 0, v: imp, k, c, age: 0 }); }
function applyFlinch(u, dt) {
  // Undo last frame's offsets on bones the clip doesn't drive (the mixer would otherwise leave them to pile up)
  const J = u.jl; for (const [b, r] of J) if (b.quaternion.equals(r.after)) b.quaternion.copy(r.before); J.clear();
  // The watch is over (his side's turn came round): lower the gun and settle back into his idle
  if (u.owAim && !u.ow) { u.owAim = false; u.aimGoal = 0; if (u.alive && !u.rag) setIdle(u); }
  // Hunkered: he folds down over his knees behind cover, head tucked, hat low (eased in and out)
  // On watch over cover (revolver): the opposite, back straightened up so the gun arm reaches over the cover
  const owUp = u.owAim && u.cur && u.cur.getClip().name === 'P Crouch Aim';
  const cower = u.surrendered && !u.down && !u.rag;   // given up: folded right down, head in his hands' place, out of the fight
  u.hunchW = (u.hunchW || 0) + ((cower ? 1.9 : (u.hunker && u.alive && !u.rag) ? 1 : owUp ? -0.65 : 0) - (u.hunchW || 0)) * Math.min(1, dt * 5);
  if (Math.abs(u.hunchW) > 0.002) {
    const fold = _vc.set(Math.cos(u.g.rotation.y), 0, -Math.sin(u.g.rotation.y));   // his right: bending about it folds him forward
    for (const [name, a] of HUNCH) {
      const b = u.bones[name]; if (!b) continue;
      if (!J.has(b)) J.set(b, { before: b.quaternion.clone(), after: new THREE.Quaternion() });
      _va.copy(fold).applyQuaternion(b.parent.getWorldQuaternion(_qa).invert()).normalize();
      b.quaternion.premultiply(_qb.setFromAxisAngle(_va, a * u.hunchW));
    }
  }
  const s = u.springs; if (!s.length) { for (const [b, r] of J) r.after.copy(b.quaternion); return; }
  for (let n = s.length - 1; n >= 0; n--) {
    const p = s[n]; p.v += (-p.k * p.x - p.c * p.v) * dt; p.x += p.v * dt; p.age += dt;
    if (p.age > 0.2 && Math.abs(p.x) < 0.002 && Math.abs(p.v) < 0.02) { s.splice(n, 1); continue; }
    for (const [name, share] of p.bones) {
      const b = u.bones[name]; if (!b) continue;
      if (!J.has(b)) J.set(b, { before: b.quaternion.clone(), after: new THREE.Quaternion() });
      _va.copy(p.axis).applyQuaternion(b.parent.getWorldQuaternion(_qa).invert()).normalize();
      b.quaternion.premultiply(_qb.setFromAxisAngle(_va, p.x * share));
    }
  }
  for (const [b, r] of J) r.after.copy(b.quaternion);
}
function axesFor(u, from) {
  const away = new THREE.Vector3(u.g.position.x - from.x, 0, u.g.position.z - from.z).normalize();
  const face = new THREE.Vector3(Math.sin(u.g.rotation.y), 0, Math.cos(u.g.rotation.y));
  return { away, lean: new THREE.Vector3().crossVectors(UP, away), fold: new THREE.Vector3().crossVectors(UP, face) };
}
// Where the bullet lands (head shots are likelier on criticals)
function hitZone(crit) {
  const r = Math.random(), head = crit ? 0.35 : 0.1;
  return r < head ? 'head' : r < head + 0.42 ? 'chest' : r < head + 0.67 ? 'gut' : 'leg';
}
const ZONE_Y = { head: 0.93, chest: 0.72, gut: 0.58, leg: 0.3 };
// Revolver: a sharp twitch. Rifle: spun off line. Shotgun: thrown back. Explosion: everything at once.
function hitReact(u, from, zone, gun) {
  const { lean, fold } = axesFor(u, from);
  const P = gun === 'shotgun' ? 1.6 : gun === 'lever_rifle' ? 1.25 : gun === 'blast' ? 1.8 : 1;
  const k = gun === 'revolver' ? 220 : 150, c = gun === 'revolver' ? 15 : 12, tw = Math.random() < 0.5 ? -1 : 1;
  if (zone === 'head') {
    jolt(u, lean, [['Head', 0.9], ['neck', 0.5], ['Spine02', 0.2]], 18 * P, 230, 12);
  } else if (zone === 'chest') {
    jolt(u, lean, [['Spine01', 0.35], ['Spine02', 0.45], ['Head', 0.25]], 13 * P, k, c);
    jolt(u, UP, [['Spine01', 0.3], ['Spine02', 0.4]], tw * (gun === 'lever_rifle' ? 15 : 8) * P, k, c);
  } else if (zone === 'gut') {
    jolt(u, fold, [['Spine', 0.35], ['Spine01', 0.45], ['Spine02', 0.3], ['Head', 0.2]], 14 * P, 100, 8);
    jolt(u, lean, [['Spine', 0.15]], 4 * P, k, c);
  } else {
    const L = Math.random() < 0.5 ? 'Left' : 'Right';
    jolt(u, fold, [[L + 'UpLeg', -0.6], [L + 'Leg', 1.1]], 14 * P, 100, 8);
    jolt(u, fold, [['Spine01', 0.25], ['Spine02', 0.25]], 5 * P, 140, 11);
    const y0 = u.g.position.y;
    tweens.push({ t0: clock, dur: 0.55, f: q => { u.g.position.y = y0 - 0.18 * Math.sin(Math.PI * Math.min(1, q * 1.6)) * (1 - q * 0.4); }, r: () => { u.g.position.y = y0; } });
  }
  if (gun === 'shotgun' || gun === 'blast') jolt(u, lean, [['Spine', 0.3], ['Spine01', 0.3]], 6 * P, 120, 10);
}
// The recorded hit reaction for where the shot came from (Mixamo Pro Magic Pack, retargeted: Standing React Large/Small
// From Front/Back/Left/Right). He reels away from the side he was hit on. The large ones from behind and from his right
// stagger 1-1.5 m off his tile, so those directions always take the small reaction (the procedural jolt adds the weight).
function reactClip(t, from, big) {
  const toS = new THREE.Vector3(from.x - t.g.position.x, 0, from.z - t.g.position.z).normalize(), f = new THREE.Vector3(Math.sin(t.g.rotation.y), 0, Math.cos(t.g.rotation.y));
  const fwd = toS.dot(f), side = new THREE.Vector3().crossVectors(UP, f).dot(toS);   // side > 0: the shooter is on his left
  const dir = fwd > 0.5 ? 'Front' : fwd < -0.5 ? 'Back' : side > 0 ? 'Left' : 'Right';
  // Riflemen: Mixamo's rifle hit reactions (mixamo.com, 0.8.8), the rifle kept in both hands. Measured head throw:
  // Front back and to his right, Dir100 straight back, Dir0 to his right (hit from his left), Left to his left and forward
  // (hit from his right or from behind)
  // Big frontal hits used Dir100, but it ducks the head into the raised arms: on our men (hats, bigger heads) the arm went
  // over the hat and the gun swung down (Jacob: "arm broken", 0.8.12). Front doubles him over with the gun across instead.
  if (t.C.rifle && t.acts['R Rifle Hit Front']) return { name: dir === 'Front' ? 'R Rifle Hit Front' : dir === 'Left' ? 'R Rifle Hit Dir0' : 'R Rifle Hit Left', dir, front: dir === 'Front', rifle: true };
  const name = clipLike(t, `R Standing React ${big && (dir === 'Front' || dir === 'Left') ? 'Large' : 'Small'} From ${dir}`);
  return name ? { name, dir, front: dir === 'Front' } : null;
}
// Kept for callers that only know where the shot came from
function flinch(u, from, power = 1) { hitReact(u, from, 'chest', power > 1.5 ? 'blast' : power > 1.2 ? 'shotgun' : 'revolver'); }
// Slide away from the shot, stopping short of anything solid
function knockback(u, from, dist, dur) {
  const d = new THREE.Vector3(u.g.position.x - from.x, 0, u.g.position.z - from.z).normalize();
  const sx = u.g.position.x, sz = u.g.position.z;
  let ok = 0;
  for (let s = 0.1; s <= dist + 1e-6; s += 0.1) {
    const i = ti(sx + d.x * (s + 0.25)), j = tj(sz + d.z * (s + 0.25));
    if (!inGrid(i, j) || (blocked[K(i, j)] && !(i === u.i && j === u.j))) break; ok = s;
  }
  dist = ok;
  tweens.push({ t0: clock, dur, f: k => { const e = 1 - (1 - k) * (1 - k); u.g.position.x = sx + d.x * dist * e; u.g.position.z = sz + d.z * dist * e; } });
}
function dropGun(u) {
  const h = u.muzzle && u.muzzle.userData.holder; if (!h || !h.visible && u.gun === 'revolver') return;
  h.updateWorldMatrix(true, true);
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
  h.matrixWorld.decompose(wp, wq, ws);
  scene.attach(h); h.visible = true;
  chunks.push({ m: h, v: new THREE.Vector3(rnd(-1, 1), rnd(1.5, 2.5), rnd(-1, 1)), w: new THREE.Vector3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), t: 0, keep: true });
}
function bloodPool(u, at) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ map: TX.smoke, color: 0x3a0806, transparent: true, opacity: 0.85, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(at ? at.x : u.g.position.x, 0.03, at ? at.z : u.g.position.z); m.scale.setScalar(0.05); scene.add(m);
  tweens.push({ t0: clock + 0.8, dur: 4, f: k => m.scale.setScalar(0.05 + 0.75 * Math.sqrt(Math.max(0, k))) });
}
function applyAim(u, dt) {
  if (u.aimGoal) u.aimDrop = false;
  u.aimW += (u.aimGoal - u.aimW) * Math.min(1, dt * (u.aimGoal ? 7 : u.aimDrop ? 16 : 5));   // shot: the gun comes down with the hit (0.14 s fade)
  u.kick *= Math.pow(0.0004, dt);
  const long = u.gun !== 'revolver';
  // Revolvers: drawn from the holster for the shot, holstered again after
  // ... and in his hand for every recorded pistol pose (cover crouch, crouch walk, reload): those hold a gun, and with it
  // holstered they showed an empty fist (the gun-handling audit, tools/qa/grip.js)
  if (!long && u.muzzle && u.muzzle.userData.holder.parent !== scene) {
    const n = u.cur && u.cur.getClip().name;
    u.muzzle.userData.holder.visible = u.alive && (u.aimW > 0.2 || (!!n && /^P .*(Pistol|Aim)/.test(n)));
  }
  if (!u.alive || !u.bones.RightArm) return;
  // Riflemen with the Mixamo rifle clips (Pro Rifle Pack) hold the gun as recorded: idle, crouch, walk. This used to pull
  // every long-gun arm to a scripted low-ready at full weight, every frame, over the recorded pose, so idle and aiming
  // looked the same and the elbows bent wrong (Jacob: "elbows", "broken", 0.8.6). Now it only comes in as he aims.
  const rec = long && u.C.rifle;
  if ((!long || rec) && u.aimW < 0.01) return;
  const B = u.bones, w = long && !rec ? 1 : u.aimW;
  u.m.updateMatrixWorld(true);
  const sh = B.RightArm.getWorldPosition(new THREE.Vector3());
  const ry = u.g.rotation.y, fwd = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
  const rightW = new THREE.Vector3().crossVectors(fwd, UP).normalize();
  // Low ready: muzzle forward, about 30 degrees down and angled across the body, so it clears the knees in a crouch
  const carry = sh.clone().addScaledVector(fwd, 1.5).addScaledVector(rightW, -0.75); carry.y = sh.y - 0.8;
  const aimPt = carry.lerp(u.aimAt, u.aimW);
  const aim = aimPt.clone().sub(sh).normalize();
  const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(aim, up).normalize();
  let handT;
  // Each character's own arm length, so the revolver arm is straight (not bent back toward the chest)
  if (!u.armLen) u.armLen = B.RightArm.getWorldPosition(_d).distanceTo(B.RightForeArm.getWorldPosition(_e)) + B.RightForeArm.getWorldPosition(_d).distanceTo(B.RightHand.getWorldPosition(_e));
  if (!long) handT = sh.clone().addScaledVector(aim, u.armLen * 0.9).addScaledVector(up, 0.08);   // arm out, gun at eye line
  else {
    const ready = sh.clone().addScaledVector(fwd, 0.24).addScaledVector(rightW, -0.02).addScaledVector(up, -0.36);   // low ready, by the hip
    // shouldered: trigger hand in front of and below the shoulder joint, so the stock sits in the shoulder pocket and
    // the cheek is on the comb (0.5.x had it at ear height)
    const shoulder = sh.clone().addScaledVector(aim, 0.25).addScaledVector(right, -0.07).addScaledVector(up, -0.1);
    handT = ready.lerp(shoulder, u.aimW);
  }
  // Recoil: revolvers kick back and the muzzle rises; long guns push back into the shoulder
  handT.addScaledVector(aim, (long ? -0.09 : -0.05) * u.kick).addScaledVector(up, (long ? 0.02 : 0.05) * u.kick);
  const poleR = sh.clone().addScaledVector(up, long ? -0.6 : -1.2).addScaledVector(right, long ? 0.45 : 0.15).addScaledVector(aim, -0.3);   // elbow hangs down, never up
  // long guns are always shouldered to fire (Fallout 4 stance): the recorded rifle clips held them at the chest
  if (long || (!u.C.rifle && !u.C.pistol)) twoBoneIK(B.RightArm, B.RightForeArm, B.RightHand, handT, poleR, w);
  // Turn the hand so the barrel lines up with the target
  const hp = B.RightHand.getWorldPosition(new THREE.Vector3()), mz = u.muzzle.getWorldPosition(new THREE.Vector3());
  const tgt = aimPt.clone().addScaledVector(up, 0.35 * u.kick);
  const d0 = mz.sub(hp).normalize(), d1 = tgt.sub(hp).normalize();
  if (u.C.pistol) {
    // Recorded pistol clips already hold the grip right: keep the wrist as recorded and turn the gun in the hand
    // instead (twisting the wrist bent it back, fingers pointing up)
    const piv = u.muzzle.parent; if (!piv.userData.q0) piv.userData.q0 = piv.quaternion.clone();
    piv.quaternion.copy(piv.userData.q0); piv.updateMatrixWorld(true);
    const p0 = piv.getWorldPosition(new THREE.Vector3()), m0 = u.muzzle.getWorldPosition(new THREE.Vector3()).sub(p0).normalize();
    const m1 = aimPt.clone().addScaledVector(up, 0.35 * u.kick).sub(p0).normalize();
    const pw = piv.getWorldQuaternion(new THREE.Quaternion());
    let nw = new THREE.Quaternion().setFromUnitVectors(m0, m1).multiply(pw);
    // and upright: roll about the barrel so the top of the gun faces up
    const gUp = new THREE.Vector3(0, 1, 0).applyQuaternion(nw), want = UP.clone().addScaledVector(m1, -UP.dot(m1)).normalize();
    gUp.addScaledVector(m1, -gUp.dot(m1)).normalize();
    let ang = Math.acos(clamp(gUp.dot(want), -1, 1)); if (new THREE.Vector3().crossVectors(gUp, want).dot(m1) < 0) ang = -ang;
    if (Number.isFinite(ang)) nw = new THREE.Quaternion().setFromAxisAngle(m1, ang).multiply(nw);
    const lq = piv.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(nw);
    piv.quaternion.slerp(lq, w); piv.updateMatrixWorld(true);
    return;
  }
  const q = new THREE.Quaternion().setFromUnitVectors(d0, d1).multiply(B.RightHand.getWorldQuaternion(new THREE.Quaternion()));
  const lq = B.RightHand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q);
  B.RightHand.quaternion.slerp(lq, w); B.RightHand.updateMatrixWorld(true);
  // Keep the gun upright: roll it about the barrel so its top faces up (stops the wrist twisting)
  {
    const piv = u.muzzle.parent, hp3 = B.RightHand.getWorldPosition(new THREE.Vector3());
    const bar = u.muzzle.getWorldPosition(new THREE.Vector3()).sub(hp3).normalize();
    const gUp = new THREE.Vector3(0, 1, 0).applyQuaternion(piv.getWorldQuaternion(new THREE.Quaternion()));
    const want = UP.clone().addScaledVector(bar, -UP.dot(bar)).normalize();
    gUp.addScaledVector(bar, -gUp.dot(bar)).normalize();
    let ang = Math.acos(clamp(gUp.dot(want), -1, 1)); if (new THREE.Vector3().crossVectors(gUp, want).dot(bar) < 0) ang = -ang;
    if (Number.isFinite(ang)) {
      const rq = new THREE.Quaternion().setFromAxisAngle(bar, ang * w).multiply(B.RightHand.getWorldQuaternion(new THREE.Quaternion()));
      B.RightHand.quaternion.copy(B.RightHand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rq)); B.RightHand.updateMatrixWorld(true);
    }
  }
  // Left hand on the fore-end of a long gun
  if (long && B.LeftArm) {
    const hp2 = B.RightHand.getWorldPosition(new THREE.Vector3()), mz2 = u.muzzle.getWorldPosition(new THREE.Vector3());
    const fore = hp2.clone().lerp(mz2, 0.3).addScaledVector(up, 0.035);   // support hand under the fore-end
    const poleL = B.LeftArm.getWorldPosition(new THREE.Vector3()).addScaledVector(up, -0.6).addScaledVector(right, -0.4);
    twoBoneIK(B.LeftArm, B.LeftForeArm, B.LeftHand, fore, poleL, w);
  }
}
const wait = ms => new Promise(r => timers.push({ t: clock + ms / 1000, r }));

// =====================================================================
// Combat rules
// =====================================================================
// Hit chance and what goes into it (shown to the player: XCOM-style itemised odds)
function hitParts(a, t) {
  if (!t || !a || !shootable(t) || !a.alive) return { p: 0, parts: [] };
  const ax = a.g.position.x, az = a.g.position.z, bx = t.g.position.x, bz = t.g.position.z;
  const d = Math.hypot(bx - ax, bz - az) / TS;
  const c = coverAt(t.i, t.j, ax, az);
  if (!los(ax, az, bx, bz)) return { p: 0, parts: [['No Line Of Sight', 0]] };
  const g = GUN[a.gun], parts = [['Aim', a.aim]];
  if (c) parts.push([c === 2 ? 'Full Cover' : 'Half Cover', c === 2 ? -40 : -20]); else parts.push(['Flanked', 0]);
  if (t.hunker && c) parts.push(['Hunkered', c === 2 ? -20 : -15]);
  if (d < 4) parts.push(['Close', 15]); else if (d > g.range) parts.push(['Long Range', -Math.round((d - g.range) * 6)]);
  if (a.gun === 'shotgun' && d > 5) parts.push(['Shotgun Spread', -Math.round((d - 5) * 4)]);
  if (a.rattled) parts.push(['Rattled', -10]);
  if (a.wound === 'arm') parts.push(['Wounded Arm', -15]);
  if (deadEye.firing && a.side === 'o') parts.push(['Dead Eye', 35]);
  if (!game.alarm && a.side === 'o' && t.side === 'l') parts.push(['Ambush', 15]);
  const p = Math.round(clamp(parts.reduce((s, x) => s + x[1], 0), 0, 95));
  return { p, parts };   // always the straight shot; a ricochet is only ever an explicit choice (see shotParts)
}
function hitChance(a, t) { return hitParts(a, t).p; }
// What the selected outlaw will actually fire: the straight shot, unless the player has switched Ricochet on
const ricoOn = (a, t) => { if (!(game.useRico && a === game.sel && t === game.tgt)) return false; const r = ricochet(a, t); return !!(r && r.p > hitParts(a, t).p); };
function shotParts(a, t) { return ricoOn(a, t) ? ricochet(a, t) : hitParts(a, t); }
// 6: Ricochet shots (after Hard West 2). Revolvers and rifles can bank a shot off iron (lantern brackets, hitching
// rails, trough bands, the telegraph poles' fittings) onto a man the cover hides from the shooter.
const RICO = [];
function ricochet(a, t) {
  if (a.side !== 'o' || a.gun === 'shotgun' || !RICO.length) return null;
  const ax = a.g.position.x, az = a.g.position.z, tp = t.g.position;
  let best = null;
  for (const m of RICO) {
    const d1 = Math.hypot(m.x - ax, m.z - az) / TS, d2 = Math.hypot(tp.x - m.x, tp.z - m.z) / TS;
    if (d1 > 14 || d2 > 7 || d2 < 1) continue;
    if (!los(ax, az, m.x, m.z) || !los(m.x, m.z, tp.x, tp.z)) continue;
    const c2 = coverAt(t.i, t.j, m.x, m.z); if (c2 === 2) continue;
    const parts = [['Aim', a.aim], ['Ricochet Off ' + m.name, -40]];
    if (c2 === 1) parts.push(['Half Cover', -20]);
    if (a.rattled) parts.push(['Rattled', -10]); if (a.wound === 'arm') parts.push(['Wounded Arm', -15]);
    if (deadEye.firing) parts.push(['Dead Eye', 35]);
    const p = Math.round(clamp(parts.reduce((s, x) => s + x[1], 0), 0, 60));
    if (p >= 10 && (!best || p > best.p)) best = { p, parts, via: new THREE.Vector3(m.x, m.y, m.z), viaName: m.name };
  }
  return best;
}
const oddsText = (a, t) => shotParts(a, t).parts.filter(x => x[1] || x[0] === 'Flanked').map(([k, v]) => k === 'Flanked' ? 'Flanked (Crit 50%)' : k === 'Half Cover' && (coverProp(t, a.g.position) || {}).hits ? `Half Cover −20 (Breaks In ${3 - coverProp(t, a.g.position).hits})` : k + (k === 'Aim' ? ' ' + v : v ? ` ${v > 0 ? '+' : '−'}${Math.abs(v)}` : '')).join(' · ');
// What a hit will do: damage range (shotgun falls off past 4 tiles; a flanking crit adds 2), and whether it can kill
function dmgRange(a, t, both) {
  let [lo, hi] = GUN[a.gun].dmg;
  if (a.gun === 'shotgun') { const r = Math.hypot(t.g.position.x - a.g.position.x, t.g.position.z - a.g.position.z) / TS; if (r > 4) { const f = Math.floor((r - 4) / 2); lo = Math.max(1, lo - f); hi = Math.max(1, hi - f); } }
  if (both) { lo += 3; hi += 3; }
  const top = hi + (flanked(a, t) ? 2 : 0);
  return { lo, hi, top, kill: t.hp <= top };
}
const dmgText = (a, t) => { const r = dmgRange(a, t); return `${r.lo}–${r.hi} Damage${r.kill ? ' · Can Kill' : ''}`; };
// First-time tips: a short plate the first time a new rule shows up
function tip(key, text) {
  try { if (localStorage.getItem('dmh_tip_' + key)) return; localStorage.setItem('dmh_tip_' + key, '1'); } catch (e) {}
  const el = $('#tip'); el.textContent = text; el.classList.add('on'); clearTimeout(tip.t); tip.t = setTimeout(() => el.classList.remove('on'), 4500);
}
const flanked = (a, t) => coverAt(t.i, t.j, a.g.position.x, a.g.position.z) === 0;
function damageRoll(a, t, crit = flanked(a, t) && Math.random() < 0.5) {
  const [lo, hi] = GUN[a.gun].dmg; let d = lo + Math.floor(Math.random() * (hi - lo + 1));
  if (crit) d += 2;
  if (a.gun === 'shotgun') { const r = Math.hypot(t.g.position.x - a.g.position.x, t.g.position.z - a.g.position.z) / TS; if (r > 4) d = Math.max(1, d - Math.floor((r - 4) / 2)); }
  return { d, crit };
}

const game = {
  state: 'title', round: 1, side: 'o', sel: null, tgt: null, mode: 'move', busy: false,
  vault: 0,     // 0 untouched, 1 charge planted, 2 blown, 3 looted
  dyn: 2, loot: 0, reinf: false, over: false, alarm: NOAMBUSH || SAL, log: [], posseAt: SAL ? 3 : 4, posseWave: 0, posseN: 0, auto: SHOWCASE,   // posseAt: the round the next riders come in; auto: the bot plays the outlaws (the #showcase demo)
};
const deadEye = { meter: 40, on: false, marks: [], by: new Map(), firing: false };
const enemiesOf = u => units.filter(o => o.alive && o.side !== u.side);
const alive = side => units.filter(o => o.alive && o.side === side);
// a man who has given up is out of the fight but still standing there: he keeps his tile and can still be shot (Jacob)
const shootable = u => !!u && (u.alive || (u.surrendered && !u.down));
const standing = u => u.alive || (u.surrendered && !u.down);

// Movement: one smooth curve through the tiles (no stop-start at each tile), quicker than before, the camera rides along.
// Short hops into cover use the cautious crouch-walk; runs ease into the cover crouch at the end.
// Concealment: one lawman sees a gang member who ends his move within 6 tiles, in his line of sight, with no cover from him
function spotCheck(u) {
  if (game.alarm) return;
  for (const l of alive('l')) {
    const d = Math.hypot(l.g.position.x - u.g.position.x, l.g.position.z - u.g.position.z) / TS;
    if (d <= 6 && los(l.g.position.x, l.g.position.z, u.g.position.x, u.g.position.z) && coverAt(u.i, u.j, l.g.position.x, l.g.position.z) === 0) {
      floatText(u, 'Spotted', '#ff9c7a'); raiseAlarm(`${nm(l)} Spots ${nm(u)}`); return;
    }
  }
}
function raiseAlarm(why) {
  if (game.alarm) return; game.alarm = true;
  logLine(`${why} · The Law Is Onto You`, 'l');
  for (const l of alive('l')) floatText(l, 'Alerted', '#ff9c7a');
  sfx('wood', 0.2, 0.9); hud.refresh();
}
async function moveUnit(u, path) {
  if (path.length < 2) return;
  applyDrawn(u);
  const run = path.length > 3, dest = path[path.length - 1], intoCover = hasCover(dest[0], dest[1]);
  const sneak = !run && intoCover && u.acts[u.C.sneak];
  let speed = run ? 4.2 : sneak ? 1.6 : 1.8;   // 0.1.7 run pace (0.2.0 was too quick); walk paced to its legs
  if (u.side === 'l') { const v = new THREE.Vector3(u.g.position.x, 1, u.g.position.z).project(camera); if (Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) speed *= 2; }   // off screen: don't make the player wait
  const clip = run ? u.C.run : sneak ? u.C.sneak : u.C.walk, nat = natSpeed(u, clip) || speed;
  const act = play(u, clip, { fade: 0.25, speed: 0.6 });
  const pts = path.map(([i, j], n) => n ? new THREE.Vector3(tx(i), 0, tz(j)) : new THREE.Vector3(u.g.position.x, 0, u.g.position.z));
  // a man standing exactly on the next tile centre makes a zero-length segment (NaN curve): nudge his start point back
  if (pts[0].distanceTo(pts[1]) < 0.05) { const dir = pts[2] ? pts[2].clone().sub(pts[1]).normalize() : new THREE.Vector3(1, 0, 0); pts[0] = pts[1].clone().addScaledVector(dir, -0.12); }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  const L = curve.getLength(), lens = curve.getLengths(path.length * 12), segs = path.length - 1;
  // One speed curve for the whole move: ease up to pace, hold it, ease down onto the last tile. Tiles are only
  // checkpoints (overwatch, dust), so there is no stop-start at each one. Legs are paced to the ground every frame.
  let ta = run ? 0.35 : 0.25, td = run ? 0.5 : 0.3, V = speed;
  if (L < V * (ta + td) / 2) { const f = L / (V * (ta + td) / 2); ta *= Math.sqrt(f); td *= Math.sqrt(f); V = L / ((ta + td) / 2); }
  const T = L / V + (ta + td) / 2, ramp = x => x * x * x - x * x * x * x / 2;     // distance under a smoothstep speed ramp
  const sAt = t => t <= 0 ? 0 : t >= T ? L : t < ta ? V * ta * ramp(t / ta) : t > T - td ? L - V * td * ramp((T - t) / td) : V * ta / 2 + V * (t - ta);
  const vAt = t => { const sm = x => x * x * (3 - 2 * x); return t < ta ? V * sm(clamp(t / ta, 0, 1)) : t > T - td ? V * sm(clamp((T - t) / td, 0, 1)) : V; };
  const tAt = s => { let lo = 0, hi = T; for (let n = 0; n < 30; n++) { const m = (lo + hi) / 2; if (sAt(m) < s) lo = m; else hi = m; } return (lo + hi) / 2; };
  const apply = t => {
    let tt = curve.getUtoTmapping(0, sAt(t)); if (!Number.isFinite(tt)) tt = clamp(t / T, 0, 1);
    const p = curve.getPoint(tt); u.g.position.x = p.x; u.g.position.z = p.z;
    const d = curve.getTangent(tt); if (d.lengthSq() > 1e-6) u.faceTo = Math.atan2(d.x, d.z);
    if (u.cur === act) act.timeScale = clamp(vAt(t) / nat, 0.45, 2.2);
    if (run && intoCover && !coverOn && t > T - 0.42) { coverOn = true; if (u.alive) { const dn = dropClip(u); play(u, dn || u.C.cover, dn ? { loop: false, fade: 0.15, from: 0.25, speed: 1.6 } : { fade: 0.35 }); skidFx(u); } }
  };
  let coverOn = false;
  camFollow = u; camChase = run && (u.side === 'o' || Math.random() < 0.5) ? 1 : 0.4;
  if (run) sfx('click2', 0.12, 0.6, u.g.position);
  // Tile checkpoints on the speed curve. The move is one tween; it only stops at a tile if someone there will
  // actually fire (overwatch), then carries on from that spot.
  const tk = [0]; for (let s = 1; s <= segs; s++) tk.push(s === segs ? T : tAt(lens[Math.min(lens.length - 1, Math.round(s / segs * (lens.length - 1)))]));
  const threat = () => enemiesOf(u).some(w => w.ow && w.ammo > 0 && hitChance(w, u) > 0);
  const pass = s => {
    u.i = path[s][0]; u.j = path[s][1];
    if (run && sprites.length < 160) for (let k = 0; k < 2; k++) sprite(TX.smoke, new THREE.Vector3(u.g.position.x + rnd(-.25, .25), 0.12, u.g.position.z + rnd(-.25, .25)), { size: 0.35, grow: 2.6, life: 1.1, rise: 0.25, color: 0xc49a6c, opacity: 0.5 });
  };
  let tNow = 0, next = 1;
  while (next <= segs && u.alive) {
    const from = tNow;
    tNow = await new Promise(r => { let halt = -1; const w = { t0: clock - from, dur: T, f: k => {
      if (halt >= 0) return;
      const t = Math.min(T, clock - w.t0);
      while (next <= segs && t >= tk[next] - 1e-6) {
        apply(tk[next]); pass(next++);
        if (next <= segs && threat()) { halt = tk[next - 1]; w.t0 = -1e9; return; }
      }
      apply(t);
    }, r: () => r(halt >= 0 ? halt : T) }; w.t0 = clock - from; tweens.push(w); });
    if (next <= segs) { await reactionFire(u); }
  }
  if (u.alive && u.side === 'o') spotCheck(u);
  if (u.alive && next > segs) await reactionFire(u);
  if (camFollow === u) { camFollow = null; camChase = 0; }
  if (u.alive) setIdle(u);
}
// Running into cover: he drops into the crouch (recorded Standing Idle To Crouch, played quick from where the knees
// start to bend) with the arms held as in his own cover pose so the gun stays in his hands, and his boots kick up dirt
function dropClip(u) {
  const src = u.acts['Drop To Crouch'], cv = u.acts[u.C.cover]; if (!src || !cv) return null;
  const nm = 'Drop ' + u.C.cover; if (!u.acts[nm]) u.acts[nm] = u.mixer.clipAction(withArms(src.getClip(), cv.getClip(), nm));
  return nm;
}
function skidFx(u) {
  if (sprites.length > 150) return;
  const f = new THREE.Vector3(Math.sin(u.faceTo), 0, Math.cos(u.faceTo));
  for (let k = 0; k < 7; k++) sprite(TX.smoke, new THREE.Vector3(u.g.position.x + rnd(-.2, .2), 0.1, u.g.position.z + rnd(-.2, .2)),
    { size: rnd(0.3, 0.5), grow: 3, life: rnd(0.9, 1.4), rise: 0.2, color: 0xc49a6c, opacity: 0.55, drift: f.clone().multiplyScalar(rnd(1.2, 2.4)).add(new THREE.Vector3(rnd(-.4, .4), 0, rnd(-.4, .4))) });
}
// Combat log (Jacob: "a combat log would be helpful to know who is doing what"): one plain line per action, newest
// last. The last few show under the job card; tap it (or press L) for the whole job.
const nm = u => u.side === 'o' ? u.name.split(' ')[0] : u.name;
const cvTxt = (i, j) => { const c = hasCover(i, j); return c === 2 ? ' To Full Cover' : c ? ' To Half Cover' : ''; };
function logLine(text, side = '') {
  game.log.push({ text, side, round: game.round });
  if (game.log.length > 80) game.log.shift();
  drawLog();
}
function drawLog() {
  const el = document.getElementById('log'); if (!el) return;
  const open = el.classList.contains('open'), n = open ? 40 : innerHeight <= 430 ? 3 : 4;
  el.replaceChildren(...game.log.slice(-n).map((l, k, a) => { const p = document.createElement('p'); p.className = l.side + (k === a.length - 1 ? ' new' : ''); p.textContent = l.text; return p; }));
  el.style.display = game.log.length ? '' : 'none';
  const job = document.getElementById('job'); if (job) el.style.top = Math.round(job.getBoundingClientRect().bottom + 8) + 'px';
  if (open) el.scrollTop = el.scrollHeight;
}
async function reactionFire(mover) {
  for (const w of enemiesOf(mover)) {
    if (!w.ow || !mover.alive || w.ammo <= 0) continue;
    if (hitChance(w, mover) <= 0) continue;
    w.ow = false; w.owAim = false;   // the shot takes the gun over from the watch pose
    if (w.side === 'o') { floatText(w, 'Quickdraw', '#f2c66d'); await shoot(w, mover, 0, { quick: true }); }   // outlaw overwatch: draws first, no penalty
    else { floatText(w, 'Quick Draw', '#ff9c7a'); await shoot(w, mover, -15); }
  }
}
async function shoot(a, t, mod = 0, opt = {}) {
  if (!a.alive || !shootable(t)) return false;
  const sp = opt.rico ? (ricochet(a, t) || hitParts(a, t)) : hitParts(a, t);
  const p = clamp(sp.p + mod, 0, 95);
  if (a.side === 'o') raiseAlarm(`${nm(a)} Opens Fire`);
  // 1) Show the target and its status before anything happens
  focusOn(t); focusSpeed = 3.5;
  const FAN_PEN = 15; callout(t, a, opt.fan ? clamp(p - FAN_PEN, 0, 95) : p);
  // pacing pass (0.8.13): the outlaw player picked this target and saw the odds already, so his callout is a short beat;
  // a lawman's shot needs a moment longer to read who is shooting whom
  await wait(opt.quick ? 250 : deadEye.firing ? 400 : a.side === 'o' ? 420 : 560);
  // 2) The shooter rises, turns and brings the gun up on the target
  focusOn(a, t);
  a.faceTo = Math.atan2(t.g.position.x - a.g.position.x, t.g.position.z - a.g.position.z);
  const lethal = t.hp <= GUN[a.gun].dmg[1] + (flanked(a, t) ? 2 : 0);
  const key = opt.quick || opt.fan || opt.both || opt.rico || deadEye.firing || (lethal && p >= 35);
  // XCOM-style: the action camera is for moments that matter (a likely kill, Dead Eye, a quickdraw, a lawman with a real
  // chance on one of yours); everyday shots stay on the overhead view so turns keep moving
  if (key && (a.side === 'o' || p >= 40)) shotCam(a, t, true); else if (a.side === 'o' && Math.random() < 0.3) shotCam(a, t, false);
  play(a, a.C.aim, { fade: 0.3 });   // rise out of cover into a steady stance (long guns: a recorded rifle aim)
  a.aimAt.set(t.g.position.x, t.h * 0.68, t.g.position.z); a.aimGoal = 1;
  wait(260).then(() => COCKSFX[a.gun](a.g.position));   // hammer back / lever / pump as the gun comes up
  await wait(opt.quick ? 380 : 520);
  // the action camera has to land before the trigger is pulled: a short beat after it settles
  for (let n = 0; n < 30 && camOverride && cam.bk < 1; n++) await wait(30);
  if (camOverride && !opt.quick) await wait(120);
  if (!a.alive) { a.aimGoal = 0; return false; }
  // special attacks: cut to the target and slow time for the whole volley, so every shot reads
  const special = a.side === 'o' && (opt.fan || opt.both || opt.quick || deadEye.firing);
  if (special) { if (targetCam(a, t)) await wait(opt.quick ? 90 : 200); slowmo(opt.fan ? 0.7 : 0.65, opt.fan ? Math.max(1, a.ammo) * 0.4 + 0.3 : 0.6); }   // a light ease only: the real slow motion is saved for the kill (Fallout 4 VATS)
  // 3) Fire. Fanning the hammer fires every round left, fast, each one wilder; both barrels is one big blast.
  const shots = opt.fan ? Math.max(1, a.ammo) : 1;
  let killed = false, result; const tally = { n: 0, hits: 0, dmg: 0, crit: false, head: false };
  for (let n = 0; n < shots && shootable(t) && a.alive; n++) {
    tally.n++;
    // fanning: −15 a shot (was −20), and in a volley two misses running lean the next shot +20 (Jacob: "How do you miss all 5 shots at 70%")
    const pN = clamp(p - (opt.fan ? FAN_PEN : 0) + (opt.fan && tally.miss2 ? 20 : 0), 0, 95);
    // Streak breaker (outlaws only): after two misses on good odds, the next good shot leans their way
    const roll = a.side === 'o' && (game.streak || 0) >= 2 && pN >= 60 ? Math.min(95, pN + 20) : pN;
    const hit = Math.random() * 100 < roll;
    if (a.side === 'o' && pN >= 60) game.streak = hit ? 0 : (game.streak || 0) + 1;
    a.rattled = false;
    if (opt.fan) tally.miss2 = !hit && (tally.lastMiss || false), tally.lastMiss = !hit;
    a.ammo = Math.max(0, a.ammo - (opt.both ? 2 : 1));
    const from = a.muzzle.getWorldPosition(new THREE.Vector3());
    const crit0 = flanked(a, t) && Math.random() < 0.5, zone = hitZone(crit0);
    const to = new THREE.Vector3(t.g.position.x, t.h * ZONE_Y[zone] * rnd(0.97, 1.03), t.g.position.z);
    if (!hit) { to.x += rnd(-1.2, 1.2); to.y += rnd(-0.4, 0.8); to.z += rnd(-1.2, 1.2); }
    const via = sp.via;
    if (via) { muzzleFx(from, via, a.gun); tracer(via, to); sfx(oneOf(['metal1', 'metal2']), 0.6, rnd(1.1, 1.4), via, { delay: 0.04 }); sfx('ricochet' + (1 + (Math.random() * 3 | 0)), 0.5, rnd(1, 1.2), via, { delay: 0.05 }); sprite(TX.spark, via, { size: 0.6, life: 0.15, add: true, color: 0xffd090 }); }
    else muzzleFx(from, to, a.gun);
    if (opt.both) muzzleFx(from, to, a.gun);
    GUNSFX[a.gun](from, a.side === 'l', opt.both ? 1.25 : 1);
    if (opt.both) wait(25).then(() => GUNSFX.shotgun(from, a.side === 'l', 1));
    if (opt.fan && n) sfx('click1', 0.4, rnd(1.1, 1.3), from);
    shake(opt.both ? 0.45 : a.gun === 'shotgun' ? 0.25 : 0.14);
    a.kick = a.gun === 'revolver' ? 1 : opt.both ? 1.3 : 0.7;
    if (a.C.fire) play(a, a.C.fire, { loop: false, fade: 0.05, speed: opt.fan ? 1.6 : 1 });   // recorded recoil from the aim pose
    if (a.gun === 'revolver') a.drawn = true;   // from here on he keeps it out (applyDrawn)
    await wait(70);
    if (hit) {
      const r0 = damageRoll(a, t, crit0), d = r0.d + (opt.both ? 3 : 0), crit = r0.crit;
      t.hp = Math.max(0, t.hp - d); tally.hits++; tally.dmg += d; tally.crit = tally.crit || crit; tally.head = tally.head || zone === 'head';
      bloodFx(to);
      result = (crit ? 'Critical  ' : 'Hit  ') + '-' + d;
      floatText(t, (zone === 'head' ? 'Head Shot  ' : crit ? 'Critical  ' : '') + '-' + d, crit ? '#ffcf6a' : '#ff8a70');
      if (a.side === 'o' && !deadEye.firing) deadEye.meter = Math.min(100, deadEye.meter + (opt.fan ? 8 : 22));
      onWound(t, zone, a);
      if (t.hp <= 0 && t.surrendered) { t.surrendered = false; game.loot = Math.max(0, game.loot - 300); logLine(`${nm(a)} Guns Down ${nm(t)}, Who Had Surrendered (−$300)`, a.side); }
      if (t.hp <= 0) { killed = true; result = 'Down'; hitStop(zone === 'head' ? 80 : 50); downUnit(t, a.g.position, zone, opt.both ? 'shotgun' : a.gun); killCam(a, t); }
      else {
        hitReact(t, a.g.position, zone, a.gun);
        knockback(t, a.g.position, a.gun === 'shotgun' ? (opt.both ? 0.7 : 0.4) : zone === 'leg' ? 0.05 : 0.15, 0.25);
        // Body and head hits play a recorded reaction (the head snaps back, the body doubles); leg hits stay procedural
        const crouchedT = t.cur && t.cur.getClip().name === t.C.cover;   // a recorded hit would stand him up out of cover
        const rx = !crouchedT && reactClip(t, a.g.position, crit || d >= 4 || a.gun === 'shotgun' || a.gun === 'lever_rifle');
        const rifleRx = t.C.rifle && (crouchedT ? (t.acts['R Rifle Hit Crouch'] && { name: 'R Rifle Hit Crouch' }) : rx && rx.rifle && rx);   // riflemen flinch in cover too, staying down
        // A man shot while aiming (on overwatch) drops his aim for the reaction: the aim pins his arms to the shoulder in
        // mid-air while the clip throws his body, and the arm folded over his head (Jacob: "arm broken", 0.8.11).
        // setIdle raises it again if he is still on watch.
        if (t.aimGoal || t.aimW > 0.01) { t.aimGoal = 0; t.owAim = false; t.aimDrop = true; }
        if (rifleRx && (zone !== 'leg' || a.gun === 'shotgun')) play(t, rifleRx.name, { loop: false, fade: 0.14, speed: rnd(1.25, 1.35) });
        else if (!crouchedT && zone === 'head' && rx && rx.front && t.acts['P Hit Head']) play(t, 'P Hit Head', { loop: false, fade: 0.05, speed: rnd(0.9, 1.05) });   // the head snaps back
        else if (!crouchedT && (zone === 'chest' || zone === 'gut' || zone === 'head' || a.gun === 'shotgun'))
          play(t, (rx && rx.name) || (zone === 'gut' ? clipLike(t, 'Hit Reaction to Waist') : clipLike(t, 'Gunshot Reaction', 'Hit Reaction', 'Hit Reaction 1', 'P Hit Chest')) || CLIP.hit, { loop: false, fade: 0.06, speed: rnd(0.95, 1.1) });
        wait(rifleRx ? 1700 : 1300).then(() => { if (t.alive) { snapToTile(t); setIdle(t); } });   // the rifle reactions run about 1.8 s at that speed
      }
    } else {
      const c = coverAt(t.i, t.j, a.g.position.x, a.g.position.z);
      // Near miss: the bullet whizzes past him (cracks if it passes the camera too), hits what's behind, and rattles him
      const pass = t.g.position.clone().setY(t.h * 0.85);
      sfx(oneOf(['whiz1', 'whiz2']), 0.55, rnd(0.9, 1.15), pass, { delay: 0.03 });
      if (camera.position.distanceTo(pass) < 7) sfx(oneOf(['whiz1', 'whiz2']), 0.4, 1.4, camera.position, { delay: 0.01 });
      missImpact(a, t, to, c);
      t.rattled = true; jolt(t, axesFor(t, a.g.position).lean, [['Spine02', 0.3], ['Head', 0.5]], 5, 160, 12);
      floatText(t, 'Missed · Rattled', '#e8e0d0'); result = result === 'Down' ? result : 'Missed';
      if (a.side === 'o') tip('rattled', 'Near Miss: A Rattled Man Takes −10 Aim On His Next Shot');
      else tip('rattled2', 'Near Miss: You Are Rattled (−10 Aim On Your Next Shot)');
    }
    if (opt.fan && n < shots - 1) { callout(t, a, pN, result); await wait(special ? 300 : 240); }   // (in slow motion: one shot at a time, clearly)
  }
  callout(t, a, p, result);
  if (tally.n) {
    const verb = opt.fan ? 'Fans The Hammer At' : opt.both ? 'Fires Both Barrels At' : opt.quick ? 'Quick Draws On' : mod < 0 ? 'Quick Draw Shot At' : opt.rico ? 'Ricochets At' : deadEye.firing ? 'Dead Eye On' : 'Shoots At';
    const res = !tally.hits ? 'Miss' : (opt.fan ? `${tally.hits} Of ${tally.n} Hit, ` : '') + (tally.head ? 'Head Shot ' : tally.crit ? 'Critical ' : 'Hit ') + '−' + tally.dmg + (killed ? ', Down' : '');
    logLine(`${nm(a)} ${verb} ${nm(t)} (${opt.fan ? clamp(p - FAN_PEN, 0, 95) + '% Each' : p + '%'}): ${res}`, a.side);
  }
  // 4) Hold on the result, lower the gun, then hand the camera back
  await wait(killed ? 1000 : 480);
  a.aimGoal = 0;
  await wait(250);
  if (a.alive) setIdle(a);
  if (camOverride && camOverride.cut) cam.bk = 0;   // and a hard cut back to the table
  camOverride = null; document.body.classList.remove('cine'); callout(null);
  focusSpeed = 2.2;
  if (game.side === 'o' && game.sel && game.sel.alive) focusOn(game.sel);
  hud.refresh();
  return killed;
}
// Where a missed bullet lands: wood (cover), metal (iron props: sings), or dust and a ricochet
function missImpact(a, t, to, c) {
  if (c) {
    sfx('wood', 0.55, rnd(0.9, 1.2), to, { delay: 0.06 }); splinterFx(to);
    const pr = coverProp(t, a.g.position); if (pr) chipCover(pr, to);
  } else { sfx('ricochet' + (1 + (Math.random() * 3 | 0)), 0.5, rnd(0.9, 1.1), to, { delay: 0.06 }); dustFx(to); }
}
// Wounds that last the job: a leg hit slows him (−2 move), a shoulder hit shakes his aim (−15)
function onWound(t, zone, a) {
  if (t.hp <= 0 || t.wound) return;
  if (zone === 'leg') { t.wound = 'leg'; t.move = (t.move || 6) - 2; logLine(`${nm(t)}: Leg Wound, −2 Move`, t.side); wait(500).then(() => t.alive && floatText(t, 'Leg Wound · −2 Move', '#ffb08a')); }
  else if (zone === 'chest' && Math.random() < 0.35) { t.wound = 'arm'; logLine(`${nm(t)}: Shoulder Wound, −15 Aim`, t.side); wait(500).then(() => t.alive && floatText(t, 'Shoulder Wound · −15 Aim', '#ffb08a')); }
  else return;
  tip('wound', 'Wounds Last The Job: Leg Hits Slow A Man, Shoulder Hits Shake His Aim');
}
// Surrender: once the sheriff is down or the law is outnumbered two to one, hurt lawmen may throw down their guns
async function checkSurrender() {
  if (game.round < 2) return;
  const law = alive('l'), out = alive('o'); if (!law.length) return;
  const sheriffDown = !units.find(u => u.id === 'sheriff' && u.alive);
  if (!(sheriffDown || out.length >= law.length * 2)) return;
  for (const u of law) {
    if (u.id === 'sheriff' || !(u.hp <= u.max / 2 || law.length === 1) || Math.random() > 0.45) continue;
    u.alive = false; u.surrendered = true; u.ow = false; u.aimGoal = 0;
    dropGun(u); if (u.tag) u.tag.style.display = 'none';
    // gun gone: never back into a rifle or pistol stance; he crouches and cowers (Jacob: "show they aren't in the battle anymore")
    const cw = u.acts['P Crouch Idle'] ? 'P Crouch Idle' : 'Idle';
    u.C = { ...u.C, idle: cw, cover: cw, aim: cw, alert: cw };
    play(u, cw, { fade: 0.5 }); jolt(u, axesFor(u, alive('o')[0] ? alive('o')[0].g.position : u.g.position).fold, [['Spine01', 0.3], ['Head', 0.4]], 3, 40, 10);
    floatText(u, 'Surrenders · +$300', '#9fe28a'); game.loot += 300; logLine(`${nm(u)} Surrenders (+$300)`, 'o'); sfx('paper', 0.4);
    tip('surrender', 'With The Sheriff Down Or The Law Outnumbered, Hurt Lawmen May Give Up: No Kill, Extra Loot');
    await wait(900);
  }
  hud.refresh();
}
// 10: half cover chips away under fire (three misses and it's gone); full cover only falls to dynamite
function coverProp(t, from) {
  const dx = from.x - t.g.position.x, dz = from.z - t.g.position.z, dl = Math.hypot(dx, dz) || 1;
  let best = null, bd = 1e9;
  for (const p of props) {
    if (!p.alive || (p.o.cover !== 'half' && !p.flipped) || p.o.pole) continue;   // a pole doesn't get shot away; a flipped table does
    const c = p.box.getCenter(new THREE.Vector3()), vx = c.x - t.g.position.x, vz = c.z - t.g.position.z, d = Math.hypot(vx, vz);
    if (d < 3.2 && (vx * dx + vz * dz) / (d * dl || 1) > 0.2 && d < bd) { bd = d; best = p; }
  }
  return best;
}
function chipCover(p, at) {
  p.hits = (p.hits || 0) + 1;
  for (let n = 0; n < 5; n++) chunk(at, 0x6b4a2c, 0.07, 2.2);
  const g = p.g, s0 = g.scale.y; g.matrixAutoUpdate = true; tweens.push({ t0: clock, dur: 0.25, f: k => { g.rotation.z = Math.sin(k * Math.PI * 3) * 0.03 * (1 - k); } });
  g.scale.y = s0 * 0.9;
  if (p.hits >= 3) { p.alive = false; debrisFx(p); rebuildGrid(); logLine('Cover Shot Away'); floatText({ g: { position: p.box.getCenter(new THREE.Vector3()) }, h: 0.5 }, 'Cover Shot Away', '#ffcf6a'); for (const o of units) if (o.alive) setIdle(o); }
  else if (p.hits === 1) tip('chip', 'Half Cover Breaks Under Fire: Three Misses And It Is Gone');
}
// ---- Ragdoll (0.6.5): a small Verlet body, no library (offline, ~0.05 ms a body). 15 points at the joints held by
// stiff links (the torso is braced as a box), gravity, ground and building collision, and a shove from the shot that
// depends on the gun and where it hit. "Muscle" links from hip to foot, shoulder to hand and hips to head hold the
// pose for a moment and then let go, so the knees buckle and he crumples instead of dropping like a sack.
// The bones are then turned to follow the points every frame until the body comes to rest.
const RAGP = [['Hips', 0.12], ['Spine02', 0.15], ['Head', 0.14], ['LeftArm', 0.07], ['LeftForeArm', 0.05], ['LeftHand', 0.04], ['RightArm', 0.07], ['RightForeArm', 0.05], ['RightHand', 0.04],
  ['LeftUpLeg', 0.09], ['LeftLeg', 0.06], ['LeftFoot', 0.05], ['RightUpLeg', 0.09], ['RightLeg', 0.06], ['RightFoot', 0.05]];
const RAGI = Object.fromEntries(RAGP.map(([n], i) => [n, i]));
const RAGL = [['Hips', 'Spine02'], ['Spine02', 'Head'], ['Spine02', 'LeftArm'], ['Spine02', 'RightArm'], ['LeftArm', 'RightArm'], ['Hips', 'LeftUpLeg'], ['Hips', 'RightUpLeg'], ['LeftUpLeg', 'RightUpLeg'],
  ['LeftArm', 'LeftUpLeg'], ['RightArm', 'RightUpLeg'], ['LeftArm', 'RightUpLeg'], ['RightArm', 'LeftUpLeg'], ['Head', 'LeftArm'], ['Head', 'RightArm'],
  ['LeftArm', 'LeftForeArm'], ['LeftForeArm', 'LeftHand'], ['RightArm', 'RightForeArm'], ['RightForeArm', 'RightHand'],
  ['LeftUpLeg', 'LeftLeg'], ['LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightLeg'], ['RightLeg', 'RightFoot']];
// [a, b, shortest it may get (share of its length at death)]: the back barely bends, knees and elbows fold
const RAGM = [['LeftUpLeg', 'LeftFoot', 0.66], ['RightUpLeg', 'RightFoot', 0.66], ['LeftArm', 'LeftHand', 0.45], ['RightArm', 'RightHand', 0.45], ['Hips', 'Head', 0.88], ['LeftFoot', 'RightFoot', 0.4], ['Hips', 'LeftFoot', 0.72], ['Hips', 'RightFoot', 0.72], ['Hips', 'LeftArm', 0.82], ['Hips', 'RightArm', 0.82]];
// bones driven by a point pair: [bone, from point, to point]; the rest follow their parent
const RAGB = [['LeftArm', 'LeftArm', 'LeftForeArm'], ['LeftForeArm', 'LeftForeArm', 'LeftHand'], ['RightArm', 'RightArm', 'RightForeArm'], ['RightForeArm', 'RightForeArm', 'RightHand'],
  ['LeftUpLeg', 'LeftUpLeg', 'LeftLeg'], ['LeftLeg', 'LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightUpLeg', 'RightLeg'], ['RightLeg', 'RightLeg', 'RightFoot']];
const _rv = new THREE.Vector3(), _rw = new THREE.Vector3(), _rq = new THREE.Quaternion(), _rm = new THREE.Matrix4();
function ragBasis(P, a, b, l, r, out) {   // a frame from an up vector (a->b) and a side vector (l->r)
  const up = _rv.subVectors(P[RAGI[b]].x, P[RAGI[a]].x).normalize(), sd = _rw.subVectors(P[RAGI[r]].x, P[RAGI[l]].x);
  const fw = new THREE.Vector3().crossVectors(sd, up).normalize(); sd.crossVectors(up, fw).normalize();
  return out.setFromRotationMatrix(_rm.makeBasis(sd, up, fw));
}
// prev: bone world positions a moment earlier (and how long ago), so the body carries on moving the way the recorded
// death was already moving him instead of starting from a standstill and dropping like a puppet with its strings cut
function startRagdoll(u, from, zone, gun, prev, prevDt) {
  const B = u.bones; if (!RAGP.every(([n]) => B[n])) return false;
  u.g.updateMatrixWorld(true);
  const P = RAGP.map(([n, r]) => { const x = B[n].getWorldPosition(new THREE.Vector3()), p = x.clone();
    if (prev && prev[n] && prevDt > 0) { const v = x.clone().sub(prev[n]).divideScalar(prevDt), hv = Math.hypot(v.x, v.z); if (hv > 1.6) { v.x *= 1.6 / hv; v.z *= 1.6 / hv; } v.y = clamp(v.y, -3, 1); p.addScaledVector(v, -1 / 120); }
    return { x, p, r, n }; });
  // the shove: away from the shooter, harder for long guns, buckshot and dynamite; where it lands decides what moves
  const d = new THREE.Vector3(u.g.position.x - from.x, 0, u.g.position.z - from.z).normalize();
  const F = ({ revolver: 3.2, lever_rifle: 3.8, shotgun: 4.6, blast: 6 }[gun] || 3.2) * (prev ? 0.35 : 1), up = gun === 'blast' ? 3.2 : 0.35, h = 1 / 120;
  const W = zone === 'head' ? { Head: 1.4, Spine02: 0.6, LeftArm: 0.5, RightArm: 0.5 } : zone === 'gut' ? { Hips: 1, Spine02: 0.35, LeftUpLeg: 0.7, RightUpLeg: 0.7 }
    : zone === 'leg' ? { [Math.random() < 0.5 ? 'LeftLeg' : 'RightLeg']: 1.6, Hips: 0.3 } : { Spine02: 1, Head: 0.8, LeftArm: 0.8, RightArm: 0.8, Hips: 0.35 };
  for (const q of P) { const k = (W[q.n] || 0) + 0.25; q.p.addScaledVector(d, -F * k * h); q.p.y -= up * (gun === 'blast' ? 1 : k) * h; }
  if (!prev && gun !== 'blast' && zone !== 'leg') for (const n of ['LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg']) P[RAGI[n]].p.addScaledVector(d, 0.35 * h);  // feet go the other way: he topples
  const len = ([a, b]) => P[RAGI[a]].x.distanceTo(P[RAGI[b]].x);
  const R = { anim: !!prev, P, L: RAGL.map(e => [RAGI[e[0]], RAGI[e[1]], len(e)]), M: RAGM.map(e => [RAGI[e[0]], RAGI[e[1]], len(e), e[2]]), t: 0, still: 0, landed: false, q0: {}, hips0: new THREE.Quaternion(), chest0: new THREE.Quaternion() };
  for (const n of Object.keys(B)) R.q0[n] = B[n].getWorldQuaternion(new THREE.Quaternion());
  ragBasis(P, 'Hips', 'Spine02', 'LeftUpLeg', 'RightUpLeg', R.hips0).invert(); ragBasis(P, 'Spine02', 'Head', 'LeftArm', 'RightArm', R.chest0).invert();
  R.d0 = {}; for (const [bn, a, b] of RAGB) R.d0[bn] = new THREE.Vector3().subVectors(P[RAGI[b]].x, P[RAGI[a]].x).normalize();
  R.head0 = new THREE.Vector3().subVectors(P[RAGI.Head].x, P[RAGI.Spine02].x).normalize();
  R.push = d.clone().multiplyScalar(F * 5); R.pushOn = Object.keys(W).map(n => RAGI[n]);   // follow-through: keeps driving the hit part for a moment
  // which way the body faces, for the knee and elbow hinges: the point frame's forward, signed by the way he faced
  { const up = new THREE.Vector3().subVectors(P[RAGI.Spine02].x, P[RAGI.Hips].x), sd = new THREE.Vector3().subVectors(P[RAGI.RightUpLeg].x, P[RAGI.LeftUpLeg].x);
    const fw = new THREE.Vector3().crossVectors(sd, up), ry = u.g.rotation.y; R.fs = fw.x * Math.sin(ry) + fw.z * Math.cos(ry) < 0 ? -1 : 1;
    // better: the knees at the moment of death are bent the right way, and a death clip may have turned him from the
    // way he stood, so read forward from the knees when they're bent enough to tell
    let kb = 0; for (const [a, b, c] of [['LeftUpLeg', 'LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightLeg', 'RightFoot']]) {
      const m = new THREE.Vector3().addVectors(P[RAGI[a]].x, P[RAGI[c]].x).multiplyScalar(0.5); kb += new THREE.Vector3().subVectors(P[RAGI[b]].x, m).dot(fw); }
    R.kb = kb; if (Math.abs(kb) > 0.02) R.fs = kb < 0 ? -1 : 1;
    R.len = {}; for (const [a, b, c] of [['LeftUpLeg', 'LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightLeg', 'RightFoot'], ['LeftArm', 'LeftForeArm', 'LeftHand'], ['RightArm', 'RightForeArm', 'RightHand']]) R.len[b] = P[RAGI[a]].x.distanceTo(P[RAGI[b]].x) + P[RAGI[b]].x.distanceTo(P[RAGI[c]].x); }
  u.rag = R; u.springs.length = 0;
  return true;
}
function ragStep(u, dt) {
  const R = u.rag; if (R.sleep || dt <= 0) return;
  const P = R.P, n = Math.min(8, Math.ceil(dt / (1 / 120))), h = dt / n;
  for (let s = 0; s < n; s++) {
    R.t += h; const tone = Math.max(0, (R.anim ? 0.7 : 0.55) * Math.exp(-R.t / (R.anim ? 0.45 : 0.3)));
    const push = R.t < 0.22 && !R.anim ? (1 - R.t / 0.22) * h * h : 0;
    const late = R.t > 0.9 ? Math.max(0.8, 1 - (R.t - 0.9) * 0.25) : 1;   // once he's down, the body loses its last motion: no slow sliding or sitting up
    for (const q of P) { const limb = q.r < 0.065, k = (limb ? (R.t > 0.8 ? 0.95 : 0.985) : 0.995) * late;   // hands, feet, forearms and shins lose speed faster (much faster once he's down): no flailing or swaying legs
      const vx = q.x.x - q.p.x, vy = q.x.y - q.p.y, vz = q.x.z - q.p.z; q.p.copy(q.x); q.x.x += vx * k; q.x.y += vy * k - 9.8 * h * h; q.x.z += vz * k; }
    if (push) for (const i of R.pushOn) P[i].x.addScaledVector(R.push, push);
    R.grip = R.t < 0.35 && !R.anim ? 0.1 : 0.35;
    for (let it = 0; it < 6; it++) {
      for (const [a, b, l] of R.L) stick(P[a].x, P[b].x, l, 1);
      for (const [a, b, l, mn] of R.M) { const cur = P[a].x.distanceTo(P[b].x); if (cur < l * mn) stick(P[a].x, P[b].x, l * mn, 1); else { const tn = Math.max(tone, 0.03); if (tn > 0.01) stick(P[a].x, P[b].x, l, tn); } }   // a little tone stays: limbs don't go to noodles
      for (const q of P) collide(q, R.grip);
      ragSelf(P); ragHinge(R);
    }
  }
  // settle: on the ground and barely moving for half a second
  let mv = 0; for (const q of P) mv = Math.max(mv, q.x.distanceTo(q.p) / h);
  const chest = P[RAGI.Spine02].x;
  if (!R.landed && chest.y < 0.32) { R.landed = true; dustFx(new THREE.Vector3(chest.x, 0, chest.z)); sfx('wood', 0.3, rnd(0.5, 0.65), chest); }
  R.still = mv < 0.12 && R.t > 1 ? R.still + dt : 0; if (R.still > 0.5 || R.t > 3.5) R.sleep = true;   // and never longer than 3.5 s: no twitching on the ground
  ragPose(u);
}
function stick(a, b, l, k) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6, f = (d - l) / d * 0.5 * k;
  a.x += dx * f; a.y += dy * f; a.z += dz * f; b.x -= dx * f; b.y -= dy * f; b.z -= dz * f;
}
function collide(q, grip = 0.35) {
  const x = q.x, r = q.r;
  if (x.y < r) { x.y = r; q.p.x += (x.x - q.p.x) * grip; q.p.z += (x.z - q.p.z) * grip; }      // ground, with friction
  for (const pr of props) {
    if (!pr.alive || !pr.box) continue; const b = pr.box;
    const inside = v => v.x > b.min.x - r && v.x < b.max.x + r && v.z > b.min.z - r && v.z < b.max.z + r && v.y < b.max.y + r && v.y > b.min.y - r;
    if (!inside(x)) continue;
    const pv = q.p; if (inside(pv)) continue;          // already in it last step (started there): let the links pull it out
    // push it back out the side it came through, and kill its speed into that face
    if (pv.y >= b.max.y + r - 1e-4) { x.y = b.max.y + r; q.p.x += (x.x - q.p.x) * 0.35; q.p.z += (x.z - q.p.z) * 0.35; }
    else if (pv.x <= b.min.x - r) { x.x = b.min.x - r; q.p.x = x.x; }
    else if (pv.x >= b.max.x + r) { x.x = b.max.x + r; q.p.x = x.x; }
    else if (pv.z <= b.min.z - r) { x.z = b.min.z - r; q.p.z = x.z; }
    else { x.z = b.max.z + r; q.p.z = x.z; }
  }
}
// Knees and elbows are hinges: a knee always points the way he faces (it never bends backwards) and an elbow always
// points behind (it never bends forwards), measured from the line between the joints either side of it
const _hu = new THREE.Vector3(), _hs = new THREE.Vector3(), _hf = new THREE.Vector3(), _hm = new THREE.Vector3();
function ragHinge(R) {
  const P = R.P;
  const hinge = (a, b, c, fw, sign, lim) => {
    const A = P[RAGI[a]].x, Bp = P[RAGI[b]].x, C = P[RAGI[c]].x; _hm.addVectors(A, C).multiplyScalar(0.5);
    const off = (Bp.x - _hm.x) * fw.x + (Bp.y - _hm.y) * fw.y + (Bp.z - _hm.z) * fw.z;
    const bad = sign > 0 ? lim - off : off - lim; if (bad <= 0) return;
    const m = bad * sign; Bp.addScaledVector(fw, m * 0.8); A.addScaledVector(fw, -m * 0.1); C.addScaledVector(fw, -m * 0.1);
  };
  _hu.subVectors(P[RAGI.Spine02].x, P[RAGI.Hips].x); _hs.subVectors(P[RAGI.RightUpLeg].x, P[RAGI.LeftUpLeg].x);
  _hf.crossVectors(_hs, _hu).normalize().multiplyScalar(R.fs || 1);
  hinge('LeftUpLeg', 'LeftLeg', 'LeftFoot', _hf, 1, 0.02); hinge('RightUpLeg', 'RightLeg', 'RightFoot', _hf, 1, 0.02);
  _hu.subVectors(P[RAGI.Head].x, P[RAGI.Spine02].x); _hs.subVectors(P[RAGI.RightArm].x, P[RAGI.LeftArm].x);
  _hf.crossVectors(_hs, _hu).normalize().multiplyScalar(R.fs || 1);
  hinge('LeftArm', 'LeftForeArm', 'LeftHand', _hf, -1, 0.02); hinge('RightArm', 'RightForeArm', 'RightHand', _hf, -1, 0.02);
  // a hinge only bends one way: keep each knee and elbow on its bending plane (no knee buckled out sideways) and never
  // fold a limb tighter than 62% of its length (Jacob: "arms and legs bent out of shape")
  for (const [a, b, c, up, l, r] of [['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'Spine02', 'LeftUpLeg', 'RightUpLeg'], ['RightUpLeg', 'RightLeg', 'RightFoot', 'Spine02', 'LeftUpLeg', 'RightUpLeg'],
    ['LeftArm', 'LeftForeArm', 'LeftHand', 'Head', 'LeftArm', 'RightArm'], ['RightArm', 'RightForeArm', 'RightHand', 'Head', 'LeftArm', 'RightArm']]) {
    const A = P[RAGI[a]].x, Bp = P[RAGI[b]].x, C = P[RAGI[c]].x, L = (R.len && R.len[b]) || A.distanceTo(Bp) + Bp.distanceTo(C);
    _hu.subVectors(P[RAGI[up]].x, P[RAGI[a === 'LeftUpLeg' || a === 'RightUpLeg' ? 'Hips' : 'Spine02']].x); _hs.subVectors(P[RAGI[r]].x, P[RAGI[l]].x);
    _hf.crossVectors(_hs, _hu).normalize();                     // body forward (either sign: only the plane matters)
    _hm.subVectors(C, A).normalize(); _hs.crossVectors(_hm, _hf).normalize();   // across the bending plane
    _hu.addVectors(A, C).multiplyScalar(0.5);
    const lat = (Bp.x - _hu.x) * _hs.x + (Bp.y - _hu.y) * _hs.y + (Bp.z - _hu.z) * _hs.z, lim = L * 0.08;
    // (knees only: an arm turns at the shoulder, so its elbow can point any way)
    if (up === 'Spine02' && Math.abs(lat) > lim) { const m = (Math.abs(lat) - lim) * Math.sign(lat); Bp.addScaledVector(_hs, -m * 0.8); A.addScaledVector(_hs, m * 0.1); C.addScaledVector(_hs, m * 0.1); }
    if (A.distanceTo(C) < L * 0.62) stick(A, C, L * 0.62, 1);
  }
}
// limbs can't pass through the body: elbows, hands, knees and feet are kept outside the torso (a capsule from hips to
// chest) and the head, and the two legs are kept apart
const RAGLIMB = ['LeftForeArm', 'LeftHand', 'RightForeArm', 'RightHand', 'LeftLeg', 'LeftFoot', 'RightLeg', 'RightFoot'].map(n => RAGI[n]);
const _sa = new THREE.Vector3(), _sb = new THREE.Vector3();
function ragSelf(P) {
  const A = P[RAGI.Hips].x, Bc = P[RAGI.Spine02].x, H = P[RAGI.Head].x;
  for (const i of RAGLIMB) {
    const q = P[i], x = q.x;
    // torso capsule
    _sa.subVectors(Bc, A); const L2 = _sa.lengthSq() || 1e-6, t = clamp(_sb.subVectors(x, A).dot(_sa) / L2, 0, 1);
    const cx = A.x + _sa.x * t, cy = A.y + _sa.y * t, cz = A.z + _sa.z * t, rr = 0.17 + q.r;
    let dx = x.x - cx, dy = x.y - cy, dz = x.z - cz, d = Math.hypot(dx, dy, dz);
    if (d < rr && d > 1e-5) { const k = (rr - d) / d; x.x += dx * k * 0.7; x.y += dy * k * 0.7; x.z += dz * k * 0.7; A.addScaledVector(_sb.set(dx, dy, dz), -k * 0.15 * (1 - t)); Bc.addScaledVector(_sb.set(dx, dy, dz), -k * 0.15 * t); }
    // head
    const hr = 0.13 + q.r; dx = x.x - H.x; dy = x.y - H.y; dz = x.z - H.z; d = Math.hypot(dx, dy, dz);
    if (d < hr && d > 1e-5) { const k = (hr - d) / d; x.x += dx * k * 0.8; x.y += dy * k * 0.8; x.z += dz * k * 0.8; H.x -= dx * k * 0.2; H.y -= dy * k * 0.2; H.z -= dz * k * 0.2; }
  }
  for (const [a, b] of [['LeftLeg', 'RightLeg'], ['LeftFoot', 'RightFoot'], ['LeftLeg', 'RightFoot'], ['RightLeg', 'LeftFoot']]) {
    const p = P[RAGI[a]].x, q = P[RAGI[b]].x, m = 0.16, d = p.distanceTo(q);
    if (d < m && d > 1e-5) stick(p, q, m, 1);
  }
}
function ragPose(u) {
  const R = u.rag, P = R.P, B = u.bones, Q = {};
  const hipD = ragBasis(P, 'Hips', 'Spine02', 'LeftUpLeg', 'RightUpLeg', new THREE.Quaternion()).multiply(R.hips0);
  const chD = ragBasis(P, 'Spine02', 'Head', 'LeftArm', 'RightArm', new THREE.Quaternion()).multiply(R.chest0);
  const hd = new THREE.Vector3().subVectors(P[RAGI.Head].x, P[RAGI.Spine02].x).normalize();
  const headD = new THREE.Quaternion().setFromUnitVectors(R.head0.clone().applyQuaternion(chD), hd).multiply(chD);
  const D = { Hips: hipD, Spine: hipD.clone().slerp(chD, 0.33), Spine01: hipD.clone().slerp(chD, 0.66), Spine02: chD, neck: chD.clone().slerp(headD, 0.5), Head: headD, LeftShoulder: chD, RightShoulder: chD };
  for (const [bn, a, b] of RAGB) {
    const par = D[B[bn].parent.name] || chD, d0 = R.d0[bn].clone().applyQuaternion(par), d1 = new THREE.Vector3().subVectors(P[RAGI[b]].x, P[RAGI[a]].x).normalize();
    D[bn] = new THREE.Quaternion().setFromUnitVectors(d0, d1).multiply(par);
  }
  D.LeftHand = D.LeftForeArm; D.RightHand = D.RightForeArm; D.LeftFoot = D.LeftLeg; D.RightFoot = D.RightLeg;
  // world rotation = change since death x rotation at death; set parents first, then children
  const order = ['Hips', 'Spine', 'Spine01', 'Spine02', 'neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
  for (const bn of order) {
    const b = B[bn]; if (!b || !D[bn]) continue;
    Q[bn] = D[bn].clone().multiply(R.q0[bn]);
    b.parent.getWorldQuaternion(_rq); b.quaternion.copy(_rq.invert().multiply(Q[bn]));
    if (bn === 'Hips') b.position.copy(b.parent.worldToLocal(P[RAGI.Hips].x.clone()));
    b.updateMatrixWorld(true);
  }
}
function snapToTile(u) {
  const x = tx(u.i), z = tz(u.j), sx = u.g.position.x, sz = u.g.position.z;
  tweens.push({ t0: clock, dur: 0.4, f: k => { u.g.position.x = sx + (x - sx) * k; u.g.position.z = sz + (z - sz) * k; } });
}
async function downUnit(t, from, zone = 'chest', gun = 'revolver') {
  t.alive = false; t.down = true; t.ow = false; t.aimGoal = 0;
  if (SAL && game.potBy === t) {   // the pot hits the floor where he falls: anyone can pick it up again
    game.potBy = null; game.vault = 2; game.loot -= 1800; doorTile = [t.i, t.j]; rebuildGrid();
    logLine(`${nm(t)} Drops The Pot`, 'o'); hud.refresh();
  }
  from = from || new THREE.Vector3(t.g.position.x, 0, t.g.position.z + 1);
  t.faceTo = undefined;
  const ragOK = RAGP.every(([n]) => t.bones[n]);
  // The fall matches the shot: direction, where it hit and how hard the gun hits
  const toShooter = new THREE.Vector3(from.x - t.g.position.x, 0, from.z - t.g.position.z).normalize();
  const facing = new THREE.Vector3(Math.sin(t.g.rotation.y), 0, Math.cos(t.g.rotation.y));
  const front = toShooter.dot(facing) > 0, heavy = gun === 'shotgun' || gun === 'blast';
  let clip, speed = rnd(0.95, 1.1), push = rnd(0.5, 0.9);
  // Pick the recorded death by where the shot came from (front, back, his left or right), where it hit, and whether he
  // was crouched; every one starts at its first frame, so nobody jumps into the middle of a fall
  const hipNow = t.bones.Hips.getWorldPosition(new THREE.Vector3()).y - t.g.position.y, hipStand = t.hip0 || hipNow;
  const r = hipNow / hipStand;
  const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), facing).dot(toShooter);   // > 0: shooter on his left
  const fwd = toShooter.dot(facing);
  let from0 = 0;
  if (r < 0.85) clip = clipLike(t, 'R Death Crouching Headshot Front');
  else if (fwd > 0.55) clip = zone === 'head' ? clipLike(t, 'R Death From Front Headshot')
    : zone === 'gut' ? clipLike(t, 'R Death From The Front', 'Fall Dead from Abdominal Injury')
    : heavy ? clipLike(t, 'R Standing React Death Backward', 'dying backwards') : clipLike(t, 'R Death From Front Headshot', 'R Standing React Death Backward', 'dying backwards');
  else if (fwd < -0.55) clip = zone === 'head' ? clipLike(t, 'R Death From Back Headshot') : clipLike(t, 'R Death From The Back', 'R Standing React Death Forward');
  else clip = side > 0 ? clipLike(t, 'R Standing React Death Right') : clipLike(t, 'R Death From Right', 'R Standing React Death Left');
  if (!clip) {   // older rigs without the recorded deaths
    if (!front) clip = clipLike(t, 'Shot in the Back and Fall');
    else if (heavy) { clip = clipLike(t, 'dying backwards'); push = rnd(1.3, 1.8); speed = 1.15; }
    else if (zone === 'head') { clip = clipLike(t, 'dying backwards'); speed = 1.3; push = 0.3; }
    else if (zone === 'gut' || zone === 'leg') { clip = clipLike(t, 'Fall Dead from Abdominal Injury'); push = 0.2; }
    else clip = clipLike(t, 'dying backwards', 'Shot and Slow Fall Backward');
    clip = clip || CLIP.die;
    const ftr = t.acts[clip] && t.acts[clip].getClip().tracks.find(x => /(^|[.:])Hips\.position$/.test(x.name));
    if (ftr && r < 0.9) { const y0 = ftr.values[1], end = ftr.times[ftr.times.length - 1] * 0.8; let lo = 1e9, loT = 0, hit = -1;
      for (let k = 0; k < ftr.times.length && ftr.times[k] < end; k++) { const q = ftr.values[3 * k + 1] / y0; if (q < lo) { lo = q; loT = ftr.times[k]; } if (q <= r + 0.04) { hit = ftr.times[k]; break; } }
      from0 = hit >= 0 ? hit : loT; }
  }
  const crouched = r < 0.9;
  // When do his knees go in this recording? (the hips fall to 80% of their highest point so far)
  const dclip = t.acts[clip] && t.acts[clip].getClip(), ht = dclip && dclip.tracks.find(x => /(^|[.:])Hips\.position$/.test(x.name));
  let drop = dclip ? dclip.duration * 0.38 : 0.5;
  if (ht) { let pk = -1e9; for (let k = 0; k < ht.times.length; k++) { if (ht.times[k] < from0) continue; const y = ht.values[3 * k + 1]; pk = Math.max(pk, y); if (y < pk * 0.8) { drop = ht.times[k]; break; } } }
  // a gunshot drops a man fast: pace each recording so the knees go about 0.6 s after the hit (a little sooner for
  // buckshot and head shots); from a crouch that also turns the recording's rear-up into a quick jolt
  // (played whole, the fall itself must stay believable, so it isn't sped up as hard as the old hand-off version)
  if (/^R /.test(clip)) speed = clamp((drop - from0) / (heavy || zone === 'head' ? 0.5 : 0.62), 1.05, RAGDOLL ? 1.9 : 1.3);
  t.faceTo = undefined;
  const act = play(t, clip, { loop: false, fade: crouched ? 0.12 : 0.08, speed, from: from0 });
  hitReact(t, from, zone, gun);
  knockback(t, from, push, heavy ? 0.55 : 0.45);
  dropGun(t);
  if (t.tag) t.tag.style.display = 'none';
  // Recorded reaction first (the jerk, the stagger, the knees going), then physics takes over mid-fall with the motion
  // the recording had, so he lands on what's really there: steps, props, the ground (XCOM 2 / Hard West 2 hand-off)
  if (RAGDOLL && ragOK && act) {
    // hand off once the knees go
    const react = clamp((drop - from0) / speed, 0.3, 1.1);
    await wait(Math.max(0, react - 0.05) * 1000);
    const snap = () => { t.g.updateMatrixWorld(true); const o = {}; for (const [n] of RAGP) o[n] = t.bones[n].getWorldPosition(new THREE.Vector3()); return o; };
    const prev = snap(), c0 = clock;
    await wait(50);
    if (startRagdoll(t, from, zone, gun, prev, clock - c0)) {
      act.paused = true;
      wait(1100).then(() => { const h = t.rag.P[RAGI.Hips].x; bloodPool(t, h); });
      return;
    }
  }
  // Landing: the blood pools under where his body ends up, not where he stood; a puff of dust and a settle through the spine and head, so the body lands instead of freezing in pose
  const land = act ? Math.max(0.15, (act.getClip().duration * (clip === 'Fall Dead from Abdominal Injury' ? 0.8 : 0.62) - from0) / speed) : 1;
  wait(land * 1000).then(() => {
    const { fold } = axesFor(t, from);
    const hp = t.bones.Hips.getWorldPosition(new THREE.Vector3());
    dustFx(new THREE.Vector3(hp.x, 0, hp.z)); sfx('wood', 0.25, rnd(0.55, 0.7), t.g.position);
    wait(500).then(() => bloodPool(t, t.bones.Spine02.getWorldPosition(new THREE.Vector3())));
    jolt(t, fold, [['Spine01', 0.3], ['Spine02', 0.4], ['Head', 0.6]], rnd(-5, 5), 90, 7);
    jolt(t, fold, [['LeftArm', 0.5], ['RightArm', 0.5], ['LeftForeArm', 0.4], ['RightForeArm', 0.4]], rnd(4, 7), 70, 6);
  });
  await wait(400);
}
async function throwDynamite(u, i, j) {
  game.dyn--; u.ap = 0;
  u.faceTo = Math.atan2(tx(i) - u.g.position.x, tz(j) - u.g.position.z);
  // Standing overhand throw: he rises, winds back (0.6–1.33 s) and lets go at the top of the forward snap (1.47 s).
  // Fallback while it loads: the recorded crouch throw, started just before its wind-back and released on its snap.
  const over = !!u.acts['Throw Overhand'];
  const [T0, SP, REL] = over ? [0.5, 1.05, 1.47] : [1.7, 1.25, 3.55];
  play(u, over ? 'Throw Overhand' : CLIP.throw, { loop: false, fade: 0.2, from: T0, speed: SP });
  sfx('click1', 0.4, 0.7, u.g.position, { delay: 0.2 });   // strike the match
  // a rifle or shotgun is set down for the throw, not swung round in the throwing hand (Jacob)
  const gunH = u.gun !== 'revolver' && u.muzzle && u.muzzle.userData.holder;
  if (gunH) wait(120).then(() => { gunH.visible = false; });
  await wait((REL - T0) / SP * 1000);
  const from = u.hand.getWorldPosition(new THREE.Vector3()), to = new THREE.Vector3(tx(i), 0.15, tz(j));
  await lobStick(from, to);
  const hurt = await explode(to, 2.4, 4);
  if (gunH && u.alive) gunH.visible = true;
  logLine(`${nm(u)} Throws Dynamite: ${hurt.length ? hurt.map(o => nm(o) + (o.hp <= 0 ? ' Down' : ' −4')).join(', ') : 'No One Hit'}`, u.side);
  setIdle(u);
}
async function explode(at, radius, dmg, spare = null) {   // spare: a side the blast doesn't hurt
  raiseAlarm('The Blast Wakes The Town');
  explosionFx(at); sfx('dynamite', 1, rnd(0.95, 1.05)); shake(0.9); hitStop(60);
  for (const p of props) if (p.alive && p.o.cover && !p.o.bank && !p.o.big && !p.o.pole) {
    const c = p.box.getCenter(new THREE.Vector3()); if (Math.hypot(c.x - at.x, c.z - at.z) < radius * TS * 0.75) { p.alive = false; debrisFx(p); }
  }
  rebuildGrid();
  const hurt = units.filter(o => o.alive && o.side !== spare && Math.hypot(o.g.position.x - at.x, o.g.position.z - at.z) < radius * TS);
  for (const o of hurt) {
    o.hp = Math.max(0, o.hp - dmg); floatText(o, '-' + dmg, '#ffb070');
    if (o.hp <= 0) downUnit(o, at, 'chest', 'blast'); else { hitReact(o, at, 'chest', 'blast'); knockback(o, at, 0.6, 0.3); if (!(o.cur && o.cur.getClip().name === o.C.cover)) play(o, CLIP.hit, { loop: false }); wait(1200).then(() => { if (o.alive) { snapToTile(o); setIdle(o); } }); }
  }
  for (const o of units) if (o.alive) faceFoe(o);
  await wait(900);
  hud.refresh();
  return hurt;
}

// =====================================================================
// Effects (Kenney particle textures)
// =====================================================================
const fxTex = n => { const t = tl.load(`assets/fx/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; };
const TX = { muzzle: fxTex('muzzle_04'), smoke: fxTex('smoke_04'), spark: fxTex('spark_05'), trace: fxTex('trace_05'), scorch: fxTex('scorch_01'), boom: fxTex('explflip_s') };
const sprites = [];
function sprite(map, pos, { size = 1, life = 1, grow = 1, rise = 0, color = 0xffffff, add = false, opacity = 1, sheet = 0, spin = 0, drift = null } = {}) {
  const m = sheet ? map.clone() : map;
  if (sheet) { m.repeat.set(1 / sheet, 1 / sheet); m.needsUpdate = true; }
  const mat = new THREE.SpriteMaterial({ map: m, color: add && HDR > 1 ? new THREE.Color(color).multiplyScalar(HDR) : color, transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: Math.random() * 6.28 });
  const s = new THREE.Sprite(mat); s.position.copy(pos); s.scale.setScalar(size); scene.add(s);
  sprites.push({ s, t: 0, life, size, grow, rise, opacity, sheet, spin, drift }); return s;
}
function stepSprites(dt) {
  for (let n = sprites.length - 1; n >= 0; n--) {
    const p = sprites[n]; p.t += dt; const k = p.t / p.life;
    if (k >= 1) { scene.remove(p.s); if (p.sheet) p.s.material.map.dispose(); p.s.material.dispose(); sprites.splice(n, 1); continue; }
    p.s.scale.setScalar(p.size * (1 + (p.grow - 1) * Math.sqrt(k)));
    p.s.position.y += p.rise * dt; if (p.drift) p.s.position.addScaledVector(p.drift, dt);
    p.s.material.rotation += p.spin * dt;
    if (p.sheet) {
      const N = p.sheet * p.sheet, f = Math.min(N - 1, Math.floor(k * N));
      p.s.material.map.offset.set((f % p.sheet) / p.sheet, 1 - (1 + Math.floor(f / p.sheet)) / p.sheet);
      p.s.material.opacity = p.opacity * (k > 0.75 ? (1 - k) / 0.25 : 1);
    } else p.s.material.opacity = p.opacity * (1 - k) * (k < 0.08 ? k / 0.08 : 1);
  }
}
const flash = new THREE.PointLight(0xffb56b, 0, 22, 1.5); scene.add(flash);   // muzzle flashes and dynamite light the street briefly
let flashT = 0;
function muzzleFx(from, to, gun) {
  sprite(TX.muzzle, from, { size: gun === 'shotgun' ? 1.0 : 0.7, life: 0.07, add: true, color: 0xffd9a0 });
  flash.position.copy(from); flash.intensity = gun === 'shotgun' ? 40 : 26; flashT = 0.07;
  const dir = to.clone().sub(from).normalize();
  for (let n = 0; n < (gun === 'shotgun' ? 6 : 4); n++) {
    const p = from.clone().addScaledVector(dir, 0.25 + n * 0.18);
    sprite(TX.smoke, p, { size: rnd(0.35, 0.55), grow: rnd(3.5, 5), life: rnd(3.5, 5), rise: 0.07, color: 0xf4efe6, opacity: 0.7, spin: rnd(-0.25, 0.25), drift: dir.clone().multiplyScalar(0.12) });
  }
  const len = from.distanceTo(to);
  const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.05, len), new THREE.MeshBasicMaterial({ map: TX.trace, color: 0xffe2b0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  tr.position.copy(from).lerp(to, 0.5); tr.lookAt(to); tr.rotateX(Math.PI / 2); scene.add(tr);
  tweens.push({ t0: clock, dur: 0.12, f: k => { tr.material.opacity = 0.85 * (1 - k); }, r: () => { scene.remove(tr); tr.geometry.dispose(); tr.material.dispose(); } });
}
function tracer(from, to) {
  const len = from.distanceTo(to);
  const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.05, len), new THREE.MeshBasicMaterial({ map: TX.trace, color: 0xffe2b0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  tr.position.copy(from).lerp(to, 0.5); tr.lookAt(to); tr.rotateX(Math.PI / 2); scene.add(tr);
  tweens.push({ t0: clock, dur: 0.16, f: k => { tr.material.opacity = 0.85 * (1 - k); }, r: () => { scene.remove(tr); tr.geometry.dispose(); tr.material.dispose(); } });
}
function bloodFx(at) { for (let n = 0; n < 5; n++) sprite(TX.smoke, at.clone().add(new THREE.Vector3(rnd(-.15, .15), rnd(-.1, .2), rnd(-.15, .15))), { size: rnd(0.15, 0.3), grow: 2.2, life: 0.5, color: 0x6e120c, opacity: 0.9, rise: -0.6 }); }
function dustFx(at) { const p = at.clone(); p.y = 0.1; for (let n = 0; n < 4; n++) sprite(TX.smoke, p.clone().add(new THREE.Vector3(rnd(-.3, .3), 0, rnd(-.3, .3))), { size: 0.4, grow: 3, life: 1.2, rise: 0.4, color: 0xc49a6c, opacity: 0.8 }); sprite(TX.spark, at, { size: 0.5, life: 0.12, add: true, color: 0xffc070 }); }
function splinterFx(at) { for (let n = 0; n < 6; n++) chunk(at, 0x6b4a2c, 0.06, 2.5); sprite(TX.smoke, at, { size: 0.4, grow: 2.5, life: 0.9, color: 0xb69470, opacity: 0.7, rise: 0.3 }); }
const chunks = [];
function chunk(at, color, s, power) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(s * rnd(0.6, 1.6), s * rnd(0.3, 0.8), s * rnd(1, 3)), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  m.position.copy(at); m.castShadow = true; scene.add(m);
  chunks.push({ m, v: new THREE.Vector3(rnd(-1, 1), rnd(0.8, 1.6), rnd(-1, 1)).multiplyScalar(power), w: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), t: 0 });
}
function stepChunks(dt) {
  for (let n = chunks.length - 1; n >= 0; n--) {
    const c = chunks[n]; c.t += dt;
    if (c.m.position.y > 0.03 || c.v.y > 0) {
      c.v.y -= 9.8 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt;
      if (c.m.position.y < 0.03) { c.m.position.y = 0.03; c.v.x *= 0.3; c.v.z *= 0.3; c.v.y = c.v.y < -1.5 ? -c.v.y * 0.25 : 0; c.w.multiplyScalar(0.4); }
    }
    if (c.keep) { if (c.t > 3) chunks.splice(n, 1); continue; }
    if (c.t > 14) { scene.remove(c.m); c.m.geometry.dispose(); c.m.material.dispose(); chunks.splice(n, 1); }
  }
}
function explosionFx(at) {
  sprite(TX.boom, at.clone().setY(1.6), { size: 7, life: 0.9, sheet: 3 });
  sprite(TX.muzzle, at.clone().setY(1), { size: 7, life: 0.12, add: true, color: 0xffd0a0 });
  for (let n = 0; n < 12; n++) sprite(TX.smoke, at.clone().add(new THREE.Vector3(rnd(-1.5, 1.5), rnd(0.3, 2.2), rnd(-1.5, 1.5))), { size: rnd(1.2, 2), grow: 2.6, life: rnd(2.5, 4), rise: 0.6, color: n < 5 ? 0x3a3028 : 0x7a6a58, opacity: 0.85, spin: rnd(-0.3, 0.3) });
  for (let n = 0; n < 14; n++) sprite(TX.spark, at.clone().add(new THREE.Vector3(rnd(-1, 1), rnd(0.2, 1.5), rnd(-1, 1))), { size: rnd(0.2, 0.4), life: rnd(0.4, 0.9), add: true, color: 0xffa040, drift: new THREE.Vector3(rnd(-4, 4), rnd(2, 6), rnd(-4, 4)) });
  for (let n = 0; n < 14; n++) chunk(at.clone().setY(0.4), n % 3 ? 0x5a3f28 : 0x2a2420, 0.12, 6);
  flash.position.copy(at).setY(2); flash.intensity = 160; flashT = 0.25;
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: TX.scorch, transparent: true, depthWrite: false, opacity: 0.85, color: 0x222222 }));
  sc.rotation.x = -Math.PI / 2; sc.rotation.z = Math.random() * 6; sc.position.set(at.x, 0.02, at.z); scene.add(sc);
}
function debrisFx(p) {
  const c = p.box.getCenter(new THREE.Vector3());
  for (let n = 0; n < 16; n++) chunk(c.clone().setY(rnd(0.3, 1.2)), 0x6b4a2c, rnd(0.12, 0.25), 5);
  sfx('wood', 0.9, 0.85, c);
  p.g.visible = false;
}
async function lobStick(from, to) {
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xa3281e, roughness: 0.7 }));
  scene.add(stick);
  const spark = sprite(TX.spark, from, { size: 0.3, life: 2, add: true, color: 0xffb040 });
  const tp = throwPath(from, to), d = tp.d, dur = 0.6 + d * 0.038;
  camFollow = stick; camChase = 0.6;
  await new Promise(r => tweens.push({ t0: clock, dur, f: k => { stick.position.copy(tp.at(k)); stick.rotation.x += 0.3; stick.rotation.z += 0.2; spark.position.copy(stick.position); if (Math.random() < 0.5) sprite(TX.smoke, stick.position, { size: 0.18, grow: 2.5, life: 0.6, rise: 0.3, color: 0xd8d0c4, opacity: 0.5 }); }, r }));
  camFollow = null; camChase = 0; focus.target.set(to.x, 0.6, to.z);
  scene.remove(stick); stick.geometry.dispose(); stick.material.dispose();
}
let shakeA = 0, hitStopT = 0;
const shake = a => { shakeA = Math.max(shakeA, a); };
const hitStop = ms => { hitStopT = ms / 1000; };
const floats = [];
// Status card over the target of a shot: hit chance, cover, then the result
let calloutOn = null;
function callout(t, a, p, result) {
  const el = document.getElementById('callout');
  calloutOn = t;
  if (!t) { el.classList.remove('on'); return; }
  const c = coverAt(t.i, t.j, a.g.position.x, a.g.position.z);
  el.className = 'on ' + (t.side === 'o' ? 'mine' : 'law') + (result ? ' res' : '');
  el.innerHTML = `<b>${t.name}</b><span class="pc">${result || p + '%'}</span><span class="cv">${result ? `${t.hp}/${t.max} Health` : oddsText(a, t)}</span><i>${a.name}</i>`;
}
function floatText(u, text, color) {
  const d = document.createElement('div'); d.className = 'ftxt'; d.textContent = text; d.style.color = color;
  $('#tags').appendChild(d);
  floats.push({ d, p: new THREE.Vector3(u.g.position.x, u.h + 0.9, u.g.position.z), t: 0 });
}

// =====================================================================
// Overlays: move tiles, selection ring, aim line
// =====================================================================
const tileCanvas = document.createElement('canvas'); tileCanvas.width = NX * 32; tileCanvas.height = NZ * 32;
const tileTex = new THREE.CanvasTexture(tileCanvas); tileTex.colorSpace = THREE.SRGBColorSpace;
const tilePlane = new THREE.Mesh(new THREE.PlaneGeometry(NX * TS, NZ * TS), new THREE.MeshBasicMaterial({ map: tileTex, transparent: true, depthWrite: false }));
tilePlane.rotation.x = -Math.PI / 2; tilePlane.position.set(GX0 + NX * TS / 2, 0.025, GZ0 + NZ * TS / 2); tilePlane.renderOrder = 2; scene.add(tilePlane);
let curReach = null, preview = null;
let tileKey = '', gridVer = 0;
function drawTiles() {
  const u = game.sel, mine = u && u.alive && game.side === 'o' && !game.busy && u.ap > 0;
  // Only redraw (and re-upload) the grid texture when something it shows has changed
  const key = [u && u.id, u && u.i, u && u.j, u && u.ap, mine, game.mode, game.vault, gridVer, JSON.stringify(preview), units.map(o => o.alive ? o.i + ',' + o.j : '-').join(';')].join('|');
  if (key === tileKey) return; tileKey = key;
  const g = tileCanvas.getContext('2d'); g.clearRect(0, 0, tileCanvas.width, tileCanvas.height);
  curReach = null;
  if (mine && game.mode === 'move') {
    // XCOM-style: a faint fill with a crisp border round the 1-action (cream) and dash (orange) areas, and blue cover
    // bars on the tile edges that touch cover (solid = full, short = half). Bars get bold round the chosen tile.
    const one = u.move || 6;
    curReach = reach(u, u.ap >= 2 ? one * 2 : one);
    const zone = new Uint8Array(NX * NZ);
    for (let k = 0; k < NX * NZ; k++) { const d = curReach.dist[k]; if (isFinite(d) && d > 0) zone[k] = d > one ? 2 : 1; }
    zone[K(u.i, u.j)] = 1;
    const zAt = (i, j) => inGrid(i, j) ? zone[K(i, j)] : 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const z = zone[K(i, j)]; if (!z) continue;
      g.fillStyle = z === 2 ? 'rgba(232,102,46,.07)' : 'rgba(237,227,207,.10)'; g.fillRect(i * 32, j * 32, 32, 32);
      g.strokeStyle = z === 2 ? 'rgba(255,128,60,.8)' : 'rgba(250,240,215,.85)'; g.lineWidth = 2; g.lineCap = 'round';
      for (const [a, b] of DIR4) {
        if (zAt(i + a, j + b) === z) continue;
        if (z === 2 && zAt(i + a, j + b) === 1) continue;   // the inner edge is drawn by the cream area
        g.beginPath();
        if (a) { const x = i * 32 + (a > 0 ? 31 : 1); g.moveTo(x, j * 32); g.lineTo(x, j * 32 + 32); } else { const y = j * 32 + (b > 0 ? 31 : 1); g.moveTo(i * 32, y); g.lineTo(i * 32 + 32, y); }
        g.stroke();
      }
    }
    const pd = preview && preview.dest;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      if (!zone[K(i, j)]) continue;
      const near = pd && Math.max(Math.abs(i - pd[0]), Math.abs(j - pd[1])) === 0;
      for (const [a, b] of DIR4) {
        if (!inGrid(i + a, j + b)) continue; const c = coverOf[K(i + a, j + b)]; if (!c) continue;
        g.fillStyle = near ? (c === 2 ? '#7fc4ff' : 'rgba(127,196,255,.9)') : (c === 2 ? 'rgba(127,196,255,.55)' : 'rgba(127,196,255,.32)');
        const T = near ? 6 : 4, Lh = c === 2 ? 24 : 12;
        if (a) g.fillRect(i * 32 + (a > 0 ? 32 - T - 2 : 2), j * 32 + 16 - Lh / 2, T, Lh); else g.fillRect(i * 32 + 16 - Lh / 2, j * 32 + (b > 0 ? 32 - T - 2 : 2), Lh, T);
      }
    }
  }
  if (mine && game.mode === 'dynamite') {
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      if (Math.hypot(i - u.i, j - u.j) > DYN_RANGE) continue;
      g.fillStyle = 'rgba(232,102,46,.16)'; g.strokeStyle = 'rgba(232,102,46,.55)'; g.lineWidth = 1.5;
      g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); g.strokeRect(i * 32 + 2, j * 32 + 2, 28, 28);
    }
    if (preview && preview.blast) { const [i, j] = preview.blast; g.fillStyle = 'rgba(232,102,46,.38)'; g.strokeStyle = '#ffb070'; g.lineWidth = 3; g.beginPath(); g.arc(i * 32 + 16, j * 32 + 16, 2.4 * 32, 0, 7); g.fill(); g.stroke(); }
  }
  if (preview && preview.path && preview.path.length) {
    g.strokeStyle = 'rgba(20,12,6,.5)'; g.lineWidth = 8; g.lineJoin = 'round'; g.beginPath();
    preview.path.forEach(([i, j], n) => n ? g.lineTo(i * 32 + 16, j * 32 + 16) : g.moveTo(i * 32 + 16, j * 32 + 16)); g.stroke();
    g.strokeStyle = '#f2c66d'; g.lineWidth = 4; g.beginPath();
    preview.path.forEach(([i, j], n) => n ? g.lineTo(i * 32 + 16, j * 32 + 16) : g.moveTo(i * 32 + 16, j * 32 + 16)); g.stroke();
    const [i, j] = preview.path[preview.path.length - 1]; g.lineWidth = 3; g.strokeRect(i * 32 + 3, j * 32 + 3, 26, 26);
  }
  tileTex.needsUpdate = true;
}
const ringMat = new THREE.MeshBasicMaterial({ color: 0xd4a940, transparent: true, opacity: 0.95, depthWrite: false });
const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 48), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; scene.add(ring);
// Targeting arc (XCOM 2 style): a tube that rises over heads from the shooter's shoulder and drops onto a
// reticle at the target's feet, with dashes flowing toward the target. It never passes through a body.
const aimMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uT: { value: 0 }, uLen: { value: 10 }, uA: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec2 vUv; uniform float uT, uLen, uA;
    void main(){
      float d = fract(vUv.x * uLen * 1.6 - uT * 1.8);            // flowing dashes
      float dash = smoothstep(0.0, 0.08, d) * (1.0 - smoothstep(0.45, 0.55, d));
      float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;                  // soft round edge across the tube
      float ends = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.93, 1.0, vUv.x));
      vec3 col = mix(vec3(1.0, 0.62, 0.25), vec3(1.0, 0.22, 0.12), vUv.x);
      float a = (0.25 + 0.75 * dash) * edge * ends * uA;
      gl_FragColor = vec4(col * (0.7 + 0.6 * dash), a);
    }`,
});
const aimLine = new THREE.Mesh(new THREE.BufferGeometry(), aimMat); aimLine.renderOrder = 5; aimLine.frustumCulled = false; scene.add(aimLine);
const reticle = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = '#ff6a3a'; g.lineWidth = 9; g.lineCap = 'round';
  for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(64, 64, 52, k * Math.PI / 2 + 0.25, k * Math.PI / 2 + Math.PI / 2 - 0.25); g.stroke(); }
  g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 30, 0, 7); g.globalAlpha = 0.5; g.stroke();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.renderOrder = 4; scene.add(m); return m;
})();
// Controller ground cursor: white corner brackets on the tile under the middle of the screen (shown while a pad is in use)
const padCursor = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'square';
  for (const [x, y, dx, dy] of [[4, 4, 1, 1], [60, 4, -1, 1], [4, 60, 1, -1], [60, 60, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 16); g.lineTo(x, y); g.lineTo(x + dx * 16, y); g.stroke(); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TS, TS), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.renderOrder = 7; m.visible = false; scene.add(m); return m;
})();
let aimKey = '';
// The iron point a ricochet bounces off, marked with a small ring when Ricochet is switched on
const ricoMark = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffd36a, depthTest: false, transparent: true }));
ricoMark.renderOrder = 6; ricoMark.visible = false; scene.add(ricoMark);
// Dynamite throw arc: the path the stick will take, onto a blast ring
const arcMat = aimMat.clone(); arcMat.uniforms = { uT: { value: 0 }, uLen: { value: 10 }, uA: { value: 1 } };
const arcLine = new THREE.Mesh(new THREE.BufferGeometry(), arcMat); arcLine.renderOrder = 5; arcLine.frustumCulled = false; arcLine.visible = false; scene.add(arcLine);
let arcKey = '';
function throwPath(from, to) { const d = from.distanceTo(to), peak = 1.5 + d * 0.18; return { d, peak, at: k => new THREE.Vector3().lerpVectors(from, to, k).setY(from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * peak) }; }
function updateArc() {
  const u = game.sel, show = !!(u && u.alive && game.mode === 'dynamite' && preview && preview.blast && !game.busy);
  arcLine.visible = show; if (!show) return;
  const key = [u.id, u.i, u.j, ...preview.blast].join(); if (key === arcKey) return; arcKey = key;
  const from = new THREE.Vector3(u.g.position.x, u.h * 0.85, u.g.position.z), to = new THREE.Vector3(tx(preview.blast[0]), 0.15, tz(preview.blast[1]));
  const tp = throwPath(from, to), pts = []; for (let k = 0; k <= 40; k++) pts.push(tp.at(k / 40));
  const curve = new THREE.CatmullRomCurve3(pts); arcLine.geometry.dispose(); arcLine.geometry = new THREE.TubeGeometry(curve, 60, 0.05, 6, false);
  arcMat.uniforms.uLen.value = curve.getLength();
}
// Objective marker over the bank door
const doorMark = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4), new THREE.MeshBasicMaterial({ color: 0xe8662e }));
doorMark.rotation.x = Math.PI; scene.add(doorMark);
// Objective beacon: a soft column of light rising from the bank door (reads as an objective, not a unit ring)
const doorRing = (() => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,.9)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 3.4, 24, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xff8a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  m.position.y = 1.7; return m;   // (0.2.0: no longer added; the tall glow read as a stray light)
})();

// =====================================================================
// HUD
// =====================================================================
const hud = {
  init() {
    $('#squad').innerHTML = '';
    for (const u of units.filter(u => u.side === 'o')) {
      const d = document.createElement('button'); d.className = 'poster'; d.dataset.id = u.id;
      d.innerHTML = `<span class="w">Wanted</span><img src="assets/portraits/${u.file}.webp" alt=""><b>${u.name}</b><i>${u.role}</i><span class="hp"></span><span class="ap"></span><span class="am"></span>`;
      d.onclick = () => { if (u.alive && game.side === 'o' && !game.busy) select(u); };
      $('#squad').appendChild(d); u.poster = d;
    }
    $('#targets').innerHTML = '';
    for (const u of units) this.addTag(u);
    $('#aShoot').onclick = () => act('shoot');
    $('#aFan').onclick = () => act('fan');
    $('#ricoBtn').onclick = () => { if (game.side !== 'o' || game.busy) return; game.useRico = !game.useRico; if (game.useRico) tip('rico', 'Ricochet: The Shot Bounces Off The Marked Iron Onto Him. Tap Again For The Straight Shot.'); hud.refresh(); };
    $('#aOw').onclick = () => act('overwatch');
    $('#aReload').onclick = () => act('reload');
    $('#aHunker').onclick = () => act('hunker');
    $('#aDyn').onclick = () => act('dynamite');
    $('#aDeadEye').onclick = () => act('deadeye');
    $('#aObj').onclick = () => act('objective');
    $('#endTurn').onclick = () => { if (game.side === 'o' && !game.busy) endPlayerTurn(); };
  },
  addTag(u) {
    const d = document.createElement('div'); d.className = 'tag ' + u.side; d.dataset.id = u.id;
    d.innerHTML = u.side === 'o' ? `<span class="row"><img alt=""><span class="cv"></span></span><span class="pips"></span>` : `<span class="pct"></span><span class="pips"></span><span class="nm">${u.name}</span>`;
    if (u.side === 'l') d.onclick = e => { e.stopPropagation(); tapEnemy(u); };
    $('#tags').appendChild(d); u.tag = d;
    if (u.side === 'l') {
      const c = document.createElement('button'); c.className = 'tchip'; c.dataset.id = u.id; c.innerHTML = `<img src="assets/portraits/${u.file}.webp" alt="">`;
      c.onclick = () => tapEnemy(u); $('#targets').appendChild(c); u.chip = c;
    }
  },
  refresh() {
    const s = game.sel, t = game.tgt;
    for (const u of units) {
      const pips = '<em></em>'.repeat(u.hp) + '<em class="x"></em>'.repeat(Math.max(0, u.max - u.hp));
      if (u.poster) {
        u.poster.classList.toggle('on', u === s && u.alive); u.poster.classList.toggle('dn', !u.alive); u.poster.classList.toggle('spent', u.alive && u.ap === 0);
        u.poster.querySelector('.hp').innerHTML = pips;
        u.poster.querySelector('.ap').innerHTML = '<u></u>'.repeat(u.alive ? u.ap : 0);
        u.poster.querySelector('.am').innerHTML = u.alive ? '<i class="ch"></i>'.repeat(u.ammo) + '<i class="ch x"></i>'.repeat(Math.max(0, GUN[u.gun].ammo - u.ammo)) : 'Wounded';
      }
      if (u.chip) { u.chip.classList.toggle('on', u === t); u.chip.classList.toggle('dn', !shootable(u)); }
      if (u.tag) {
        u.tag.querySelector('.pips').innerHTML = u.alive ? pips : '';
        if (u.side === 'o') {
          const c = hasCover(u.i, u.j), img = u.tag.querySelector('img');
          img.src = `assets/ui/${c === 2 ? 'checked-shield' : 'shield'}.svg`; img.style.display = c ? '' : 'none';
          u.tag.querySelector('.cv').textContent = u.ow ? 'Quick Draw' : u.hunker ? 'Hunkered' : c === 2 ? 'Full' : c === 1 ? 'Half' : 'Exposed';
          u.tag.classList.toggle('exposed', !c);
        } else {
          const p = s && s.alive && game.side === 'o' ? hitChance(s, u) : -1;
          u.tag.querySelector('.pct').textContent = p < 0 ? (u.ow ? 'Quick Draw' : '') : p ? p + '%' : 'No Shot';
          u.tag.classList.toggle('on', u === t); u.tag.classList.toggle('marked', deadEye.marks.includes(u)); u.tag.classList.toggle('noshot', p === 0);
        }
      }
    }
    const my = game.side === 'o' && !game.busy && s && s.alive && s.ap > 0;
    const p = s && t ? hitChance(s, t) : 0;
    const sp = s && t ? shotParts(s, t).p : 0;
    $('#shootPct').textContent = t && sp ? sp + '%' : '–';
    $('#aShoot').disabled = !(my && t && sp && s.ammo > 0);
    let rc = my && t && game.mode === 'move' ? ricochet(s, t) : null; if (rc && rc.p <= p) rc = null;   // only offered when it beats the straight shot
    if (!rc) game.useRico = false;
    $('#ricoBtn').style.display = rc ? '' : 'none';
    if (rc) { $('#ricoBtn').textContent = game.useRico ? `Ricochet On · ${rc.p}% · Tap For Straight Shot (${p}%)` : `Try A Ricochet Off The ${rc.viaName} · ${rc.p}%`; $('#ricoBtn').classList.toggle('on', !!game.useRico); }
    $('#aOw').disabled = !(my && s.ammo > 0);
    const fanKind = s && (s.gun === 'revolver' ? 'fan' : s.gun === 'shotgun' ? 'both' : null);
    $('#aFan').style.display = fanKind ? '' : 'none';
    // the fan button shows the real odds of each fanned shot
    if (fanKind) { $('#aFan span').textContent = fanKind === 'fan' ? (t && p ? `Fan ${clamp(p - 15, 0, 95)}%` : 'Fan Hammer') : 'Both Barrels'; $('#aFan').disabled = !(my && t && p && s.ammo >= 2); }
    $('#aReload').disabled = !(my && s.ammo < GUN[s.gun].ammo);
    $('#aHunker').disabled = !(my && hasCover(s.i, s.j));
    $('#aDyn').disabled = !(my && game.dyn > 0); $('#aDyn').classList.toggle('on', game.mode === 'dynamite');
    $('#dynN').textContent = game.dyn;
    $('#aDyn span').textContent = game.mode === 'dynamite' && preview && preview.blast ? 'Throw' : game.mode === 'dynamite' ? 'Cancel' : 'Dynamite';
    $('#aDeadEye').disabled = !((my && deadEye.meter >= 100) || deadEye.on);
    $('#aDeadEye').classList.toggle('on', deadEye.on);
    $('#reloadN').textContent = s ? `${s.ammo}/${GUN[s.gun].ammo}` : '';
    const obj = objectiveAction(s);
    $('#aObj').style.display = obj ? '' : 'none';
    if (obj) { $('#aObj span').textContent = obj.label; $('#aObj').disabled = !my; }
    $('#de .fill').style.height = deadEye.meter + '%';
    $('#de').classList.toggle('full', deadEye.meter >= 100);
    $('#endTurn').disabled = !(game.side === 'o' && !game.busy && !game.over);
    if (s) { const c = hasCover(s.i, s.j); $('#selName').textContent = s.name; $('#selRole').textContent = `${s.role} · ${c === 2 ? 'Full Cover' : c ? 'Half Cover' : 'No Cover'}`; $('#selRole').classList.remove('bad'); }
    $('#selOdds').textContent = my && t && game.mode === 'move' ? (shotParts(s, t).p ? `${t.name}: ${oddsText(s, t)} = ${shotParts(s, t).p}% · ${dmgText(s, t)}` : `${t.name}: No Straight Shot`) : '';
    const ob = $('#job').querySelectorAll('p');
    ob[1].classList.toggle('done', game.vault >= 2); ob[2].classList.toggle('done', game.vault >= 3);
    ob[3].classList.toggle('done', game.over && game.vault >= 3); ob[3].querySelector('span').textContent = SAL ? (game.vault >= 3 ? 'Walk Out Or Clear The Room' : 'Hold The Room') : game.vault >= 3 ? 'Ride Out Or Clear The Street' : 'Hold The Street';
    ob[1].querySelector('span').textContent = SAL ? 'Drop The Marshal' : game.vault === 1 ? 'Charge Lit…' : 'Blow The Vault';
    if (SAL) { ob[0].querySelector('span').textContent = 'Take A Seat'; ob[2].querySelector('span').textContent = 'Grab The Pot'; $('#job h2').textContent = 'Saloon Standoff'; }
    const cur = game.vault < 2 ? 1 : game.vault < 3 ? 2 : 3; ob.forEach((p, n) => p.classList.toggle('cur', n === cur));
    $('#turn b').textContent = game.side === 'l' ? 'Lawmen Turn' : 'Outlaw Turn';
    $('#turn').classList.toggle('law', game.side === 'l');
    { const k = game.posseAt - game.round; $('#turn span').textContent = `Round ${game.round} · ${alive('l').length} Lawmen Left${k === 1 ? ' · ' + RIDERS : k > 1 && k <= 2 ? ` · ${SAL ? 'More Men' : 'Riders'} In ${k}` : ''}`; }
    $('#hud').classList.toggle('enemy', game.side !== 'o');
    drawTiles(); updateAim(); updateArc();
    if (!TOUCH) kbBadges();
  },
  place() {
    camera.updateMatrixWorld();   // this frame's camera, or the labels trail a frame and jiggle when it moves
    const v = new THREE.Vector3(), W = innerWidth, H = innerHeight;
    for (const u of units) {
      if (!u.tag) continue;
      v.set(u.g.position.x, u.h + (u.side === 'o' ? 0.3 : 0.45), u.g.position.z).project(camera);
      const vis = u.alive && camBlend < 0.3 && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      u.tag.style.display = vis ? '' : 'none';
      if (vis) u.tag.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px,${(-v.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`;
    }
    if (doorTile) {
      const dl = document.getElementById('doorTag');
      v.set(tx(doorTile[0]), 4.3, tz(doorTile[1]) - 0.4).project(camera);
      const vis = doorMark.visible && camBlend < 0.3 && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      dl.style.display = vis ? '' : 'none';
      if (vis) dl.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px,${(-v.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`;
    }
    if (calloutOn) {
      const el = document.getElementById('callout');
      v.set(calloutOn.g.position.x, calloutOn.h + 0.55, calloutOn.g.position.z).project(camera);
      const x = clamp((v.x * 0.5 + 0.5) * W, 90, W - 90), y = clamp((-v.y * 0.5 + 0.5) * H, 110, H - 60);
      el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
    for (let n = floats.length - 1; n >= 0; n--) {
      const f = floats[n]; f.t += 1 / 60; v.copy(f.p); v.y += f.t * 0.9; v.project(camera);
      f.d.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px,${(-v.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`;
      f.d.style.opacity = f.t < 1.2 ? 1 : Math.max(0, 1 - (f.t - 1.2) / 0.5);
      if (f.t > 1.7) { f.d.remove(); floats.splice(n, 1); }
    }
  },
};
function updateAim() {
  const s = game.sel, t = game.tgt;
  ring.visible = !!(s && s.alive && game.side === 'o');
  if (ring.visible) { ring.position.x = s.g.position.x; ring.position.z = s.g.position.z; }
  aimLine.visible = reticle.visible = !!(ring.visible && t && shootable(t) && shotParts(s, t).p > 0 && !game.busy && game.mode === 'move');
  const rv = aimLine.visible && ricoOn(s, t) ? ricochet(s, t).via : null;
  ricoMark.visible = !!rv; if (rv) ricoMark.position.copy(rv);
  if (aimLine.visible) {
    reticle.position.x = t.g.position.x; reticle.position.z = t.g.position.z;
    const key = [s.g.position.x, s.g.position.z, t.g.position.x, t.g.position.z, rv ? rv.x : 0].map(v => v.toFixed(2)).join();
    if (key !== aimKey) {
      aimKey = key;
      // A straight line from the shooter's chest to the target's chest (Jacob: "aim line needs to be straight")
      const a = new THREE.Vector3(s.g.position.x, s.h * 0.72, s.g.position.z), b = new THREE.Vector3(t.g.position.x, t.h * 0.72, t.g.position.z);
      const dir = b.clone().sub(a).normalize(); a.addScaledVector(dir, 0.45); b.addScaledVector(dir, -0.45);
      const curve = new THREE.CurvePath();
      if (rv) { curve.add(new THREE.LineCurve3(a, rv.clone())); curve.add(new THREE.LineCurve3(rv.clone(), b)); } else curve.add(new THREE.LineCurve3(a, b));
      aimLine.geometry.dispose(); aimLine.geometry = new THREE.TubeGeometry(curve, rv ? 64 : 8, 0.045, 8, false);
      aimMat.uniforms.uLen.value = curve.getLength();
    }
  }
  const ht = game.vault >= 3 && !game.over ? horseTile() : null;
  doorMark.visible = doorRing.visible = !!doorTile && game.vault !== 1 && (game.vault < 3 || !!ht);
  if (ht) {
    doorMark.position.set(tx(ht[0]), 3.8, tz(ht[1])); doorRing.position.x = tx(ht[0]); doorRing.position.z = tz(ht[1]);
    doorMark.material.color.set(0x7fe07f); doorRing.material.color.set(0x7fe07f);
    const dl = document.getElementById('doorTag'); dl.textContent = SAL ? 'Front Doors · Walk Out' : 'Horses · Ride Out'; dl.classList.add('open');
  } else if (doorTile) {
    doorMark.position.set(tx(doorTile[0]), 3.8, tz(doorTile[1]) - 0.4); doorRing.position.x = tx(doorTile[0]); doorRing.position.z = tz(doorTile[1]) - 0.4;
    const col = game.vault === 2 ? 0x7fe07f : 0xe8662e; doorMark.material.color.set(col); doorRing.material.color.set(col);
    const dl = document.getElementById('doorTag'); dl.textContent = SAL ? (game.vault === 2 ? 'The Pot · Grab It' : 'The Pot · Drop The Marshal First') : game.vault === 2 ? 'Vault Open · Grab The Money' : 'Bank Door · Plant Charge'; dl.classList.toggle('open', game.vault === 2);
  }
}
function banner(text, sub, cls = '') {
  scCap(text, sub);
  const b = $('#banner'); b.className = 'show ' + cls; b.querySelector('b').textContent = text; b.querySelector('span').textContent = sub || '';
  clearTimeout(banner.t); banner.t = setTimeout(() => { b.className = cls; }, 2000);
}

// =====================================================================
// Player input and actions
// =====================================================================
function select(u) {
  if (!u) return;
  game.sel = u; game.mode = 'move'; preview = null; game.useRico = false;
  if (!game.tgt || !shootable(game.tgt) || !hitChance(u, game.tgt)) game.tgt = bestTarget(u);
  focusOn(u); hud.refresh();
}
function bestTarget(u) { let b = null, bp = 0; for (const e of enemiesOf(u)) { const p = hitChance(u, e); if (p > bp) { bp = p; b = e; } } return b || enemiesOf(u)[0] || null; }
function tapEnemy(e) {
  if (game.side !== 'o' || game.busy || !e.alive || !game.sel) return;
  if (deadEye.on) {
    // Posse showdown: each mark belongs to the outlaw selected when it was made; tap a poster to switch shooter
    if (deadEye.marks.includes(e)) { deadEye.marks = deadEye.marks.filter(x => x !== e); deadEye.by.delete(e); }
    else if (deadEye.marks.length < 3 && game.sel.ap > 0 && hitChance(game.sel, e) > 0) { deadEye.marks.push(e); deadEye.by.set(e, game.sel); }
    const shooters = new Set(deadEye.by.values()).size;
    $('#deHint').textContent = deadEye.marks.length ? `${deadEye.marks.length} Marked${shooters > 1 ? ` By ${shooters} Outlaws` : ''} · ${pad.active ? padG('X') + ' Fire' : 'Tap Fire'}` : pad.active ? `${padG('A')} Mark Up To 3 Lawmen` : 'Tap Up To 3 Lawmen';
    if (deadEye.marks.length === 1) tip('showdown', 'Showdown: Tap Another Wanted Poster To Mark Targets For That Outlaw Too; They All Fire Together');
    $('#deFire').disabled = !deadEye.marks.length;
    hud.refresh(); return;
  }
  if (game.tgt === e && shotParts(game.sel, e).p && game.sel.ap > 0) { act('shoot'); return; }
  game.tgt = e; game.useRico = false; focusOn(game.sel, e); hud.refresh();
}
// Flip a table (1 action): he shoves it over away from him, top facing the room, and it becomes full cover on its own
// tile. Three hits shoot it through, like half cover.
async function flipTable(u, p) {
  const c = p.box.getCenter(new THREE.Vector3()); p.tile = [clamp(ti(c.x), 0, NX - 1), clamp(tj(c.z), 0, NZ - 1)];
  let dx = c.x - u.g.position.x, dz = c.z - u.g.position.z;
  if (Math.abs(dx) > Math.abs(dz)) { dx = Math.sign(dx); dz = 0; } else { dz = Math.sign(dz) || 1; dx = 0; }
  u.faceTo = Math.atan2(dx, dz); play(u, CLIP.throw, { loop: false, speed: 1.4 });
  await wait(450);
  const g = p.g; g.traverse(o => { o.matrixAutoUpdate = true; });
  const q0 = g.quaternion.clone(), x0 = g.position.x, z0 = g.position.z, ax = new THREE.Vector3(dz, 0, -dx), q = new THREE.Quaternion();
  const tx0 = tx(p.tile[0]), tz0 = tz(p.tile[1]);
  // where it lands: tipped on its side about its base, the top swings out a table-height, so work out where the toppled
  // table's middle ends up and set it down with that middle on its own tile, just 0.2 m toward the side it shields
  // (Jacob: it "flipped to the next tile"; it used to slide 0.45 m and then swing the top out past the tile edge)
  q.setFromAxisAngle(ax, Math.PI / 2); g.quaternion.copy(q).multiply(q0); g.updateMatrixWorld(true);
  const cEnd = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()).sub(g.position);
  g.quaternion.copy(q0); g.updateMatrixWorld(true);
  const ex = tx0 + dx * 0.2 - cEnd.x, ez = tz0 + dz * 0.2 - cEnd.z;
  sfx('wood', 0.9, 0.8);
  await new Promise(r => tweens.push({ t0: clock, dur: 0.42, f: k => { const e = k * k; q.setFromAxisAngle(ax, e * Math.PI / 2); g.quaternion.copy(q).multiply(q0);
    g.position.x = x0 + (ex - x0) * e; g.position.z = z0 + (ez - z0) * e; g.position.y = Math.sin(k * Math.PI) * 0.12; }, r }));
  g.position.y = 0; g.updateMatrixWorld(true); p.box.setFromObject(g);
  p.flipped = true; p.hits = 0; p.o = { ...p.o, cover: 'full' };
  dustFx(new THREE.Vector3(tx0 + dx * 0.35, 0, tz0 + dz * 0.35)); shakeA = Math.max(shakeA, 0.25);
  rebuildGrid(); logLine(`${nm(u)} Flips A Table`, 'o'); floatText(u, 'Table Flipped · Full Cover', '#f2c66d');
  tip('flip', 'A Flipped Table Is Full Cover On Its Tile, Until Three Shots Break It');
  setIdle(u); for (const o of units) if (o.alive && o !== u) setIdle(o);
}
function flipFor(u) {   // an upright table he can reach to tip over
  let best = null, bd = 9;
  for (const p of props) if (p.alive && p.o.flip && !p.flipped) {
    const c = p.box.getCenter(_fv), d = Math.max(Math.abs(ti(c.x) - u.i), Math.abs(tj(c.z) - u.j));
    if (d <= 1 && d < bd) { bd = d; best = p; }
  }
  return best;
}
const _fv = new THREE.Vector3();
function objectiveAction(u) {
  if (!u || !doorTile || !u.alive) return null;
  const near = Math.max(Math.abs(u.i - doorTile[0]), Math.abs(u.j - doorTile[1])) <= 1;
  if (SAL) {
    if (game.vault === 2 && near) return { label: 'Grab The Pot', id: 'loot' };
    const h = horseTile();
    if (game.vault >= 3 && game.potBy === u && Math.max(Math.abs(u.i - h[0]), Math.abs(u.j - h[1])) <= 1) return { label: 'Walk Out', id: 'ride' };
    const t = flipFor(u); if (t) return { label: 'Flip Table', id: 'flip', p: t };
    return null;
  }
  if (game.vault === 0 && near) return { label: 'Plant Charge', id: 'plant' };
  if (game.vault === 2 && near) return { label: 'Grab The Money', id: 'loot' };
  const h = horseTile();
  if (game.vault >= 3 && h && Math.max(Math.abs(u.i - h[0]), Math.abs(u.j - h[1])) <= 1) return { label: 'Ride Out', id: 'ride' };
  return null;
}
async function act(what) {
  const u = game.sel; if (!u || !u.alive || game.side !== 'o' || game.busy || game.over) return;
  if (what === 'deadeye') { toggleDeadEye(); return; }
  if (u.ap <= 0) return;
  if (what === 'dynamite') {
    if (game.mode === 'dynamite' && preview && preview.blast) { throwNow(); return; }
    game.mode = game.mode === 'dynamite' ? 'move' : 'dynamite'; preview = null; hud.refresh();
    if (game.mode === 'dynamite') $('#selRole').textContent = pad.active ? `Aim The Cursor, Press ${padG('A')} · ${DYN_RANGE} Tiles` : `Tap A Spot Or A Lawman · ${DYN_RANGE} Tiles`;
    return;
  }
  game.busy = true; preview = null; game.mode = 'move'; hud.refresh();
  try {
    if (what === 'shoot' && game.tgt && shotParts(u, game.tgt).p && u.ammo > 0) {
      u.hunker = false;
      const rico = ricoOn(u, game.tgt); game.useRico = false;
      const killed = await shoot(u, game.tgt, 0, { rico });
      u.ap = 0;
      if (killed) { u.ap = 1; floatText(u, 'Bravado · +1 Action', '#f2c66d'); }
      if (!game.tgt || !shootable(game.tgt)) game.tgt = bestTarget(u);
    } else if (what === 'fan' && game.tgt && hitChance(u, game.tgt) && u.ammo >= 2) {
      u.hunker = false;
      const fan = u.gun === 'revolver';
      tip(fan ? 'fan' : 'both', fan ? 'Fan The Hammer: Every Round Left, Fast, Each At −15 Aim (Shown On The Button). Uses Your Turn.' : 'Both Barrels: One Big Blast (+3 Damage, Bigger Knock-Back). Uses Both Shells And Your Turn.');
      const killed = await shoot(u, game.tgt, 0, fan ? { fan: true } : { both: true });
      u.ap = 0;
      if (killed) { u.ap = 1; floatText(u, 'Bravado · +1 Action', '#f2c66d'); }
      if (!game.tgt || !shootable(game.tgt)) game.tgt = bestTarget(u);
    } else if (what === 'overwatch') { u.ow = true; u.ap = 0; setIdle(u); logLine(`${nm(u)} Readies A Quick Draw`, 'o'); floatText(u, 'Quick Draw Ready', '#f2c66d'); tip('quickdraw', 'Quick Draw: He Fires First, With No Penalty, At The First Lawman Who Moves In Sight'); }
    else if (what === 'reload') { u.ap--; logLine(`${nm(u)} Reloads`, 'o'); play(u, hasCover(u.i, u.j) ? u.C.creload : u.C.reload, { loop: false }); reloadSfx(u); await wait(1600); u.ammo = GUN[u.gun].ammo; setIdle(u); }
    else if (what === 'hunker') { u.hunker = true; u.ap = 0; logLine(`${nm(u)} Hunkers Down`, 'o'); floatText(u, 'Hunkered Down', '#9cc8ff'); }
    else if (what === 'objective') {
      const o = objectiveAction(u);
      if (o && o.id === 'plant') { u.ap--; u.faceTo = Math.PI; play(u, CLIP.throw, { loop: false }); await wait(1400); game.vault = 1; floatText(u, 'Charge Lit · Blows Next Turn', '#ffb070'); logLine(`${nm(u)} Plants The Charge`, 'o'); setIdle(u); }
      else if (o && o.id === 'flip') { u.ap--; await flipTable(u, o.p); }
      else if (o && o.id === 'loot' && SAL) { u.ap--; game.vault = 3; game.loot += 1800; game.potBy = u; floatText(u, '+$1,800', '#9fe28a'); logLine(`${nm(u)} Takes The Pot (+$1,800)`, 'o'); sfx('paper', 0.8); tip('walkout', 'Pot In Hand: Get Him To The Front Doors To Walk Out, Or Clear The Room. If He Goes Down, The Pot Drops'); }
      else if (o && o.id === 'ride' && SAL) { u.ap = 0; logLine(`${nm(u)} Walks Out With The Pot`, 'o'); floatText(u, 'Walking Out', '#9fe28a'); sfx('wood', 0.5); await wait(900); game.busy = false; finish(true); return; }
      else if (o && o.id === 'loot') { u.ap--; game.vault = 3; game.loot += 2350; floatText(u, '+$2,350', '#9fe28a'); logLine(`${nm(u)} Grabs The Money (+$2,350)`, 'o'); sfx('paper', 0.8); tip('rideout', 'Money In Hand: Get Any Outlaw To The Horses To Ride Out, Or Clear The Street'); }
      else if (o && o.id === 'ride') { u.ap = 0; logLine(`${nm(u)} Rides Out With The Money`, 'o'); sfx('horse', 0.8); floatText(u, 'Riding Out', '#9fe28a');
        // a low shot of him at the horses: the first of eight angles round him that nothing blocks
        // from the street side, so we see his face with the horse behind him
        const p = u.g.position, lk = new THREE.Vector3(p.x + (-14 - p.x) * 0.3, 1.15, p.z + (9.5 - p.z) * 0.3), base = Math.PI - 0.45;
        for (let n = 0; n < 8; n++) { const a = base + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * 0.45, d = 4.2;
          if (beatCam('ride', { pos: new THREE.Vector3(lk.x + Math.sin(a) * d, 1.5, lk.z + Math.cos(a) * d), look: lk.clone(), dolly: new THREE.Vector3(Math.sin(a) * -0.8, 0.1, Math.cos(a) * -0.8), dur: 2, fov: 44, noLift: true })) break; }
        await holdBeat('ride', 1300); endBeat('ride'); game.busy = false; finish(true); return; }
    }
  } finally { game.busy = false; }
  await afterAction();
}
async function afterAction() {
  await checkSurrender();
  if (await checkEnd()) return;
  hud.refresh();
  const s = game.sel;
  if (game.side === 'o' && (!s || !s.alive || s.ap === 0)) {
    const nx = alive('o').find(o => o.ap > 0);
    if (nx) select(nx); else if (!game.auto) await endPlayerTurn();
  }
}
function toggleDeadEye() {
  if (deadEye.on) { deadEye.on = false; deadEye.marks = []; document.body.classList.remove('deadeye'); $('#dePanel').classList.remove('on'); hud.refresh(); return; }
  if (deadEye.meter < 100 || !game.sel || game.sel.ap <= 0) return;
  deadEye.on = true; deadEye.marks = []; deadEye.by.clear(); document.body.classList.add('deadeye'); $('#dePanel').classList.add('on');
  $('#deHint').textContent = pad.active ? `Stick To Look · ${padG('LB')} Next Lawman · ${padG('A')} Mark Up To 3` : TOUCH ? 'Drag, Pinch, Twist To Look · Tap Up To 3 Lawmen' :'Drag To Look · Click Or Tab Up To 3 Lawmen · Enter Fires'; $('#deFire').disabled = true; hud.refresh();
}
async function deadEyeFire() {
  if (!deadEye.on || !deadEye.marks.length || game.busy) return;
  game.busy = true; deadEye.firing = true; deadEye.meter = 0; $('#dePanel').classList.remove('on'); hud.refresh();
  const used = new Set();
  for (const t of deadEye.marks.slice()) { const u = deadEye.by.get(t) || game.sel; if (t.alive && u.alive) { used.add(u); if (u.ammo === 0) u.ammo = 1; await shoot(u, t); } }
  deadEye.firing = false; deadEye.on = false; deadEye.marks = []; deadEye.by.clear(); document.body.classList.remove('deadeye');
  for (const u of used) u.ap = 0;
  if (game.draw) { game.draw = false; for (const u of alive('o')) u.ap = 0; }   // the draw is the whole opening volley: then they answer
  game.busy = false; await afterAction();
}
$('#deFire').onclick = deadEyeFire;
$('#deCancel').onclick = () => { game.draw = false; toggleDeadEye(); };

function aimDynamite(u, i, j) {
  if (Math.hypot(i - u.i, j - u.j) > DYN_RANGE) { $('#selRole').textContent = `Too Far · Dynamite Reaches ${DYN_RANGE} Tiles`; flashHint(); return; }
  if (preview && preview.blast && Math.max(Math.abs(preview.blast[0] - i), Math.abs(preview.blast[1] - j)) <= 1) { throwNow(); return; }
  preview = { blast: [i, j] }; drawTiles(); hud.refresh();
  const caught = units.filter(o => o.alive && Math.hypot(o.g.position.x - tx(i), o.g.position.z - tz(j)) < 2.4 * TS);
  const law = caught.filter(o => o.side === 'l').length, own = caught.filter(o => o.side === 'o').length;
  $('#selRole').textContent = `${law ? `Hits ${law} Lawm${law > 1 ? 'en' : 'an'}` : 'No Lawmen In Range'}${own ? ` · ${own} Of Yours Too!` : ''} · ${pad.active ? `${padG('A')} Again Or ${padG('X')} To Throw` : 'Tap Again Or Press Throw'}`;
  $('#selRole').classList.toggle('bad', !law || own > 0);
  tip('arc', 'The Arc Shows Where The Dynamite Lands; Everyone In The Ring Is Hit');
}
function throwNow() {
  const u = game.sel; if (!u || !preview || !preview.blast || game.busy) return;
  const [i, j] = preview.blast;
  game.mode = 'move'; preview = null; game.busy = true; hud.refresh();
  throwDynamite(u, i, j).then(() => { game.busy = false; afterAction(); });
}
function flashHint() { const e = $('#selRole'); e.classList.remove('warn'); void e.offsetWidth; e.classList.add('warn'); }
function tapGround(x, y) {
  const u = game.sel; if (game.side !== 'o' || game.busy || !u || !u.alive || u.ap <= 0) return;
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  const hit = ray.intersectObject(ground)[0]; if (!hit) return;
  const i = ti(hit.point.x), j = tj(hit.point.z); if (!inGrid(i, j)) return;
  if (game.mode === 'dynamite') { aimDynamite(u, i, j); return; }
  if (!curReach || !isFinite(curReach.dist[K(i, j)]) || (i === u.i && j === u.j)) return;
  if (preview && preview.dest && preview.dest[0] === i && preview.dest[1] === j) { commitMove(u, i, j); return; }
  showMovePreview(u, i, j);
}
// The move itself (second tap): one action inside his move, both for a dash; leaving the tile ends Hunker and Overwatch
function commitMove(u, i, j) {
  const path = pathTo(curReach, i, j), cost = curReach.dist[K(i, j)];
  preview = null; game.busy = true; u.hunker = false; u.ow = false;
  u.ap -= cost > (u.move || 6) ? 2 : 1; hud.refresh();
  logLine(`${nm(u)} ${cost > (u.move || 6) ? 'Dashes' : 'Moves'}${cvTxt(i, j)}`, u.side);
  return moveUnit(u, path).then(() => { game.busy = false; if (!game.tgt || !shootable(game.tgt) || !hitChance(u, game.tgt)) game.tgt = bestTarget(u); return afterAction(); });
}
function showMovePreview(u, i, j) {
  preview = { path: pathTo(curReach, i, j), dest: [i, j] };
  drawTiles();
  const c = hasCover(i, j), dash = curReach.dist[K(i, j)] > (u.move || 6);
  // what the lawmen will have on him from there
  let flank = 0; for (const e of enemiesOf(u)) if (los(tx(i), tz(j), e.g.position.x, e.g.position.z) && coverAt(i, j, e.g.position.x, e.g.position.z) === 0) flank++;
  $('#selRole').textContent = `${dash ? 'Dash · Both Actions' : 'Move · 1 Action'} · ${c === 2 ? 'Full Cover' : c ? 'Half Cover' : 'No Cover'}${flank ? ` · Open To ${flank}` : ''} · ${pad.active ? 'Press ' + padG('A') + ' To Go' : TOUCH ? 'Tap Again To Go' : 'Click To Go'}`;
  $('#selRole').classList.toggle('bad', !c || flank > 0);
}

// =====================================================================
// Turns and the Lawmen AI
// =====================================================================
async function endPlayerTurn() {
  if (game.side !== 'o' || game.over) return;
  if (deadEye.on) toggleDeadEye();
  game.side = 'l'; preview = null; game.mode = 'move';
  for (const u of alive('o')) u.rattled = false;
  for (const u of alive('l')) { u.ap = 2; u.hunker = false; u.ow = false; }
  logLine(`Round ${game.round} · Lawmen`, 'h');
  if (!game.alarm && game.round >= 2) raiseAlarm('Word Reaches The Sheriff');
  hud.refresh(); banner('Lawmen Turn', game.alarm ? 'The law returns fire' : 'They haven\'t seen you yet', 'law');
  await wait(950);
  await enemyTurn();
}
async function startPlayerTurn() {
  game.round++; game.side = 'o'; logLine(`Round ${game.round} · Outlaws`, 'h');
  game.busy = true;   // the round's camera beats play out first (a tap skips them)
  for (const u of alive('l')) u.rattled = false;
  for (const u of alive('o')) { u.ap = 2; u.hunker = false; }
  await roundBeat();
  if (game.vault === 1) {
    const dx = tx(doorTile[0]), dz = tz(doorTile[1]);
    focus.target.set(dx, 0.6, dz + 1);
    beatCam('vault', { pos: new THREE.Vector3(dx + 4.5, 1.7, dz + 7.5), look: new THREE.Vector3(dx, 1.6, dz - 0.8), dolly: new THREE.Vector3(-0.9, -0.2, -1.0), dur: 3, fov: 46 });
    banner('The Vault Blows', 'Grab the money'); logLine('The Vault Blows');
    await wait(900);
    await explode(new THREE.Vector3(dx, 0.3, dz - 1.0), 1.6, 3, 'o');   // the gang set it: they're clear of it (Jacob)
    await holdBeat('vault', 300); endBeat('vault');
    game.vault = 2;
    await reinforcements();
  }
  await posse();
  for (const u of alive('o')) u.ow = false;
  await checkSurrender();
  game.busy = false;
  if (await checkEnd()) return;
  banner('Outlaw Turn', game.posseAt - game.round === 1 ? `Round ${game.round} · ${RIDERS}` : `Round ${game.round}`);
  select(alive('o').find(o => o.ap > 0));
  if (game.auto) autoOutlaws();
}
async function reinforcements() {
  if (game.reinf) return; game.reinf = true;
  banner('Pinkertons Ride In', 'Hold the street', 'law'); logLine(`Pinkertons Ride In: ${REINF.map(d => d.name).join(', ')}`, 'l');
  sfx('horse', 0.8);
  const men = []; for (const d of REINF) men.push(await makeUnit(d));
  ridersBeat(men, 1);
  await Promise.all(men.map((u, k) => rideIn(u, 9, k === men.length - 1)));
  await holdBeat('riders', 400); endBeat('riders');
  hud.refresh();
}
// A man comes in at a run from off the edge of town (dx: where he starts, metres along x from his tile)
async function rideIn(u, dx, follow = false) {
  hud.addTag(u); u.ap = 0;
  const ex = u.g.position.x, sx = ex + dx, ry = dx > 0 ? -Math.PI / 2 : Math.PI / 2;
  u.g.position.x = sx; u.faceTo = ry; u.g.rotation.y = ry;
  play(u, u.C.run);
  await new Promise(r => tweens.push({ t0: clock, dur: 2.0, f: k => { u.g.position.x = sx + (ex - sx) * k; if (follow) focus.target.set(u.g.position.x - dx * 0.25, 0.6, u.g.position.z + 1.5); }, r }));
  setIdle(u);
}
// Round pressure: the town keeps sending men. From round 4, every 3 rounds two riders come in at the law end of the
// street, from the east road and the west road in turn (none while 6 lawmen are already up). The turn bar counts them
// down, so creeping forward on Overwatch has a price; the horses give the gang a way out once the money is in hand.
const POSSE_EVERY = 3, POSSE_CAP = 6, RIDERS = SAL ? 'More Men Next Round' : 'Riders Next Round';
const POSSE = [['deputy', 'Deputy', 'revolver', 5, 64, 1.8], ['pinkerton', 'Agent', 'lever_rifle', 6, 68, 1.83]];
const POSSE_NAMES = ['Hollis', 'Rourke', 'Briggs', 'Dunn', 'Pratt', 'Kell', 'Marsh', 'Tate', 'Wade', 'Cobb', 'Rusk', 'Lyle'];
async function posse() {
  if (game.round < game.posseAt || game.over) return;
  game.posseAt = game.round + POSSE_EVERY;
  if (alive('l').length >= POSSE_CAP) return;
  const east = SAL || game.posseWave++ % 2 === 0, x = SAL ? tx(13) : east ? 21.6 : -19.2;
  raiseAlarm('The Posse Rides In');
  if (SAL) banner('The Back Door Bangs Open', 'The marshal\'s men pile in', 'law'); else banner('Posse Rides In', east ? 'From the east road' : 'From the west road', 'law');
  sfx(SAL ? 'wood' : 'horse', 0.8);
  const men = [];
  for (const [k, z] of SAL ? [[0, tz(2)], [1, tz(3)]] : [[0, -6.2], [1, -2.8]]) {
    const [file, title, gun, hp, aim, h] = POSSE[k], n = game.posseN++;
    men.push(await makeUnit({ id: 'posse' + n, file, side: 'l', name: `${title} ${POSSE_NAMES[n % POSSE_NAMES.length]}`, h, x, z, gun, hp, aim }));
  }
  logLine(`${SAL ? 'Through The Back Door' : 'Posse Rides In'}: ${men.map(nm).join(', ')}`, 'l');
  ridersBeat(men, east ? 1 : -1);
  await Promise.all(men.map((u, k) => rideIn(u, east ? 9 : -9, k === 1)));
  await holdBeat('riders', 500); endBeat('riders');
  hud.refresh();
}
// The gang's horses on their own side of the street: the nearest open tile beside the horse at the rail
let horseT = null;
function horseTile() {
  if (SAL) return [0, 6];   // the front doors
  if (horseT) return horseT;
  const hi = clamp(ti(-14), 0, NX - 1), hj = clamp(tj(9.5) - 1, 0, NZ - 1);   // beside the horse, on the street side
  for (let r = 0; r < 4 && !horseT; r++) for (let a = -r; a <= r && !horseT; a++) for (let b = -r; b <= r && !horseT; b++) { const i = hi + a, j = hj + b; if (inGrid(i, j) && !blocked[K(i, j)]) horseT = [i, j]; }
  return horseT;
}
function scoreTile(u, i, j, foes) {
  let s = 0; const x = tx(i), z = tz(j);
  for (const f of foes) {
    const c = coverAt(i, j, f.g.position.x, f.g.position.z); s += c === 2 ? 14 : c === 1 ? 7 : -10;
    const d = Math.hypot(f.g.position.x - x, f.g.position.z - z) / TS;
    if (d < 3) s -= 6; if (d > 12) s -= (d - 12) * 1.5;
  }
  let shot = 0; for (const f of foes) if (los(x, z, f.g.position.x, f.g.position.z)) {
    const fc = coverAt(f.i, f.j, x, z); shot = Math.max(shot, fc === 0 ? 30 : fc === 1 ? 14 : 4);
  }
  return s / Math.max(1, foes.length) + shot + rnd(0, 3);
}
function bestShot(u) { let b = null, bp = 0; for (const f of enemiesOf(u)) { const p = hitChance(u, f); if (p > bp) { bp = p; b = f; } } return [b, bp]; }
async function aiUnit(u) {
  const foes = enemiesOf(u); if (!foes.length || !u.alive) return;
  focusOn(u); await wait(380);
  let [t, p] = bestShot(u);
  if (u.ap > 0 && (p < 45 || hasCover(u.i, u.j) === 0)) {
    const r = reach(u, u.move || 6); let bi = u.i, bj = u.j, bs = scoreTile(u, u.i, u.j, foes) + 4;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { if (!isFinite(r.dist[K(i, j)])) continue; const s = scoreTile(u, i, j, foes); if (s > bs) { bs = s; bi = i; bj = j; } }
    if (bi !== u.i || bj !== u.j) { u.ap--; logLine(`${nm(u)} Moves${cvTxt(bi, bj)}`, 'l'); await moveUnit(u, pathTo(r, bi, bj)); if (!u.alive) return; }
    [t, p] = bestShot(u);
  }
  if (!u.alive) return;
  if (u.ammo === 0 && u.ap > 0) { u.ap--; logLine(`${nm(u)} Reloads`, 'l'); play(u, u.C.reload, { loop: false }); reloadSfx(u); await wait(1500); u.ammo = GUN[u.gun].ammo; setIdle(u); }
  if (u.ap > 0 && t && p >= 20 && u.ammo > 0) { await shoot(u, t); u.ap = 0; }
  else if (u.ap > 0) { u.ow = true; u.ap = 0; setIdle(u); floatText(u, 'Quick Draw', '#ff9c7a'); logLine(`${nm(u)} Readies A Quick Draw`, 'l'); }
  hud.refresh(); await wait(160);
}
async function enemyTurn() {
  if (!game.alarm) { logLine('The Law Keeps Watch, Unaware', 'l'); for (const u of alive('l')) u.ap = 0; await wait(600); await startPlayerTurn(); return; }
  for (const u of alive('l')) { if (game.over) return; await aiUnit(u); if (await checkEnd()) return; }
  await wait(300);
  await startPlayerTurn();
}
// Showcase / attract mode: the outlaws play themselves
async function autoOutlaws() {
  await wait(700);
  while (game.side === 'o' && !game.over) {
    const u = alive('o').find(o => o.ap > 0); if (!u) { await endPlayerTurn(); return; }
    select(u); await wait(450);
    const o = objectiveAction(u);
    if (o && (o.id !== 'flip' || !hasCover(u.i, u.j))) { await act('objective'); continue; }   // a table only when he's in the open
    const [t, p] = bestShot(u);
    if (p >= 55 && u.ammo > 0) { game.tgt = t; await act('shoot'); continue; }
    if (u.ammo === 0) { await act('reload'); continue; }
    const r = reach(u, u.move || 6); let bi = u.i, bj = u.j, bs = -1e9;
    const goal = game.vault >= 3 ? horseTile() : doorTile;
    const runner = game.vault !== 1 && goal && (SAL && game.potBy ? u === game.potBy : u.id === (alive('o').find(o => o.id === 'kid') ? 'kid' : alive('o')[0].id));
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      if (!isFinite(r.dist[K(i, j)])) continue;
      let s = scoreTile(u, i, j, enemiesOf(u));
      if (runner) s -= Math.hypot(i - goal[0], j - goal[1]) * 5;
      if (s > bs) { bs = s; bi = i; bj = j; }
    }
    if ((bi !== u.i || bj !== u.j) && u.ap > 0) {
      game.busy = true; u.ap--; hud.refresh(); logLine(`${nm(u)} Moves${cvTxt(bi, bj)}`, 'o'); await moveUnit(u, pathTo(r, bi, bj)); game.busy = false;
      if (await checkEnd()) return; continue;
    }
    if (t && p > 0 && u.ammo > 0) { game.tgt = t; await act('shoot'); } else await act('overwatch');
  }
}
async function checkEnd() {
  if (game.over) return true;
  if (SAL && game.vault === 0) { const b = units.find(u => u.boss); if (b && !b.alive) { game.vault = 2; logLine('The Marshal Is Down · The Pot Is Open', 'o'); banner('The Marshal Is Down', 'Grab the pot'); tip('pot', 'The Pot Is On The Card Table: Get Next To It And Grab It'); hud.refresh(); } }
  if (!alive('o').length) { finish(false); return true; }
  if (!alive('l').length && game.vault >= 3) { finish(true); return true; }
  return false;
}
// The job's over: a slow high circle round whoever holds the street (the gang if they won, the law if not), and the
// end card comes up over it (Jacob: "The round ended, no sweeping camera cinematic to show completion")
function finaleBeat(won) {
  const us = units.filter(u => u.alive && u.side === (won ? 'o' : 'l')); const who = us.length ? us : units.filter(u => u.alive);
  if (!who.length) return false;
  const c = new THREE.Vector3(); for (const u of who) c.add(u.g.position); c.divideScalar(who.length); c.y = 0.9;
  const span = Math.max(...who.map(u => Math.hypot(u.g.position.x - c.x, u.g.position.z - c.z))), r = clamp(span * 0.8 + 6, 8, 15);
  return [0.6, -0.6, 0, 1.2, -1.2, Math.PI].some(yaw => beatCam('finale', { pos: new THREE.Vector3(c.x + Math.sin(yaw) * r, clamp(r * 0.55, 5, 9), c.z + Math.cos(yaw) * r), look: c.clone(),
    dur: 60, fov: 46, loose: true, orbit: 0.11 }));
}
function finish(won) {
  const swept = finaleBeat(won);
  game.over = true; game.side = 'x'; hud.refresh();
  const wounded = units.filter(u => u.side === 'o' && !u.alive);
  const lawDown = units.filter(u => u.side === 'l' && !u.alive && !u.surrendered).length;
  const loot = SAL ? [['The Pot', '$' + game.loot.toLocaleString()], ['Marshal\'s Badge', 'Trophy'], ['Marked Deck', 'Card Tricks'], ['Bottle Of Rye', 'Steadies The Hand']] : [['Banknotes', '$' + game.loot.toLocaleString()], ['Gold Pocket Watch', '$120'], ['Schofield Revolver', '+8 Aim'], ['Box Of .44 Rounds', 'Ammo']];
  $('#endT').textContent = won ? (SAL ? 'Pot Taken' : 'Job Done') : 'Run Out Of Town';
  $('#endS').textContent = SAL ? (won ? 'The Gilded Spur\'s pot is yours, and the marshal won\'t deal again.' : 'The marshal\'s men hold the Gilded Spur. The gang limps back to camp.') : won ? 'The Dry Creek bank is cleaned out.' : 'The law holds Dry Creek. The gang scatters back to camp.';
  $('#endBody').innerHTML =
    `<div class="col"><h4>Report</h4><p>${SAL ? 'Marshal\'s Men Down' : 'Lawmen Down'} <b>${lawDown}</b></p>${units.some(u => u.surrendered) ? `<p>Surrendered <b>${units.filter(u => u.surrendered).length}</b></p>` : ''}<p>Rounds <b>${game.round}</b></p>` +
    (wounded.length ? wounded.map(w => `<p class="w">${w.name} <b>Wounded · Sits Out 2 Jobs</b></p>`).join('') : '<p>No Outlaws Hurt <b>✓</b></p>') + '</div>' +
    (won ? `<div class="col"><h4>Loot</h4>${loot.map(l => `<p>${l[0]} <b>${l[1]}</b></p>`).join('')}</div>` : '');
  setTimeout(() => $('#end').classList.add('on'), swept ? 3400 : 900);
  if (SHOWCASE) setTimeout(() => location.reload(), 9000);
}
$('#again').onclick = () => location.reload();

// =====================================================================
// Camera
// =====================================================================
const cam = { yaw: 0, pitch: 0, t: 0, intro: 1, zoom: 0, pan: new THREE.Vector3() };
let camOverride = null, camBlend = 0, camFollow = null, camChase = 0, chaseK = 0, slowT = 0, slowK = 1, slowAge = 0, realDt = 1 / 60;
const _cp = new THREE.Vector3(), _cl = new THREE.Vector3(), _ml = new THREE.Vector3(), _camP = new THREE.Vector3();
// Shot cameras: a different angle each time so it never looks the same. Big moments (kills, Dead Eye) get the
// close over-the-shoulder push-in; ordinary shots get a wider side or low angle that keeps both men in frame.
// A camera spot is usable if it isn't inside a building or prop and can see what it looks at
const _ray = new THREE.Ray(), _hit = new THREE.Vector3();
function camClear(pos, look, loose = false) {   // loose: only check the camera isn't inside anything (high wide shots)
  const len = pos.distanceTo(look); _ray.origin.copy(pos); _ray.direction.copy(look).sub(pos).normalize();
  for (const p of props) {
    if (!p.alive || !p.g.visible) continue;
    const b = p.box;
    if (pos.x > b.min.x - 0.4 && pos.x < b.max.x + 0.4 && pos.z > b.min.z - 0.4 && pos.z < b.max.z + 0.4 && pos.y < b.max.y + 0.3) return false;
    if (!loose && _ray.intersectBox(b, _hit) && _ray.origin.distanceTo(_hit) < len - 1.2) return false;
  }
  return true;
}
function setShotCam(o) {
  // try the asked side, then the other side, then pulled back and higher, so the camera never ends up in a wall
  const end = o.pos.clone().add(o.dolly);
  if (camClear(o.pos, o.look, o.loose) && camClear(end, o.look, o.loose)) {
    if (!cam.ovP || (cam.bk || 0) < 0.02) cam.ovFresh = true;
    else cam.tr = { t: 0, p: cam.ovP.clone(), l: cam.ovLook.clone(), fov: cam.ovFov, arc: Math.min(1.2, cam.ovP.distanceTo(o.pos) * 0.12) };
    camOverride = o; return true;
  }
  return false;
}
function shotCam(a, t, big) {
  for (let n = 0; n < 6; n++) if (shotCamTry(a, t, big, n)) { document.body.classList.add('cine'); return; }
  // nothing clear: a high wide angle over the exchange
  const mx = (a.g.position.x + t.g.position.x) / 2, mz = (a.g.position.z + t.g.position.z) / 2;
  camOverride = { pos: new THREE.Vector3(mx + 2, 9, mz + 9), look: new THREE.Vector3(mx, 1, mz), dolly: new THREE.Vector3(0, -1.2, -1.2), t0: clock, dur: 1.6, fov: 48 };
  document.body.classList.add('cine');
}
function shotCamTry(a, t, big, attempt) {
  const ax = a.g.position.x, az = a.g.position.z, dx = t.g.position.x - ax, dz = t.g.position.z - az, d = Math.hypot(dx, dz) || 1;
  const fx = dx / d, fz = dz / d, rx = -fz, rz = fx;   // forward and right
  const side = (attempt % 2 ? -1 : 1) * (shotCam.side = attempt ? shotCam.side : (Math.random() < 0.5 ? 1 : -1));
  const kind = attempt >= 4 ? 0 : big ? (attempt >= 2 ? 1 : 0) : (shotCam.kind = attempt ? shotCam.kind : (Math.random() * 3) | 0);
  if (kind === 0) {        // over the shoulder, pushing in
    camOverride = { pos: new THREE.Vector3(ax - fx * 3.2 + rx * 1.1 * side, a.h * 1.25 + 0.45, az - fz * 3.2 + rz * 1.1 * side), look: new THREE.Vector3(ax + dx * 0.7, 0.95, az + dz * 0.7), dolly: new THREE.Vector3(fx * 1.1, -0.15, fz * 1.1), t0: clock, dur: 2.4, fov: 46 };
  } else if (kind === 1) { // side-on profile of the exchange, low, both in frame
    const mx = ax + dx * 0.5, mz = az + dz * 0.5, back = clamp(d * 0.55, 5, 11);
    camOverride = { pos: new THREE.Vector3(mx + rx * back * side, 1.5, mz + rz * back * side), look: new THREE.Vector3(mx, 1.0, mz), dolly: new THREE.Vector3(fx * 0.8, 0.1, fz * 0.8), t0: clock, dur: 2.4, fov: 52 };
  } else {                 // low hero angle at the shooter's hip, looking up past him at the target
    camOverride = { pos: new THREE.Vector3(ax + fx * 1.4 + rx * 1.6 * side, 0.55, az + fz * 1.4 + rz * 1.6 * side), look: new THREE.Vector3(ax + dx * 0.35, 1.5, az + dz * 0.35), dolly: new THREE.Vector3(-rx * 0.5 * side, 0.15, -rz * 0.5 * side), t0: clock, dur: 2.4, fov: 50 };
  }
  if (attempt >= 4) { camOverride.pos.addScaledVector(new THREE.Vector3(-fx, 0, -fz), 2).y += 2.5; }
  const o = camOverride; camOverride = null; o.cut = true;   // action cameras cut in and out (Fallout 4), never glide
  if (setShotCam(o)) { cam.ovFresh = true; cam.tr = null; return true; }
  return false;
}
// Special attacks (Jacob: "slow down the action shots on the special attacks to get all the shots clearly out and the
// camera on the target properly"): once the gun is up, cut to the target, close and from the shooter's side, so the
// shots come at him through the frame and every hit lands on screen (shot, reverse shot: Hard West 2, Zero Company)
function targetCam(a, t) {
  const dx = t.g.position.x - a.g.position.x, dz = t.g.position.z - a.g.position.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, rx = -fz, rz = fx;
  const look = new THREE.Vector3(t.g.position.x, t.h * 0.6, t.g.position.z), s0 = Math.random() < 0.5 ? 1 : -1;
  // from the shooter's side first; if his cover hides him from there, side-on; last, a high close angle over him
  for (const [sd, back, side, h, loose] of [[s0, 2.5, 2.0, 1.35], [-s0, 2.5, 2.0, 1.35], [s0, 3.4, 2.6, 2.0], [-s0, 3.4, 2.6, 2.0], [s0, 0.6, 3.2, 1.6], [-s0, 0.6, 3.2, 1.6],
    [s0, 2.2, 2.2, 3.4, true], [-s0, 2.2, 2.2, 3.4, true]]) {
    const pos = new THREE.Vector3(t.g.position.x - fx * Math.min(back, d * 0.6) + rx * side * sd, h, t.g.position.z - fz * Math.min(back, d * 0.6) + rz * side * sd);
    if (setShotCam({ pos, look, dolly: new THREE.Vector3(fx * 0.35, -0.1, fz * 0.35), t0: clock, dur: 4, fov: 40, track: t, beat: 'target', loose, cut: true })) {
      cam.ovFresh = true; cam.tr = null; document.body.classList.add('cine'); return true; }
  }
  return false;
}
// Kill cam, after Fallout 4's VATS kill cam (measured from recordings: a hard cut to one still framing of the victim, about
// 2.5 s, slow motion only on the killing shot, a hard cut back). Earlier notes: (Jacob: "we need a better kill cam"): already close on him from a special attack, stay on him and start a
// slow circle as he goes down; otherwise swing in low and close (no cut) and circle him as he falls (Hard West 2, RDR2).
// Either way time drops to a crawl for the hit and the fall, and the body stays in frame
function killCam(a, t) {
  if (onBeat('target') && camOverride.track === t) {
    const o = camOverride; o.orbit = (Math.random() < 0.5 ? 1 : -1) * 0.24; o.orbit0 = clock; o.dur = Math.max(o.dur, clock - o.t0 + 2.5);
    o.orbit = 0; o.beat = 'kill'; if (a.side === 'o') slowmo(0.4, 1.8); return;
  }
  const dx = t.g.position.x - a.g.position.x, dz = t.g.position.z - a.g.position.z, d = Math.hypot(dx, dz) || 1;
  const fx = dx / d, fz = dz / d, side = Math.random() < 0.5 ? 1 : -1;
  const look = new THREE.Vector3(t.g.position.x + fx * 0.6, 0.75, t.g.position.z + fz * 0.6);
  let ok = false;
  for (const [sd, back, h] of [[side, 2.9, 1.05], [-side, 2.9, 1.05], [side, 2.6, 2.2], [-side, 2.6, 2.2], [side, 3.6, 3.0], [-side, 3.6, 3.0]]) {
    const p = new THREE.Vector3(t.g.position.x - fz * back * sd + fx * 1.2, h, t.g.position.z + fx * back * sd + fz * 1.2);
    // pick a circling direction that keeps posts and walls out of the shot for the whole hold
    const dol = new THREE.Vector3(fx * 0.4, -0.35, fz * 0.4), end = p.clone().add(dol);
    const orb = [0.22 * sd, -0.22 * sd, 0].find(w => { for (const tt of [1, 2, 3]) { const a = w * tt, c = Math.cos(a), sn = Math.sin(a), rx = end.x - look.x, rz = end.z - look.z;
      if (!camClear(_tv.set(look.x + rx * c - rz * sn, end.y, look.z + rx * sn + rz * c), look)) return false; } return true; });
    if (orb === undefined) continue;
    if (setShotCam({ pos: p, look, dolly: dol.multiplyScalar(0.35), t0: clock, dur: 2.0, fov: 40, track: t, orbit: 0, beat: 'kill', cut: true })) { cam.ovFresh = true; cam.tr = null; ok = true; break; }
  }
  if (!ok) return;          // keep the shot camera already up
  document.body.classList.add('cine');
  if (a.side === 'o') slowmo(0.4, 1.8);   // long enough to cover his stagger and fall; your kills only, like VATS; the lawmen's kills play at full speed
}
function slowmo(k, sec) { slowK = k; slowT = sec; slowAge = 0; }
// Camera beats (after Star Wars Zero Company and XCOM 2): short, skippable set-ups that land on what changed in the
// fight. Each is a shot camera with a name, so a tap ends it; if the spot is blocked it lifts higher and tries again.
function beatCam(name, o, follow) {
  if (game.over) return false;
  Object.assign(o, { t0: clock, beat: name, follow: follow || null, dolly: o.dolly || new THREE.Vector3() });
  const fromShot = (cam.bk || 0) > 0.3;   // still in (or easing out of) another set-up
  for (let n = 0; n < (o.noLift ? 1 : 3); n++) {
    // straight from another set-up it cuts (a swing between two low shots goes through the buildings)
    if (setShotCam(o)) { if (fromShot) { cam.ovFresh = true; cam.tr = null; } document.body.classList.add('cine'); (game.beats = game.beats || []).push(name); return true; }
    o.pos.lerp(o.look, -0.25); o.pos.y += 3.5;
  }
  return false;
}
const onBeat = name => !!camOverride && camOverride.beat === name;
function endBeat(name) { if (onBeat(name)) { camOverride = null; document.body.classList.remove('cine'); } }
async function holdBeat(name, ms) { for (let t = 0; t < ms && onBeat(name); t += 100) await wait(100); }
// Round close: a high wide look over everyone still standing, sliding slowly across, with the state of the fight
async function roundBeat() {
  const us = units.filter(u => u.alive); if (!us.length || game.over) return;
  hud.refresh();   // the turn bar shows the new round under the wide look
  const c = new THREE.Vector3(); for (const u of us) c.add(u.g.position); c.divideScalar(us.length); c.y = 0.8;
  const span = Math.max(...us.map(u => Math.hypot(u.g.position.x - c.x, u.g.position.z - c.z)));
  const sd = game.round % 2 ? 1 : -1, r = clamp(span * 0.75 + 7, 12, 20);
  // from the outlaws' side of the street, swinging the other way each round; other angles if that one is blocked
  const ok = [0.5 * sd, -0.5 * sd, 0, 0.95 * sd, -0.95 * sd, Math.PI].some(yaw => beatCam('round', { pos: new THREE.Vector3(c.x + Math.sin(yaw) * r, clamp(r * 0.6, 9, 15), c.z + Math.cos(yaw) * r), look: c.clone(),
    dolly: new THREE.Vector3(Math.cos(yaw) * 3 * sd, -1.2, -Math.sin(yaw) * 3 * sd), dur: 2.6, fov: 48, loose: true }));
  if (!ok) return;
  const k = game.posseAt - game.round;
  banner(`Round ${game.round}`, `${alive('o').length} Outlaws · ${alive('l').length} Lawmen${k === 1 ? ' · ' + RIDERS : ''}`);
  await holdBeat('round', 1400);
  endBeat('round');
}
// Riders: a low camera at the roadside, ahead of them in town, panning with the last man as they run in
function ridersBeat(men, dir) {
  const a = men[men.length - 1], z = men.reduce((s, u) => s + u.g.position.z, 0) / men.length, x = a.g.position.x;
  return beatCam('riders', { pos: new THREE.Vector3(x - dir * 5, 1.35, z + 4.5), look: new THREE.Vector3(x + dir * 4, 1.1, z), dolly: new THREE.Vector3(-dir * 0.8, 0.15, 0.4), dur: 2.6, fov: 50 }, a);
}
const focus = new THREE.Vector3(1.6, 0.6, -0.4); focus.target = focus.clone();
let focusSpeed = 2.2;
function focusOn(a, b) {
  if (!a) return;
  const p = a.g.position.clone(); if (b) p.lerp(b.g.position, 0.45);
  focus.target.set(clamp(p.x * 0.8 + 0.6, -16, 18), 0.6, clamp(p.z * 0.6 - 0.4, -5, 4));
  if (!deadEye.on) cam.panGoal = 0;    // game moments bring the view home; Dead Eye leaves it where the player put it
}
const _ovL = new THREE.Vector3(), _tv = new THREE.Vector3();
function placeCamera(dt) {
  cam.t += dt;
  // ride along with whoever (or whatever) is moving
  if (camFollow) { const fp = camFollow.g ? camFollow.g.position : camFollow.position; focus.target.set(fp.x, 0.6, fp.z); }
  chaseK += ((camFollow ? camChase : 0) - chaseK) * Math.min(1, dt * 1.5);
  focus.lerp(focus.target, Math.min(1, dt * (camFollow ? 3.5 : focusSpeed)));
  if (cam.panGoal === 0) { cam.pan.multiplyScalar(Math.pow(0.08, dt)); if (cam.pan.lengthSq() < 1e-4) cam.panGoal = null; }
  if (cam.home) { const k = 1 - Math.pow(0.02, dt); cam.yaw -= cam.yaw * k; cam.pitch -= cam.pitch * k; cam.zoom -= cam.zoom * k; if (Math.abs(cam.yaw) + Math.abs(cam.pitch) + Math.abs(cam.zoom) < 0.002) cam.home = false; }
  pollPad(dt);
  const asp = innerWidth / innerHeight;
  camera.fov = asp < 1 ? 60 : asp < 1.5 ? 44 : 37;
  const yaw = 0.2 + cam.yaw + Math.sin(cam.t * 0.12) * 0.03 - (SAL ? cam.intro * (0.2 + Math.PI / 2) : 0), pitch = 0.68 + cam.pitch - chaseK * 0.16 - (SAL ? cam.intro * 0.42 : 0);   // (the saloon's title: a street-level look at its front)
  const dist = (asp < 1.6 ? 20.5 : 19) - cam.zoom * 7 - chaseK * 3.5 + cam.intro * 26;
  _ml.copy(focus).add(cam.pan);
  const p = _camP.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(_ml);
  p.y += cam.intro * (SAL ? 1 : 10);
  if (shakeA > 0.001) { p.x += rnd(-1, 1) * shakeA * 0.3; p.y += rnd(-1, 1) * shakeA * 0.3; shakeA *= Math.pow(0.02, dt); }
  const off = asp > 1.9 ? 3.4 : 2.6;   // look a little short of the focus so the man sits above the bottom HUD
  _cl.set(_ml.x + Math.sin(yaw) * off, _ml.y - cam.intro * 2, _ml.z + Math.cos(yaw) * off);
  // Into a shot camera in 0.7 s, back out in 0.9 s, both eased (XCOM 2's action cam settles before the shot);
  // between two shot cameras (shot -> kill) the camera glides on a spring instead of cutting
  const rdt = realDt;
  if (camOverride && camOverride.cut) cam.bk = 1;   // a hard cut in, no swing
  const goal = camOverride ? 1 : 0; cam.bk = clamp((cam.bk || 0) + (goal ? rdt / 0.7 : -rdt / 0.9), 0, 1);
  camBlend = cam.bk * cam.bk * (3 - 2 * cam.bk);
  if (camOverride) {
    const o = camOverride, k = clamp((clock - o.t0) / o.dur, 0, 1), e = 1 - Math.pow(1 - k, 2);
    _cp.copy(o.pos).addScaledVector(o.dolly, e); _ovL.copy(o.look);
    if (o.track && o.track.rag) { const hp = o.track.rag.P[RAGI.Hips].x; _ovL.lerp(_tv.set(hp.x, Math.max(0.35, hp.y + 0.15), hp.z), 0.85); }  // keep the falling body framed
    if (o.follow) _ovL.lerp(_tv.set(o.follow.g.position.x, 1.1, o.follow.g.position.z), 0.9);   // pan with a running man
    if (o.orbit) { const a = o.orbit * Math.max(0, clock - (o.orbit0 ?? o.t0)), c = Math.cos(a), sn = Math.sin(a), rx = _cp.x - _ovL.x, rz = _cp.z - _ovL.z; _cp.x = _ovL.x + rx * c - rz * sn; _cp.z = _ovL.z + rx * sn + rz * c; }
    if (!cam.ovP || cam.bk < 0.02 || cam.ovFresh) { cam.ovP = (cam.ovP || new THREE.Vector3()).copy(_cp); cam.ovLook = (cam.ovLook || new THREE.Vector3()).copy(_ovL); cam.ovFov = o.fov || 50; cam.ovFresh = false; cam.tr = null; }
    else if (cam.tr) {   // swing from one set-up to the next: an eased 0.7 s move that arcs up over the action, never a whip
      const tr = cam.tr; tr.t += rdt; const k = clamp(tr.t / 0.7, 0, 1), e = k * k * (3 - 2 * k);
      cam.ovP.lerpVectors(tr.p, _cp, e); cam.ovP.y += Math.sin(Math.PI * e) * tr.arc; cam.ovLook.lerpVectors(tr.l, _ovL, e); cam.ovFov = THREE.MathUtils.lerp(tr.fov, o.fov || 50, e);
      if (k >= 1) cam.tr = null;
    } else { const sk = 1 - Math.exp(-rdt / 0.12); cam.ovP.lerp(_cp, sk); cam.ovLook.lerp(_ovL, sk); cam.ovFov += ((o.fov || 50) - cam.ovFov) * sk; }
  }
  if (camBlend > 0.001 && cam.ovLook) { p.lerp(cam.ovP, camBlend); _cl.lerp(cam.ovLook, camBlend); camera.fov = THREE.MathUtils.lerp(camera.fov, cam.ovFov, camBlend); }
  camera.position.copy(p); camera.lookAt(_cl); camera.updateProjectionMatrix();
}
// Free camera, any time (and the whole point of Dead Eye: look round the street for every lawman):
//  touch: one-finger drag pans, pinch zooms, two-finger twist turns, two-finger drag up/down tilts
//  mouse: drag pans, right-drag (or Shift-drag) turns and tilts, wheel zooms
//  keys: WASD / arrows pan, Q/E turn, R/F tilt, Z/X zoom.  pad: left stick pans, right stick turns/tilts, triggers zoom
const YAW_LIM = 1.5, ZOOM = [-1.1, 1.55];
function panBy(dx, dy) {   // screen pixels -> ground metres in the camera's frame
  const yaw = 0.2 + cam.yaw, k = (camera.position.distanceTo(_cl) || 18) / innerHeight * 1.15;
  const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  cam.pan.x = clamp(cam.pan.x - (dx * rx - dy * fx) * k, -26 - focus.x, 26 - focus.x);
  cam.pan.z = clamp(cam.pan.z - (dx * rz - dy * fz) * k, -16 - focus.z, 12 - focus.z);
  cam.panGoal = null;
}
function turnBy(dyaw, dpitch) { cam.yaw = clamp(cam.yaw + dyaw, -YAW_LIM, YAW_LIM); cam.pitch = clamp(cam.pitch + dpitch, -0.42, 0.5); cam.home = false; }
function zoomBy(z) { cam.zoom = clamp(cam.zoom + z, ...ZOOM); cam.home = false; }
// Recenter (button, C key, right stick click): glide back to the active outlaw with the default angle and zoom
function recenter() {
  const u = game.sel && game.sel.alive ? game.sel : alive('o')[0]; if (!u) return;
  focusOn(u); cam.panGoal = 0; cam.home = true;
}
{
  let down = null, two = null; const pts = new Map();
  const twoState = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), my: (a.y + b.y) / 2, mx: (a.x + b.x) / 2 }; };
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { two = twoState(); down = null; return; }
    down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, rot: e.button === 2 || e.shiftKey };
  });
  addEventListener('pointermove', e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (two && pts.size === 2) {
      const n = twoState();
      zoomBy((n.d - two.d) * 0.006);
      let da = n.ang - two.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); turnBy(-da, 0);
      turnBy(0, (n.my - two.my) * 0.004);
      panBy(n.mx - two.mx, 0);
      two = n; return;
    }
    if (!down) { if (e.pointerType === 'mouse') hoverPreview(e.clientX, e.clientY); return; }
    const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY;
    down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
    if (down.moved > 9) { if (down.rot) turnBy(-dx * 0.005, dy * 0.0035); else panBy(dx, dy); }
  });
  const up = e => {
    pts.delete(e.pointerId); if (pts.size < 2) two = null;
    if (down && down.moved < 10 && e.target === canvas && !down.rot) { if ((game.busy || game.side === 'l') && game.state === 'play') skipCine(); else pick(e.clientX, e.clientY); }
    down = null;
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', e => { pts.delete(e.pointerId); down = null; two = null; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomBy(-e.deltaY * 0.0012); }, { passive: false });
  const keys = new Set();
  addEventListener('keydown', e => { keys.add(e.key.toLowerCase()); if (e.key === ' ' && game.busy) skipCine(); if (e.key.toLowerCase() === 'c' && !e.repeat && game.state === 'play') recenter(); });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  cam.keys = keys;
}
// Gamepad (standard mapping) plus held keys, polled each frame.
// Controller scheme (0.9.0, console tactics style after XCOM 2 and Hard West on pad): the left stick pans the camera and the
// tile under the middle of the screen is the ground cursor (white corners, with the live move path as mouse hover shows it).
// A acts on the cursor like a tap: select an outlaw, target a lawman (A again on him fires), pick a move tile (A again goes),
// or aim dynamite. D-pad left/right picks an action on the bar (white frame) and X uses it (X fires the marks in Dead Eye).
// LB next lawman, RB next outlaw, Y Dead Eye, B backs out, Back ends the turn (press twice), Start opens the log,
// D-pad up Ricochet, D-pad down sound, R3 recenter, LT/RT zoom, right stick turns and tilts.
// Tap A to skip a camera beat, hold it to fast-forward (as a finger or Space does). Menus run on the Studio Pad Kit.
const pad = { prev: [], active: false, fast: false, act: 'aShoot', endArm: 0, endTxt: false, ps: false };
const PS_GLYPH = { A: '\u2715', B: '\u25cb', X: '\u25a1', Y: '\u25b3', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', Back: 'Share', Start: 'Options' };
function padG(k) { return pad.ps && PS_GLYPH[k] || k; }
function padGlyphs() { for (const e of document.querySelectorAll('#padHelp [data-k]')) e.textContent = padG(e.dataset.k); }
const padInPlay = () => game.state === 'play' && !$('#end').classList.contains('on');
// the Studio Pad Kit drives the title, the Changes list and the end card; it leaves the pad to pollPad during a job
window.JSS_PAD = {
  playing: () => SHOWCASE || padInPlay(),
  root: () => $('#end.on') || $('#changes.on') || document,
  start: () => { if ($('#end').classList.contains('on')) $('#again').click(); else if (game.state === 'title' && document.body.classList.contains('ready')) start(); },
};
function padOff() {
  pad.active = false; pad.fast = false; pad.endArm = 0; padCursor.visible = false;
  document.body.classList.remove('pad'); padMark(); padEndTxt();
}
// a real touch, click or key hands control back (the kit's own synthetic events are not trusted, so they don't)
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, e => { if (e.isTrusted && pad.active) padOff(); }, true);
const padActs = () => [...document.querySelectorAll('#actions button')].filter(b => b.style.display !== 'none');
function padMark() { for (const b of document.querySelectorAll('#actions button')) b.classList.toggle('padsel', pad.active && b.id === pad.act); }
function padStep(d) {   // D-pad left/right: the next usable action on the bar, wrapping round
  const all = padActs(); if (!all.some(b => !b.disabled)) return;
  let i = Math.max(0, all.findIndex(b => b.id === pad.act));
  for (let n = 0; n < all.length; n++) { i = (i + d + all.length) % all.length; if (!all[i].disabled) break; }
  pad.act = all[i].id; padMark();
}
function padEndTxt() { const on = pad.active && pad.endArm > performance.now(); if (on !== pad.endTxt) { pad.endTxt = on; $('#endTurn').textContent = on ? 'End Turn? Press Again' : 'End Turn'; } }
const _padRay = new THREE.Raycaster(), _padC = new THREE.Vector2(0, 0);
function padTile() {   // the grid tile under the middle of the screen
  _padRay.setFromCamera(_padC, camera); const h = _padRay.intersectObject(ground)[0]; if (!h) return null;
  const i = ti(h.point.x), j = tj(h.point.z); return inGrid(i, j) ? [i, j] : null;
}
// the man on the cursor tile (the tile wins: the selected outlaw's chest is often within the tap radius of the middle of the
// screen, which would swallow every move); off the grid, the man nearest the middle as a tap would find him
function padUnit(tile) { return tile ? units.find(u => standing(u) && u.i === tile[0] && u.j === tile[1]) || null : pickUnit(innerWidth / 2, innerHeight / 2); }
$('#recenter').onclick = () => recenter();
// PC keyboard (0.10.0): every action without the mouse. 1-8 use the action bar left to right (the number shows on each
// button on a PC), Tab next lawman, Shift+Tab next outlaw, Enter End Turn (in Dead Eye: Fire), Esc backs out, M sound,
// H shows or hides the key list. WASD/arrows, Q/E, R/F, Z/X, C, L and Space are handled with the camera above.
if (!TOUCH) document.body.classList.add('kb');
// a clicked HUD button lets go of focus, so Enter or Space afterwards can't press it a second time
addEventListener('click', e => { const b = e.target.closest && e.target.closest('#hud button'); if (b) b.blur(); });
if (localStorage.getItem('dmh_keys') === '0') document.body.classList.add('nokeys');
function kbBadges() { [...document.querySelectorAll('#actions button')].filter(b => b.style.display !== 'none').forEach((b, i) => { let k = b.querySelector('.kb'); if (!k) { k = document.createElement('i'); k.className = 'kb'; b.appendChild(k); } k.textContent = i < 8 ? i + 1 : ''; }); }
addEventListener('keydown', e => {
  if (SHOWCASE || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (game.state === 'title') { if (k === 'Enter' && document.body.classList.contains('ready') && !$('#changes.on')) { e.preventDefault(); start(); } return; }
  if ($('#end').classList.contains('on')) { if (k === 'Enter') { e.preventDefault(); $('#again').click(); } return; }
  if (k.toLowerCase() === 'h' && !e.repeat) { const off = document.body.classList.toggle('nokeys'); try { localStorage.setItem('dmh_keys', off ? '0' : '1'); } catch (_) {} return; }
  if (k.toLowerCase() === 'm' && !e.repeat) { $('#mute').click(); return; }
  const mine = game.state === 'play' && game.side === 'o' && !game.busy && !game.over && !!game.sel && game.sel.alive;
  if (!mine || e.repeat) { if (k === 'Tab') e.preventDefault(); return; }
  if (k >= '1' && k <= '8') { const b = padActs()[+k - 1]; if (b && !b.disabled) b.click(); return; }
  if (k === 'Tab') {
    e.preventDefault();
    if (e.shiftKey) { const o = alive('o').filter(u => u.ap > 0); if (o.length) select(o[(o.indexOf(game.sel) + 1) % o.length]); return; }
    const all = enemiesOf(game.sel), seen = all.filter(t => hitChance(game.sel, t) > 0), l = seen.length ? seen : all;
    if (l.length) { const t = l[(l.indexOf(game.tgt) + 1) % l.length]; if (deadEye.on) tapEnemy(t); else { game.tgt = t; game.useRico = false; focusOn(game.sel, t); hud.refresh(); } }
    return;
  }
  if (k === 'Enter') { e.preventDefault(); if (deadEye.on) { if (!$('#deFire').disabled) deadEyeFire(); } else $('#endTurn').click(); return; }
  if (k === 'Escape') {
    if (deadEye.on) $('#deCancel').click();
    else if (game.mode === 'dynamite') { game.mode = 'move'; preview = null; hud.refresh(); }
    else if ($('#log').classList.contains('open')) $('#log').click();
  }
});
function pollPad(dt) {
  const k = cam.keys, P = 520 * dt;
  if (k && k.size) {
    if (k.has('a') || k.has('arrowleft')) panBy(P, 0); if (k.has('d') || k.has('arrowright')) panBy(-P, 0);
    if (k.has('w') || k.has('arrowup')) panBy(0, P); if (k.has('s') || k.has('arrowdown')) panBy(0, -P);
    if (k.has('q')) turnBy(1.4 * dt, 0); if (k.has('e')) turnBy(-1.4 * dt, 0);
    if (k.has('r')) turnBy(0, -dt); if (k.has('f')) turnBy(0, dt);
    if (k.has('z')) zoomBy(1.5 * dt); if (k.has('x')) zoomBy(-1.5 * dt);
  }
  if (SHOWCASE) return;   // the gallery's attract demo is bot-played and never reacts to a pad
  const gp = navigator.getGamepads && [...navigator.getGamepads()].find(g => g && g.connected);
  if (!gp) { if (pad.active) padOff(); pad.prev = []; return; }
  const btn = n => !!(gp.buttons[n] && gp.buttons[n].pressed), pressed = n => btn(n) && !pad.prev[n];
  const ax = n => Math.abs(gp.axes[n] || 0) > 0.15 ? gp.axes[n] : 0;
  if (!pad.active && (gp.buttons.some(b => b.pressed) || gp.axes.some(v => Math.abs(v) > 0.5))) { pad.active = true; document.body.classList.add('pad'); padMark(); }
  const ps = !!(window.JSSPAD && window.JSSPAD.ps); if (ps !== pad.ps) { pad.ps = ps; padGlyphs(); }
  padEndTxt();
  if (!pad.active || !padInPlay()) { pad.fast = false; padCursor.visible = false; pad.prev = gp.buttons.map(b => b.pressed); return; }
  // camera: left stick pans (the cursor rides the middle of the screen), right stick turns and tilts, triggers zoom (analog)
  if (ax(0) || ax(1)) panBy(-ax(0) * 700 * dt, -ax(1) * 700 * dt);
  if (ax(2) || ax(3)) turnBy(-ax(2) * 1.8 * dt, ax(3) * 1.2 * dt);
  const lt = gp.buttons[6] ? gp.buttons[6].value : 0, rt = gp.buttons[7] ? gp.buttons[7].value : 0; if (lt || rt) zoomBy((rt - lt) * 1.6 * dt);
  const mine = game.side === 'o' && !game.busy && !game.over && !!game.sel && game.sel.alive;
  const cine = game.busy || game.side === 'l';
  pad.fast = cine && btn(0);   // hold A: fast-forward the lawmen turn or a cinematic
  // the ground cursor, with the move path to it drawn live
  const tile = mine && camBlend < 0.4 ? padTile() : null;
  padCursor.visible = !!tile;
  if (tile) { padCursor.position.x = tx(tile[0]); padCursor.position.z = tz(tile[1]); }
  if (tile && game.mode === 'move' && !deadEye.on && game.sel.ap > 0) {
    const u = game.sel, [i, j] = tile;
    const ok = curReach && isFinite(curReach.dist[K(i, j)]) && !(i === u.i && j === u.j) && !units.some(o => standing(o) && o.i === i && o.j === j);
    if (ok) hoverPreview(innerWidth / 2, innerHeight / 2);
    else if (preview && preview.dest) { preview = null; hud.refresh(); }
  }
  // A: skip a camera beat; in Dead Eye mark the lawman under the cursor (else the current target); otherwise a tap on the cursor
  if (pressed(0)) {
    if (cine) { if (game.state === 'play') skipCine(); }
    else if (mine && deadEye.on) { const e = padUnit(tile), t = e && e.side === 'l' ? e : game.tgt; if (t) tapEnemy(t); }
    else if (mine) pick(innerWidth / 2, innerHeight / 2, padUnit(tile));
  }
  // X: use the action picked on the bar (Shoot unless D-pad moved it); in Dead Eye fire the marked shots
  if (pressed(2) && mine) {
    if (deadEye.on) deadEyeFire();
    else {
      const b = $('#' + pad.act);
      if (b && !b.disabled && b.style.display !== 'none') {
        const keep = pad.act === 'aDyn' && game.mode !== 'dynamite';   // entering dynamite aim: X again (Throw) throws
        b.click(); if (!keep && pad.act !== 'aShoot') { pad.act = 'aShoot'; padMark(); }
      }
    }
  }
  // B: back out of Dead Eye, then dynamite aim, then the open log, then the action pick
  if (pressed(1)) {
    if (mine && deadEye.on) $('#deCancel').click();
    else if (mine && game.mode === 'dynamite') { game.mode = 'move'; preview = null; hud.refresh(); }
    else if ($('#log').classList.contains('open')) $('#log').click();
    else if (pad.act !== 'aShoot') { pad.act = 'aShoot'; padMark(); }
  }
  if (pressed(3)) act('deadeye');                                                                          // Y: Dead Eye
  if (pressed(4) && mine) {                                                                                // LB: next lawman
    const all = enemiesOf(game.sel), seen = all.filter(e => hitChance(game.sel, e) > 0), l = seen.length ? seen : all;   // the ones he has a shot at first
    if (l.length) { const e = l[(l.indexOf(game.tgt) + 1) % l.length]; game.tgt = e; game.useRico = false; focusOn(game.sel, e); hud.refresh(); }
  }
  if (pressed(5) && mine) { const o = alive('o').filter(u => u.ap > 0); if (o.length) select(o[(o.indexOf(game.sel) + 1) % o.length]); }   // RB: next outlaw
  if (pressed(14) && mine) padStep(-1);                                                                    // D-pad left/right: pick an action
  if (pressed(15) && mine) padStep(1);
  if (pressed(12) && mine && $('#ricoBtn').style.display !== 'none') $('#ricoBtn').click();               // D-pad up: Ricochet on/off
  if (pressed(13)) $('#mute').click();                                                                     // D-pad down: sound on/off
  if (pressed(8) && mine) {                                                                                // Back: End Turn (press twice)
    if (pad.endArm > performance.now()) { pad.endArm = 0; $('#endTurn').click(); } else pad.endArm = performance.now() + 2000;
    padEndTxt();
  }
  if (pressed(9)) $('#log').click();                                                                       // Start: the job's log
  if (pressed(11)) recenter();                                                                             // right stick click: recenter
  pad.prev = gp.buttons.map(b => b.pressed);
}
// Tap during any cinematic (shot cam, kill cut, Lawmen Turn) to hurry it along
function skipCine() { game.fast = 2.6; camOverride = null; document.body.classList.remove('cine'); }
// Hold a finger (or the mouse, or Space) down during the lawmen turn or any cinematic to fast-forward it
let holdFast = false;
addEventListener('pointerdown', () => { if (game.state === 'play' && (game.busy || game.side === 'l')) { holdFast = true; tip('hold', 'Hold To Fast-Forward, Tap To Skip The Camera'); } });
addEventListener('pointerup', () => { holdFast = false; }); addEventListener('pointercancel', () => { holdFast = false; });
addEventListener('keydown', e => { if (e.key === ' ') holdFast = true; });
// Combat log: tap it (or press L) to open the whole job's log; tap again to fold it back to the last few lines
{ const lg = document.getElementById('log'), tog = () => { lg.classList.toggle('open'); drawLog(); };
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'wheel']) lg.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  lg.addEventListener('click', e => { e.stopPropagation(); tog(); });
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'l' && !e.repeat && game.state === 'play') tog(); });
  addEventListener('resize', () => drawLog()); } addEventListener('keyup', e => { if (e.key === ' ') holdFast = false; });
// Mouse hover shows the move path right away, so one click moves (touch keeps tap to preview, tap again to go)
function hoverPreview(x, y) {
  const u = game.sel; if (game.side !== 'o' || game.busy || !u || !u.alive || u.ap <= 0 || game.mode !== 'move' || !curReach) return;
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  const hit = ray.intersectObject(ground)[0]; if (!hit) return;
  const i = ti(hit.point.x), j = tj(hit.point.z);
  if (!inGrid(i, j) || !isFinite(curReach.dist[K(i, j)]) || (i === u.i && j === u.j)) return;
  if (preview && preview.dest && preview.dest[0] === i && preview.dest[1] === j) return;
  showMovePreview(u, i, j);
}
function pickUnit(x, y) {   // the standing man nearest a screen point, within 44 px of his middle
  let best = null, bd = 44; const v = new THREE.Vector3();
  for (const u of units) {
    if (!standing(u)) continue;
    v.set(u.g.position.x, u.h * 0.55, u.g.position.z).project(camera);
    const d = Math.hypot((v.x * 0.5 + 0.5) * innerWidth - x, (-v.y * 0.5 + 0.5) * innerHeight - y);
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}
function pick(x, y, best = pickUnit(x, y)) {
  if (game.state !== 'play') return;
  if (best && best.side === 'o' && game.mode !== 'dynamite') { if (game.side === 'o' && !game.busy) select(best); return; }
  if (best && best.side === 'l' && game.mode !== 'dynamite') { tapEnemy(best); return; }
  if (best && best.side === 'l' && game.mode === 'dynamite' && game.side === 'o' && !game.busy && game.sel) { aimDynamite(game.sel, best.i, best.j); return; }
  tapGround(x, y);
}

// =====================================================================
// Main loop
// =====================================================================
// Bloom (high setting only): a high threshold (the lit street peaks below 1.0), so only the sun, sun glints on metal,
// lanterns, muzzle flashes and dynamite glow. The move grid, selection ring, aim and throw arcs and the ricochet mark
// live on their own layer and are drawn after the tone-mapping pass, into the finished picture, so they blend exactly
// as without bloom (0.6.2 blended them in linear light, which greyed the grid). They still hide behind buildings and
// men: the finished picture is copied back into the buffer the scene was drawn in, which still holds the scene's depth.
const OVERLAY = 1;
camera.layers.enable(OVERLAY);
let composer = null, copy = null;
if (BLOOM) {
  composer = new EffectComposer(renderer);
  composer.renderToScreen = false;
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.4, 1.0));
  composer.addPass(new OutputPass());
  copy = composer.copyPass; copy.material.depthTest = false; copy.material.depthWrite = false;
  const seen = new Set();
  for (const o of [tilePlane, ring, aimLine, reticle, ricoMark, arcLine, padCursor]) o.traverse(m => {
    m.layers.set(OVERLAY);
    const mt = m.material; if (!mt || seen.has(mt)) return; seen.add(mt);
    // drawn after tone mapping into a display-space picture: hand it display colours (0.88 ~ what ACES did to them)
    if (mt.map && mt.map.colorSpace === THREE.SRGBColorSpace) { mt.map.colorSpace = THREE.NoColorSpace; mt.map.needsUpdate = true; }
    if (mt.color) mt.color.convertLinearToSRGB().multiplyScalar(0.88);
    mt.toneMapped = false; mt.needsUpdate = true;
  });
}
function draw() {
  if (!composer) { renderer.render(scene, camera); return; }
  camera.layers.disable(OVERLAY); composer.render(); camera.layers.set(OVERLAY);
  // after the passes the finished picture is in readBuffer; writeBuffer is the one the scene (and its depth) went into
  const done = composer.readBuffer, sceneBuf = composer.writeBuffer;
  copy.renderToScreen = false; copy.render(renderer, sceneBuf, done);
  const ac = renderer.autoClear, su = renderer.shadowMap.autoUpdate;
  renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(sceneBuf); renderer.render(scene, camera);
  renderer.autoClear = ac; renderer.shadowMap.autoUpdate = su;
  camera.layers.enable(0);
  copy.renderToScreen = true; copy.render(renderer, null, sceneBuf);
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); if (composer) composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let manual = false, last = performance.now(), introGoal = 1, capAt = 0;
function step(dt) {
  if (hitStopT > 0) { hitStopT -= dt; dt *= 0.05; }
  realDt = dt;
  // slow motion eases in (0.12 s) and back out (0.45 s) like a film ramp, never a jump (RDR2 / Max Payne)
  if (slowT > 0) { slowAge += dt; slowT -= dt; const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    const f = Math.min(sm(slowAge / 0.12), sm(slowT / 0.45)); dt *= 1 - (1 - slowK) * f; }
  if (!game.busy && game.side === 'o') game.fast = 1;
  // the lawmen turn runs a little quicker (XCOM 2 "zip" pacing); a tap during any cinematic hurries it more
  const gdt = dt * (deadEye.firing ? 0.55 : deadEye.on ? 0.35 : 1) * Math.max(game.fast || 1, holdFast || pad.fast ? 2.5 : 1);   // (0.2.1: no fast-forward on the lawmen turn)
  clock += gdt;
  for (const u of units) {
    if (u.rag) { ragStep(u, gdt); applyAim(u, gdt); continue; }
    u.mixer.update(gdt);
    applyAim(u, gdt);
    applyFlinch(u, gdt);
    gripLongGun(u); gripTwoHand(u);
    handCurl(u, gdt);
    idleLife(u, gdt);
    if (u.faceTo !== undefined && u.alive) { let d = u.faceTo - u.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); u.g.rotation.y += d * Math.min(1, gdt * 8); }
  }
  for (let n = tweens.length - 1; n >= 0; n--) { const w = tweens[n]; const k = Math.min(1, (clock - w.t0) / w.dur); w.f(k); if (k >= 1) { tweens.splice(n, 1); w.r && w.r(); } }
  for (let n = timers.length - 1; n >= 0; n--) if (clock >= timers[n].t) { const r = timers[n].r; timers.splice(n, 1); r(); }
  stepSprites(gdt); stepChunks(gdt);
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) flash.intensity = 0; }
  cam.intro += (introGoal - cam.intro) * Math.min(1, dt * 1.6); shellFade();
  ambientTick(dt); musicTick();
  placeCamera(dt);
  tilePlane.visible = camBlend < 0.4;   // no grid lines in the cinematic shots
  for (const u of units) if (u.disc) { u.disc.position.set(u.g.position.x, 0.035, u.g.position.z); u.disc.visible = u.alive; u.contact.position.set(u.g.position.x, 0.04, u.g.position.z); u.contact.visible = !u.rag; }
  ringMat.opacity = 0.7 + 0.25 * Math.sin(cam.t * 4);
  aimMat.uniforms.uT.value = cam.t; arcMat.uniforms.uT.value = cam.t; reticle.rotation.z += dt * 1.2; reticle.scale.setScalar(1 + 0.06 * Math.sin(cam.t * 5));
  doorMark.position.y = 3.8 + Math.sin(cam.t * 3) * 0.15; doorMark.rotation.y += dt;
  if (SAL) cutWalls();
  doorRing.material.opacity = 0.6 + 0.3 * Math.sin(cam.t * 2.5);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (manual) return;
  // 60 fps cap on PC (a 144 Hz screen would otherwise run the GPU flat out): a frame is due every 1/60 s on a fixed
  // clock, so a 120 or 144 Hz screen still averages 60, not 48
  if (PC) { if (now < capAt - 1) return; capAt = now - capAt > 100 ? now + 1000 / 60 : capAt + 1000 / 60; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  step(dt); hud.place(); draw();
  autoRes(dt);
}
// Keep it smooth: if frames run slow for two seconds, draw at a lower resolution (down to 0.7x); a device with room
// to spare climbs back up. Only while the page is visible (background tabs are throttled).
// Each change resizes the drawing surface, which can flash a black frame on iPad Safari (Jacob: "some black screen
// flickering at the start of the game"): the first seconds of a game are always slow (shaders and textures being
// readied), so it waits 5 s after the game starts before judging, and only climbs back after 3 good checks in a row
// instead of bouncing down and up every 2 s.
const resMax = renderer.getPixelRatio(); let resT = 0, resN = 0, resSum = 0, resGood = 0, resHold = 0;
function autoRes(dt) {
  if (document.hidden) return;
  if (game.state !== 'play') { resHold = 5; resT = resSum = resN = 0; return; }
  if (resHold > 0) { resHold -= dt; return; }
  resSum += dt; resN++; resT += dt; if (resT < 2) return;
  const avg = resSum / resN, pr = renderer.getPixelRatio(); resT = resSum = resN = 0;
  resGood = avg < 1 / 58 ? resGood + 1 : 0;
  let np = pr; if (avg > 1 / 45) np = Math.max(0.7, pr - 0.15); else if (resGood >= 3 && pr < resMax) { np = Math.min(resMax, pr + 0.1); resGood = 0; }
  if (np !== pr) { renderer.setPixelRatio(np); renderer.setSize(innerWidth, innerHeight, false); if (composer) composer.setPixelRatio(np), composer.setSize(innerWidth, innerHeight); }
}
function start() {
  if (game.state === 'play') return;
  audioInit();
  game.state = 'play'; document.body.classList.add('play'); $('#title').classList.add('gone');
  introGoal = 0;
  if (SAL) { saloonOpening(); return; }   // in from the street: the camera swings round off the front doors and the roof lifts
  wait(SHOWCASE ? 50 : 1300).then(() => {
    document.documentElement.classList.remove('sc-wait');
    banner('Outlaw Turn', game.alarm ? 'Round 1 · Blow the vault, grab the money' : 'Round 1 · Unseen: Shots from hiding +15'); logLine('Round 1 · Outlaws', 'h');
    select(units.find(u => u.id === 'kid'));
    if (game.auto) autoOutlaws();
  });
}
// Saloon Standoff opens on the card table: the last hand, then the draw. A free Dead Eye: mark up to three of them and
// your men fire first (Jacob's pick, "poker-game opening with a Dead Eye quick-draw")
async function saloonOpening() {
  document.documentElement.classList.remove('sc-wait');
  game.busy = true;
  const cole = units.find(u => u.id === 'cole'), boss = units.find(u => u.boss);
  await wait(cam.intro > 0.1 ? 1500 : 900);
  const mid = cole.g.position.clone().lerp(boss.g.position, 0.5);
  beatCam('poker', { pos: new THREE.Vector3(mid.x + 4.4, 2.1, mid.z + 3.0), look: new THREE.Vector3(mid.x, 1.0, mid.z), dolly: new THREE.Vector3(-1.1, -0.15, -0.7), dur: 4.2, fov: 42 });
  banner('Saloon Standoff', 'Marshal Crowe deals the last hand · The pot: $1,800'); logLine('Marshal Crowe Deals The Last Hand', 'h');
  sfx('paper', 0.6);
  await holdBeat('poker', 3200); endBeat('poker');
  logLine('Round 1 · Outlaws', 'h');
  game.busy = false;
  banner('Draw!', 'Mark up to 3 of them · your men fire first, then they answer');
  deadEye.meter = 100; game.draw = true; select(cole);
  { const m = units.find(x => x.boss && x.alive); if (m && shootable(m) && hitChance(cole, m)) game.tgt = m; }   // the draw opens on the marshal across the table
  toggleDeadEye();
  tip('draw', 'The Draw: Tap Up To 3 Of The Marshal\'s Men (Tap Another Outlaw\'s Poster To Give Him A Mark), Then Fire');
  if (game.auto) {   // the bot: each outlaw marks his best shot, three at most
    for (const o of alive('o')) { if (deadEye.marks.length >= 3) break; const t = alive('l').filter(e => !deadEye.marks.includes(e)).sort((a, b) => hitChance(o, b) - hitChance(o, a))[0]; if (t && hitChance(o, t) > 0) { select(o); tapEnemy(t); } }
    await wait(300); await deadEyeFire(); if (!game.over && game.side === 'o') autoOutlaws();
  }
}
$('#ride').onclick = start;
// the job picker on the title: the other job loads fresh (each job builds its own place)
for (const b of document.querySelectorAll('#jobs .jb')) {
  b.classList.toggle('on', (b.dataset.job === 'saloon') === SAL);
  b.onclick = () => { if ((b.dataset.job === 'saloon') === SAL) return; const q = new URLSearchParams(location.search); if (SAL) q.delete('job'); else q.set('job', 'saloon'); location.search = q.toString(); };
}
if (SAL) { $('#jobSub').textContent = 'Saloon Standoff At The Gilded Spur'; $('#ride').textContent = 'Walk In'; $('#loadTxt').textContent = 'Loading The Saloon'; }
$('#changesBtn').onclick = () => $('#changes').classList.toggle('on');
$('#changes').innerHTML = '<h3>Changes</h3>' + CHANGES.map(c => `<h4>${c[0]}</h4><ul>${c.slice(1).map(x => `<li>${x}</li>`).join('')}</ul>`).join('') + '<button class="close">Close</button>';
$('#changes .close').onclick = () => $('#changes').classList.remove('on');
$('#ver').textContent = 'Version ' + VERSION;
$('#mute').onclick = () => { audio.on = !audio.on; $('#mute').classList.toggle('off', !audio.on); };

const GLOW_MAT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,160,.9)'); gr.addColorStop(0.25, 'rgba(255,170,80,.35)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: new THREE.Color(1, 1, 1).multiplyScalar(HDR), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }); })();
async function dressTown({ gap = null } = {}) {
  // Signs on the false fronts
  try { await document.fonts.load('60px Rye'); } catch (e) {}
  const planks = await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = 'assets/tex/planks_col.webp'; });
  const done = new Set();
  for (const p of props) {
    const text = p.o.sign; if (!text) continue;   // the main buildings carry their own painted signs; copies get new names
    const c = document.createElement('canvas'); c.width = 512; c.height = 112; const g = c.getContext('2d');
    if (planks) g.drawImage(planks, 0, 0, 512, 112); g.fillStyle = 'rgba(70,40,20,.35)'; g.fillRect(0, 0, 512, 112);
    g.strokeStyle = '#2a170b'; g.lineWidth = 8; g.strokeRect(4, 4, 504, 104);
    g.font = `${text.length > 12 ? 50 : 62}px Rye, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(text, 259, 61); g.fillStyle = p.name === 'bank' ? '#f2d58a' : '#efe3c8'; g.fillText(text, 256, 58);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
    const b = p.box, w = clamp((b.max.x - b.min.x) * 0.66, 3, 8.5);
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, w * 112 / 512, 0.16), [0, 0, 0, 0, 1, 1].map(k => k ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }) : new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.9 })));
    board.castShadow = true;
    const facing = Math.abs(Math.atan2(Math.sin(p.o.ry), Math.cos(p.o.ry))) > Math.PI / 2 ? -1 : 1;   // north side faces +z, south side faces -z
    const h = (b.max.y - Math.max(0, b.min.y));
    const so = p.name === 'sheriff_office';   // its painted SHERIFF board hangs under the porch roof: cover it exactly
    if (so) board.scale.setScalar(clamp(4.3 / w, 0.3, 1.3));
    board.position.set(p.o.x, h * (so ? 0.6 : 0.83), (facing > 0 ? b.max.z : b.min.z) - facing * (b.max.z - b.min.z) * (so ? 0.02 : 0.2));
    board.rotation.y = p.o.ry; scene.add(board);
  }
  // Boardwalk along the north side (ambientCG WoodFloor064 boards), under the porches and across the alleys
  const bt = tex('boards_col', 1, 1); bt.repeat.set(40, 1); bt.rotation = 0;
  const bwM = new THREE.MeshStandardMaterial({ map: bt, color: 0xc9a27a, roughness: 0.92 });
  for (const [a, b] of gap ? [[-38.5, gap[0]], [gap[1], 39.5]] : [[-38.5, 39.5]]) {   // (round the Gilded Spur: a gap where its floor is)
    if (b - a < 0.5) continue;
    const m = gap ? bwM.clone() : bwM; if (gap) { m.map = bt.clone(); m.map.repeat.set(40 * (b - a) / 78, 1); m.map.needsUpdate = true; }   // same board length on every piece
    const bw = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.16, 1.5), m); bw.position.set((a + b) / 2, 0.08, -11.35); bw.receiveShadow = true; bw.castShadow = true; scene.add(bw);
  }
  // Loose boards and scrap against the walls (planks texture, instanced: one draw call)
  const dm = new THREE.MeshStandardMaterial({ map: tex('planks_col', 1, 1), color: 0x9c7a58, roughness: 0.95 });
  const deb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.04, 0.16), dm, 44); let dsd = 5; const DR = () => (dsd = (dsd * 16807) % 2147483647) / 2147483647;
  const DM = new THREE.Matrix4(), DQ = new THREE.Quaternion(), DS = new THREE.Vector3(), DV = new THREE.Vector3(), DE = new THREE.Euler();
  for (let n = 0; n < 44; n++) {
    const lean = DR() < 0.35, x = DR() * 74 - 37, z = DR() < 0.75 ? -12.3 - DR() * 0.4 : 11 + DR() * 1.5;
    DE.set(lean ? -1.2 + DR() * 0.3 : 0, DR() * 6.28, lean ? 0 : DR() * 0.1); DQ.setFromEuler(DE); DS.set(0.6 + DR() * 1.2, 1, 1); DV.set(x, lean ? 0.45 : 0.19, z);
    DM.compose(DV, DQ, DS); deb.setMatrixAt(n, DM);
  }
  deb.castShadow = true; deb.receiveShadow = true; scene.add(deb);
  // Lanterns glow faintly (golden hour; no tall glow)
  for (const p of props) if (p.o.lamp) {
    p.g.traverse(o => { if (o.isMesh && o.material) { o.material.emissive = new THREE.Color(0xff9a40); o.material.emissiveIntensity = 0.35; } });
    const c = p.box.getCenter(new THREE.Vector3()); const s = new THREE.Sprite(GLOW_MAT); s.position.copy(c); s.scale.setScalar(1.1); scene.add(s);   // soft bloom on the lamp only
  }
  // Sun bloom: a soft glow round the low sun (the only other bloom in the scene)
  const sg = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_MAT.map, color: 0xffc98a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sg.position.copy(sunDir).multiplyScalar(600); sg.scale.setScalar(260); scene.add(sg);
  // Grass tufts: sun-burnt blade clusters at the foot of the boardwalks, round the props and out past the edge of town
  const blades = [], cols = [];
  for (let n = 0; n < 9; n++) {
    const a = n / 9 * Math.PI * 2 + Math.random() * 0.5, r = Math.random() * 0.12, h = 0.22 + Math.random() * 0.28, lean = 0.08 + Math.random() * 0.12;
    const bx = Math.cos(a) * r, bz = Math.sin(a) * r, w = 0.025, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    blades.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean);
    cols.push(0.32, 0.26, 0.12, 0.32, 0.26, 0.12, 0.86, 0.74, 0.42);
  }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); tg.computeVertexNormals();
  const N = TOUCH ? 420 : 700, tufts = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), N);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3();
  let seed = 3; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < N; n++) {
    let x, z; const r = R();
    if (r < 0.35) { x = R() * 76 - 38; z = -9.3 - R() * 1.6; }                           // foot of the boardwalks
    else if (r < 0.55) { const p = props[(R() * props.length) | 0]; const c = p.box; x = c.min.x + R() * (c.max.x - c.min.x); z = R() < 0.5 ? c.min.z - 0.15 : c.max.z + 0.15; }
    else { x = R() * 120 - 60; z = R() < 0.5 ? -15 - R() * 25 : 11 + R() * 25; }        // out past the street
    if (Math.abs(z + 0.2) < 8.8 && Math.abs(x) < 24 && r >= 0.2) { z = z < 0 ? -9.6 - R() : 10.5 + R() * 2; }   // keep the fighting ground readable
    S.setScalar(0.7 + R() * 0.9); Q.setFromAxisAngle(UP, R() * 6.28); M.compose(V.set(x, 0, z), Q, S); tufts.setMatrixAt(n, M);
  }
  tufts.receiveShadow = true; scene.add(tufts);
  // Fences and back-alley rails between the buildings (planks texture)
  const pk = tex('planks_col', 1, 1), fm = new THREE.MeshStandardMaterial({ map: pk, color: 0xb8936a, roughness: 0.95 });
  const fence = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.2)), a = Math.atan2(z1 - z0, x1 - x0), g = new THREE.Group();
    for (let k = 0; k <= n; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), fm); p.position.set(L * k / n, 0.65, 0); p.rotation.y = rnd(-0.05, 0.05); p.castShadow = true; g.add(p); }
    for (const y of [0.45, 1.0]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 0.05), fm); r.position.set(L / 2, y + rnd(-0.04, 0.04), 0.08); r.castShadow = true; g.add(r); }
    g.position.set(x0, 0, z0); g.rotation.y = -a; scene.add(g);
  };
  fence(-25.5, -11.2, -21, -11.2); fence(-25.5, -11.2, -25.5, -20); fence(21.2, -11, 23.8, -11); fence(34.5, -11, 36.6, -11); fence(36.6, -11, 36.6, -19);
  fence(-14, 11.6, -24.5, 11.6); fence(14.5, 11.8, 26, 11.8); fence(-34, 11.4, -37.5, 11.4); fence(-45, -11, -36, -11); fence(47, -10.8, 58, -10.8);
  desertAround();
}
// The desert past the edge of town (and round the Gilded Spur): open scrub ground out to hazy mesas, so the place ends in
// desert, not in nothing (the saloon's title showed the ground's hard edge against the sky)
function desertAround() {
  const dt = tex('dry_col', 1, 140), desert = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: dt, color: 0xd9a77a, roughness: 1 }));
  desert.rotation.x = -Math.PI / 2; desert.position.y = -0.03; desert.receiveShadow = true; scene.add(desert);
  const mesaMat = new THREE.MeshStandardMaterial({ map: tex('dry_col', 1, 6), color: 0xc27a4e, roughness: 1, flatShading: true });
  let ms = 21; const MR = () => (ms = (ms * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 14; n++) {
    const a = MR() * Math.PI * 2, d = 170 + MR() * 140, w = 18 + MR() * 40, h = 10 + MR() * 26;
    const geo = new THREE.CylinderGeometry(w * (0.55 + MR() * 0.25), w, h, 9, 3); const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) { const y = pos.getY(k); if (y < h / 2 - 0.01) { pos.setX(k, pos.getX(k) * (0.85 + MR() * 0.3)); pos.setZ(k, pos.getZ(k) * (0.85 + MR() * 0.3)); } }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mesaMat); m.position.set(Math.cos(a) * d, h / 2 - 0.5, Math.sin(a) * d); m.rotation.y = MR() * 6; scene.add(m);
  }
}
// The Gilded Spur's room: Poly Haven wood floor and plank walls (dark panelling below the rail). Walls between the
// camera and the room drop to the rail (a cutaway) but keep casting their shadows, so the room stays indoors-dark
// with the low sun coming in through the front doors only.
const salWalls = [];
function boxUV(geo, s = 2) {   // world-scale UVs so the boards keep one size on every piece
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let k = 0; k < p.count; k++) { const ax = Math.abs(n.getX(k)), ay = Math.abs(n.getY(k)); uv.setXY(k, (ax > 0.5 ? p.getZ(k) : p.getX(k)) / s, (ay > 0.5 ? p.getZ(k) : p.getY(k)) / s); }
  uv.needsUpdate = true; return geo;
}
function dressSaloon() {
  const W = 1.15, H = 4.6, T = 0.3, X = NX * TS / 2, Z = NZ * TS / 2;   // rail height, wall height, thickness; half room size
  const floorM = new THREE.MeshStandardMaterial({ map: tex('sal_floor_col', 1, 1), normalMap: tex('sal_floor_nrm', 0, 1), roughnessMap: tex('sal_floor_rgh', 0, 1), color: 0xd8c2a8 });
  for (const m of [floorM.map, floorM.normalMap, floorM.roughnessMap]) m.repeat.set(X / 1.4, Z / 1.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X * 2 + 0.6, Z * 2 + 0.6), floorM);
  floor.rotation.x = -Math.PI / 2; floor.position.set(GX0 + X, 0.016, GZ0 + Z); floor.receiveShadow = true; scene.add(floor);
  const wallT = [tex('sal_wall_col', 1, 1), tex('sal_wall_nrm', 0, 1)], panelT = [tex('sal_panel_col', 1, 1), tex('sal_panel_nrm', 0, 1)];
  const panelM = new THREE.MeshStandardMaterial({ map: panelT[0], normalMap: panelT[1], color: 0xb08a6a, roughness: 0.8 });
  const railM = new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.55 });
  // one wall: from a to b along its own x, outward normal n; gaps [from, to, top] in metres along it
  const wall = (ax, az, bx, bz, nx, nz, gaps = []) => {
    const L = Math.hypot(bx - ax, bz - az), g = new THREE.Group(), upM = new THREE.MeshStandardMaterial({ map: wallT[0], normalMap: wallT[1], color: 0xc29a76, roughness: 0.9 });
    const seg = (s0, s1, y0, y1, m) => { if (s1 - s0 < 0.02) return; const geo = boxUV(new THREE.BoxGeometry(s1 - s0, y1 - y0, T).translate((s0 + s1) / 2, (y0 + y1) / 2, 0)); const me = new THREE.Mesh(geo, m); me.castShadow = me.receiveShadow = true; g.add(me); };
    let s = 0;
    for (const [g0, g1, top] of [...gaps, [L, L, 0]]) { seg(s, g0, 0, W, panelM); seg(s, g0, W, H, upM); seg(s, g0, W - 0.05, W + 0.07, railM); if (g1 > g0) seg(g0, g1, top, H, upM); s = g1; }
    g.position.set(ax, 0, az); g.rotation.y = -Math.atan2(bz - az, bx - ax); scene.add(g); g.updateMatrixWorld(true); salRoom.push(g);
    const box = new THREE.Box3().setFromObject(g), pr = { g, o: { wall: true }, box, alive: true, name: 'wall' }; props.push(pr);
    salWalls.push({ cx: (ax + bx) / 2, cz: (az + bz) / 2, nx, nz, mat: upM, p: pr, cut: false });
  };
  const x0 = GX0 - T / 2, x1 = GX0 + 2 * X + T / 2, z0 = GZ0 - T / 2, z1 = GZ0 + 2 * Z + T / 2;
  wall(x0 - T / 2, z0, x1 + T / 2, z0, 0, -1);                                   // back wall (behind the bar)
  wall(x0 - T / 2, z1, x1 + T / 2, z1, 0, 1);                                    // front of the room (camera side)
  const fd = tz(6), bd = (tz(2) + tz(3)) / 2;
  wall(x0, z0, x0, z1, -1, 0, [[fd - 1.05 - z0, fd + 1.05 - z0, 2.7]]);           // street wall: the front doors
  wall(x1, z0, x1, z1, 1, 0, [[bd - 1.7 - z0, bd + 1.7 - z0, 2.6]]);             // the back door
  // batwing doors, swung a little open
  const bat = new THREE.MeshStandardMaterial({ map: panelT[0], color: 0x8a6446, roughness: 0.75 });
  for (const sd of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(x0, 0, fd + sd * 1.05);
    const leaf = new THREE.Mesh(boxUV(new THREE.BoxGeometry(0.06, 1.25, 1.0), 1).translate(0, 1.15, -sd * 0.5), bat); leaf.castShadow = true; piv.add(leaf);
    piv.rotation.y = sd * 0.35; scene.add(piv); salRoom.push(piv);
  }
  // the back door, open against the outside wall
  const bdoor = new THREE.Mesh(boxUV(new THREE.BoxGeometry(0.07, 2.5, 1.5), 1), bat); bdoor.position.set(x1 + 0.9, 1.25, bd - 1.7 - 0.05); bdoor.rotation.y = Math.PI / 2 + 0.25; bdoor.castShadow = true; scene.add(bdoor); salRoom.push(bdoor);
  // the bar mirror is a full-metal, near-perfect mirror: every lamp in the room made a pinpoint highlight in it that
  // bloomed into a white haze over a third of the card-table shot. Old silvered glass, dulled.
  for (const p of props) if (p.name === 'bar_mirror') p.g.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.roughnessMap = null; o.material.metalnessMap = null; o.material.roughness = 0.55; o.material.metalness = 0.35; o.material.needsUpdate = true; } });
  // lamplight: the lanterns glow and light the room warm
  for (const p of props) if (p.o.lamp) {
    p.g.traverse(o => { if (o.isMesh && o.material) { o.material.emissive = new THREE.Color(0xff9a40); o.material.emissiveIntensity = 0.22; } });
    const c = p.box.getCenter(new THREE.Vector3()); const sp = new THREE.Sprite(GLOW_MAT); sp.position.copy(c); sp.scale.setScalar(0.6); scene.add(sp);
  }
  for (const [x, y, z, i] of [[1.4, 3.4, 0.2, 16], [-3.6, 3.2, -3.4, 14], [6.2, 3.4, 1.6, 12], [-7.0, 3.4, 3.2, 10]]) { const l = new THREE.PointLight(0xffa860, i * 0.55 * HDR, 0, 1); /* a gentle falloff: the same light on the floor, but no white blowout on a man or chair a metre or two under a lamp (the card-table camera sat 1.5 m from one) */ l.position.set(x, y, z); scene.add(l); }
  sun.intensity = 4.2;
}
// The Gilded Spur from outside: the town's saloon model, stretched over the room, its false front and porch to the street
// (west, where the front doors are). Seen on the title and as the camera swings in from the street, then lifted away
// (faded) to show the room, as tactics games take the roof off. It used to open on a roofless box.
let salShell = null; const salRoom = [];   // (the room's own walls and doors: hidden while the outside is up)
async function saloonShell() {
  const X = NX * TS / 2, Z = NZ * TS / 2, inner = (await load('saloon')).scene.clone(true); prep(inner, 'bld');
  const b = new THREE.Box3().setFromObject(inner), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  inner.position.set(-c.x, -b.min.y, -c.z);
  const fit = new THREE.Group(); fit.add(inner);
  fit.scale.set((2 * Z + 1.4) / sz.x, 8.5 / sz.y, (2 * X + 4.2) / sz.z);   // model x across the front -> room z; model z deep -> room x
  salShell = place(fit, GX0 + X - 1.6, GZ0 + Z, -Math.PI / 2);   // its front (+z) to the street (-x), the porch out past the front doors
  salShell.userData.mats = [];
  salShell.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); salShell.userData.mats.push(o.material); } });
  shellFade();
}
function shellFade() {
  if (!salShell) return;
  const a = clamp((cam.intro - 0.22) / 0.3, 0, 1); salShell.visible = a > 0.01;
  for (const g of salRoom) g.visible = a < 0.6;
  for (const m of salShell.userData.mats) { m.opacity = a; m.transparent = a < 0.99; m.depthWrite = a > 0.5; }
}
function cutWalls() {
  for (const w of salWalls) {
    const out = (camera.position.x - w.cx) * w.nx + (camera.position.z - w.cz) * w.nz > 0.4;
    if (out === w.cut) continue;
    w.cut = out; w.mat.colorWrite = !out; w.mat.depthWrite = !out; w.p.box.max.y = out ? 1.2 : 4.6;
  }
}
async function makeProp(f, o) {
  const g0 = (await load(f)).scene.clone(true);
  if (o.tint) g0.traverse(m => { if (m.isMesh && m.material) { m.material = m.material.clone(); m.material.color.multiply(new THREE.Color(o.tint)); } });   // repainted copies
  prep(g0, o.h >= 5 ? 'bld' : 'prop'); fitHeight(g0, o.h, o.floor || 0);
  if (o.len) { const b0 = new THREE.Box3().setFromObject(g0), w0 = b0.max.x - b0.min.x; if (w0 > 0.01) g0.scale.x *= o.len / w0; }   // the saloon bar, stretched to run across the room
  const g = place(g0, o.x, o.z, o.ry); if (o.y) g.position.y = o.y; g.updateMatrixWorld(true);
  return { g, o, box: new THREE.Box3().setFromObject(g), alive: true, name: f };
}
// The Gilded Spur stands on the bank town's Main Street (Jacob: "put this model in the town from the bank heist ... as
// surrounding scenery"). The whole town is built and dressed as in the Bank Job, then turned a quarter so the town
// saloon's street front lines up with the Spur's front and Main Street runs past its doors. Scenery only: none of it is
// cover, on the grid or a ricochet. The town saloon, and anything else standing where the Spur stands, is taken away.
async function townAround() {
  const before = new Set(scene.children), keep = props.splice(0);
  for (const [f, o] of PROPS) props.push(await makeProp(f, o));
  const ts = props.find(p => p.name === 'saloon' && p.o.big), xS = (ts.box.min.x + ts.box.max.x) / 2, zF = ts.box.max.z;
  const sb = new THREE.Box3().setFromObject(salShell), xF = sb.min.x;
  // town (x, z) -> room (xF - (z - zF), x - xS): a quarter turn, the town's street side (+z) to the Spur's front (-x)
  await dressTown({ gap: [sb.min.z + xS - 0.6, sb.max.z + xS + 0.6] });   // (no boardwalk through the room)
  props.splice(0); props.push(...keep);
  const town = new THREE.Group(); town.rotation.y = -Math.PI / 2; town.position.set(xF + zF, 0, -xS);
  for (const o of [...scene.children]) if (!before.has(o) && !o.isLight && !(o.isSprite && o.scale.x > 100)) town.add(o);   // (the sun's glow stays on the sun)
  town.add(ground); scene.add(town); town.updateMatrixWorld(true);
  const fp = sb.clone().expandByScalar(0.3); fp.min.y = -1; fp.max.y = 60;
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const o of [...town.children]) {
    if (o === ground) continue;
    if (o.isInstancedMesh) {   // grass tufts and loose boards: drop the ones on the Spur's floor
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); V.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); if (fp.containsPoint(V)) o.setMatrixAt(i, Z0); }
      o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); continue;
    }
    const b = new THREE.Box3().setFromObject(o);
    if (!b.isEmpty() && Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < 60 && b.intersectsBox(fp)) town.remove(o);
  }
  town.traverse(o => { o.matrixAutoUpdate = false; });
  salTown = town;
}
let salTown = null;
async function build() {
  // the saloon keeps the town's main buildings outside its walls (the room sits in Main Street)
  const LAYOUT = SAL ? SALOON : PROPS;   // the saloon job plays inside the Gilded Spur; the bank town stands round it as scenery
  const files = new Set([...LAYOUT.map(p => p[0]), ...ROSTER.map(u => u.file), ...Object.keys(GUN), ...(SAL ? ['saloon', ...PROPS.map(p => p[0])] : [])]);   // (lantern and poker_table are in the repo already)
  toLoad = files.size; await Promise.all([...files].map(f => load(f).then(loadTick)));
  for (const [f, o] of LAYOUT) {
    const p = await makeProp(f, o); props.push(p);
    if (o.bank) doorTile = [ti(o.x), clamp(tj(p.box.max.z + 0.9), 0, NZ - 1)];
  }
  if (SAL) doorTile = [6, 5];   // the pot, on the card table beside the marshal
  rebuildGrid();
  if (SAL) { dressSaloon(); await saloonShell(); await townAround(); } else await dressTown();
  const IRON = { lantern: 'Lantern Bracket', hitching_post: 'Hitching Rail', water_trough: 'Trough Band', telegraph_pole: 'Telegraph Fitting', wanted_board: 'Sign Frame' };
  if (!SAL) for (const p of props) if (IRON[p.name]) { const c = p.box.getCenter(new THREE.Vector3()); RICO.push({ x: c.x, z: c.z, y: Math.min(p.box.max.y, 2.4), name: IRON[p.name] }); }
  for (const d of ROSTER) await makeUnit(d);
  for (const u of units) faceFoe(u);
  hud.init(); hud.refresh();
}
// Performance: freeze the matrices of everything that never moves (the town), and compile every shader and effect
// material up front, so the first shot, first blood and first dynamite don't stall a frame compiling.
function freezeStatic() {
  const moving = new Set(); for (const u of units) moving.add(u.g);
  for (const p of props) p.g.traverse(o => { o.updateMatrixWorld(true); o.matrixAutoUpdate = false; });
  scene.children.forEach(o => { if (!moving.has(o) && !o.isLight && !o.isSprite && (o.isMesh || o.isInstancedMesh) && o !== ring && o !== reticle && o !== aimLine && o !== arcLine && o !== ricoMark && o !== doorMark && !units.some(u => u.disc === o || u.contact === o)) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
}
function warmUp() {
  // fire one of every effect so its shaders compile now, then take every trace of them away again: nothing may show
  // (0.6.19 and before: explosionFx puts its fireball at street height, so a blast went off in the street on load
  // and left a scorch mark there for the whole game; Jacob: "There is an explosion when I load the game")
  const before = new Set(scene.children), nS = sprites.length, nC = chunks.length, nT = tweens.length;
  const at = new THREE.Vector3(0, -50, 0);
  muzzleFx(at.clone(), at.clone().add(new THREE.Vector3(1, 0, 0)), 'revolver'); bloodFx(at); dustFx(at); splinterFx(at); explosionFx(at); tracer(at, at.clone().addScalar(1));
  sprite(TX.boom, at, { size: 1, life: 0.05, sheet: 3 });
  renderer.compile(scene, camera);
  sprites.length = nS; chunks.length = nC; tweens.length = nT;
  for (const o of [...scene.children]) if (!before.has(o)) { scene.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material !== flash) m.material.dispose(); }); }
  flash.intensity = 0; flashT = 0;
  renderer.render(scene, camera);
}
build().then(() => {
  loadBar(0.94, 'Getting Ready');
  freezeStatic(); try { warmUp(); } catch (e) { console.warn(e); }
  loadBar(1, 'Ready');
  // the town fades in only once it's whole (no pieces popping in behind the title)
  requestAnimationFrame(() => { $('#loading').classList.add('gone'); document.body.classList.add('ready'); });
  window.__dmh.ready = true; window.__ready = true;
  if (SHOWCASE) { cam.intro = 0; start(); }
});
requestAnimationFrame(frame);

// Test hooks
window.__dmh = {
  ready: false, THREE, scene, camera, renderer, units, game, deadEye, GUN, react: hitReact, down: downUnit,
  manual(on) { manual = on; }, pc: PC, tick(dt) { step(dt); hud.place(); }, render() { hud.place(); draw(); },
  kill(id, byId, zone = 'chest') { const t = units.find(u => u.id === id), a = units.find(u => u.id === byId); t.hp = 0; return downUnit(t, a.g.position, zone, a.gun); },
  start, select: id => select(units.find(u => u.id === id)), target: id => { game.tgt = units.find(u => u.id === id); hud.refresh(); },
  act, endTurn: () => endPlayerTurn(), skipIntro() { cam.intro = 0; introGoal = 0; }, look(y, p) { cam.yaw = y; cam.pitch = p; },
  setCam(p, l) { manual = true; camera.position.set(...p); camera.lookAt(...l); }, hitChance,
  tiles: { tx, tz, ti, tj, K, blocked, coverOf, NX, NZ, hasCover, door: () => doorTile, exit: () => horseTile(), reach }, music, audio, salTown: () => salTown, reactClip: (id, x, z, big) => reactClip(units.find(u => u.id === id), new THREE.Vector3(x, 0, z), big), playClip: (id, n) => play(units.find(u => u.id === id), n, { loop: false, fade: 0.06 }),
  props: () => props, chip: p => chipCover(p, p.box.getCenter(new THREE.Vector3())),
  checkSurrender, checkEnd, ragdoll: RAGDOLL, spotCheck,
  tapTile(i, j) { const v = new THREE.Vector3(tx(i), 0, tz(j)).project(camera); tapGround((v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight); },
  auto(on) { game.auto = on; if (on && game.side === 'o' && !game.busy) autoOutlaws(); },
  prof(n) { const ts = []; let h0 = performance.memory ? performance.memory.usedJSHeapSize : 0, alloc = 0, last = h0; for (let i = 0; i < n; i++) { const t0 = performance.now(); step(1 / 60); hud.place(); ts.push(performance.now() - t0); if (performance.memory) { const h = performance.memory.usedJSHeapSize; if (h > last) alloc += h - last; last = h; } } ts.sort((a, b) => a - b); return { med: +ts[n >> 1].toFixed(2), p95: +ts[(n * 0.95) | 0].toFixed(2), max: +ts[n - 1].toFixed(2), allocKBperFrame: +(alloc / n / 1024).toFixed(1), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, mixers: units.length, sprites: sprites.length, chunks: chunks.length, tweens: tweens.length }; },
  hitParts, deadEyeFire, toggleDeadEye, tapEnemy: id => tapEnemy(units.find(u => u.id === id)), cam, panBy, turnBy, zoomBy, skipCine,
  preview: (i, j) => { const u = game.sel; hud.refresh(); showMovePreview(u, i, j); hud.refresh(); },
  move: (id, i, j) => { const u = units.find(x => x.id === id); const r = reach(u, 12); return moveUnit(u, pathTo(r, i, j)); },
  // A player's move, through the same code as two taps: false if the tile is out of reach this turn
  go(id, i, j) { const u = units.find(x => x.id === id); if (game.sel !== u) select(u); game.mode = 'move'; drawTiles(); if (game.side !== 'o' || game.busy || u.ap <= 0 || !curReach || !inGrid(i, j) || !isFinite(curReach.dist[K(i, j)]) || (i === u.i && j === u.j)) return Promise.resolve(false); return commitMove(u, i, j).then(() => true); },
  reachOf(id) { const u = units.find(x => x.id === id), one = u.move || 6; return reach(u, u.ap >= 2 ? one * 2 : one); },   // { dist, prev } (prev: the step before each tile on its path)
  posse: () => posse(), newRound: () => startPlayerTurn(),
  camState: () => ({ slow: slowT > 0 ? slowK : 1, orbit: camOverride && camOverride.orbit || 0, track: camOverride && camOverride.track ? camOverride.track.id : null, beat: camOverride && camOverride.beat || null, cine: document.body.classList.contains('cine'), fov: camOverride ? camOverride.fov : camera.fov, pos: camOverride ? { x: camOverride.pos.x, y: camOverride.pos.y, z: camOverride.pos.z } : null, look: camOverride ? { x: _ovL.x, y: _ovL.y, z: _ovL.z } : null }), horses: () => horseTile(), objective: id => objectiveAction(units.find(x => x.id === id)),
  throwAt: (id, i, j) => throwDynamite(units.find(x => x.id === id), i, j), get clock() { return clock; },
  aimW: id => units.find(u => u.id === id).aimW,
  dbg: () => ({ clock, timers: timers.map(t => +(t.t - clock).toFixed(2)), tweens: tweens.length, cam: !!camOverride, follow: !!camFollow, callout: calloutOn && calloutOn.name, slowT, hit: hitStopT, fast: game.fast }),
  shoot: (a, t) => shoot(units.find(u => u.id === a), units.find(u => u.id === t)),
  twoHand: TWOHAND, grip: id => { const u = units.find(x => x.id === id); gripLongGun(u); return u; }, foreEnd,
};
window.__mi = {
  G: { get manual() { return manual; }, set manual(v) { manual = v; }, get state() { return game.over ? 'end' : game.state; } },
  get P() { const u = game.sel || units[0]; return { x: u ? u.g.position.x : 0, z: u ? u.g.position.z : 0 }; },
  get EN() { return units.filter(u => u.side === 'l' && u.alive); },
  R: renderer,
  tick(dt) { step(dt); hud.place(); draw(); },
};

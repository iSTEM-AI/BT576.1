import * as THREE from 'three';
import { MISSIONS } from '../missions/missionData';
import { ZONE_LAYOUTS } from './collision';
import {
  createFloorTextures,
  createScreenTexture,
  createSignTexture,
  createWallPanelTexture,
} from './textures';

export interface ZoneVisualHandle {
  id: number;
  screenMat: THREE.MeshStandardMaterial;
  conduitMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
  beaconMesh: THREE.Mesh;
  // Zone-specific dynamic parts
  tiles?: THREE.MeshStandardMaterial[]; // Zone 1
  coolingRingMat?: THREE.MeshStandardMaterial; // Zone 2
  turbineMeshes?: THREE.Object3D[]; // Zone 2
  coreMats?: THREE.MeshStandardMaterial[]; // Zone 3
  gantryArm?: THREE.Object3D; // Zone 3
  packetMeshes?: THREE.Mesh[]; // Zone 4
  packetTubeMat?: THREE.MeshStandardMaterial; // Zone 4
  checksumSegMats?: THREE.MeshStandardMaterial[]; // Zone 5
}

export interface FactoryWorldHandles {
  interactables: THREE.Object3D[];
  zones: Map<number, ZoneVisualHandle>;
  gpuLayers: {
    pcbMat: THREE.MeshStandardMaterial;
    coolingGroup: THREE.Group;
    coresGroup: THREE.Group;
    bridgeMat: THREE.MeshStandardMaterial;
    shroudGroup: THREE.Group;
    holoRing: THREE.Mesh;
  };
  spyGroup: THREE.Group;
  spyTargetIndex: number;
  spyWaypoints: THREE.Vector3[];
  exitLeftDoor: THREE.Mesh;
  exitRightDoor: THREE.Mesh;
  exitSignMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

const SPY_CATWALK_WAYPOINTS = [
  new THREE.Vector3(-12.0, 4.65, -7.5),
  new THREE.Vector3(-7.5, 4.65, -12.5),
  new THREE.Vector3(-1.5, 4.65, -13.5),
  new THREE.Vector3(5.5, 4.65, -13.5),
  new THREE.Vector3(12.0, 4.65, -7.5),
  new THREE.Vector3(13.5, 4.65, 4.5),
];

function createContactShadow(radius: number): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x05070a,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.015;
  return mesh;
}

export function buildFactoryWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): FactoryWorldHandles {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Floor & Ceiling
  const { map: floorMap, bumpMap: floorBump } = createFloorTextures(maxAniso);
  track(floorMap);
  track(floorBump);
  const floorGeo = track(new THREE.PlaneGeometry(48, 42));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorMap,
      bumpMap: floorBump,
      bumpScale: 0.04,
      roughness: 0.72,
      metalness: 0.25,
    })
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(0, 0, -6);
  floor.receiveShadow = !isSoftwareGl;
  scene.add(floor);

  // High-tech ceiling grid trusses (y = 8.4)
  const ceilingGeo = track(new THREE.PlaneGeometry(48, 42));
  ceilingGeo.rotateX(Math.PI / 2);
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0e131a,
      roughness: 0.9,
      metalness: 0.2,
    })
  );
  const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
  ceiling.position.set(0, 8.4, -6);
  scene.add(ceiling);

  // Structural ceiling beams using InstancedMesh
  const beamGeo = track(new THREE.BoxGeometry(44, 0.35, 0.45));
  const beamMat = track(
    new THREE.MeshStandardMaterial({ color: 0x202936, roughness: 0.5, metalness: 0.7 })
  );
  const beamCount = 7;
  const beams = new THREE.InstancedMesh(beamGeo, beamMat, beamCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < beamCount; i++) {
    dummy.position.set(0, 8.2, -20 + i * 5.2);
    dummy.updateMatrix();
    beams.setMatrixAt(i, dummy.matrix);
  }
  beams.instanceMatrix.needsUpdate = true;
  beams.computeBoundingSphere();
  scene.add(beams);

  // Containment Walls
  const wallTex = track(createWallPanelTexture(maxAniso));
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wallTex,
      roughness: 0.65,
      metalness: 0.35,
    })
  );

  const addWall = (x: number, z: number, w: number, h: number, d: number) => {
    const geo = track(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(x, h / 2, z);
    mesh.receiveShadow = !isSoftwareGl;
    scene.add(mesh);
  };

  // South, West, East outer walls
  addWall(0, 12.8, 44, 8.4, 1.2);
  addWall(-21.1, -4.5, 1.4, 8.4, 36);
  addWall(21.1, -4.5, 1.4, 8.4, 36);
  // North walls flanking Exit Door opening (-3.4 to 3.4)
  addWall(-12.5, -20.6, 18.2, 8.4, 1.2);
  addWall(12.5, -20.6, 18.2, 8.4, 1.2);
  // Header lintel above Exit Doorway
  addWall(0, -20.6, 6.8, 3.8, 1.2);
  // Exit Alcove walls & back wall
  addWall(-3.7, -23.2, 1.0, 8.4, 5.6);
  addWall(3.7, -23.2, 1.0, 8.4, 5.6);
  addWall(0, -25.9, 8.4, 8.4, 1.0);

  // Structural Pillars with base plinths & glowing trim
  const pillarPositions: [number, number][] = [
    [-7.5, -12.0],
    [7.5, -12.0],
    [-8.0, 9.5],
    [8.0, 9.5],
  ];
  const pillarMat = track(
    new THREE.MeshStandardMaterial({ color: 0x26303d, roughness: 0.45, metalness: 0.65 })
  );
  const trimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.8,
      roughness: 0.25,
      metalness: 0.4,
    })
  );
  for (const [px, pz] of pillarPositions) {
    const grp = new THREE.Group();
    grp.position.set(px, 0, pz);
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.4, 1.5)), pillarMat);
    base.position.y = 0.2;
    const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 7.6, 1.1)), pillarMat);
    shaft.position.y = 4.2;
    shaft.castShadow = !isSoftwareGl;
    const band = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.14, 1.18)), trimMat);
    band.position.y = 2.4;
    grp.add(base, shaft, band, createContactShadow(1.2));
    scene.add(grp);
  }

  // Exit Blast Doors (framed by solid jambs)
  const doorMat = track(
    new THREE.MeshStandardMaterial({ color: 0x283240, roughness: 0.38, metalness: 0.78 })
  );
  const doorGeo = track(new THREE.BoxGeometry(3.3, 4.5, 0.35));
  const exitLeftDoor = new THREE.Mesh(doorGeo, doorMat);
  exitLeftDoor.position.set(-1.65, 2.25, -20.5);
  const exitRightDoor = new THREE.Mesh(doorGeo, doorMat);
  exitRightDoor.position.set(1.65, 2.25, -20.5);
  scene.add(exitLeftDoor, exitRightDoor);

  const exitSignTex = track(createSignTexture('FACILITY EXIT', 'PASS ALL 5 ZONES TO UNLOCK', '#76B900', maxAniso));
  const exitSignMat = track(
    new THREE.MeshStandardMaterial({
      map: exitSignTex,
      emissive: 0xffffff,
      emissiveMap: exitSignTex,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    })
  );
  const exitSign = new THREE.Mesh(track(new THREE.PlaneGeometry(4.6, 1.3)), exitSignMat);
  exitSign.position.set(0, 5.4, -19.9);
  scene.add(exitSign);

  // Glowing floor exit pad inside alcove
  const exitPadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x76b900,
      emissive: 0x76b900,
      emissiveIntensity: 1.2,
      roughness: 0.3,
    })
  );
  const exitPad = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.05, 2.2)), exitPadMat);
  exitPad.position.set(0, 0.025, -23.5);
  scene.add(exitPad);

  // Upper Glass Specter Catwalk & Composite 5-Part Spy Silhouette
  const catwalkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e2631, roughness: 0.4, metalness: 0.75 })
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      roughness: 0.1,
      metalness: 0.1,
      transmission: isSoftwareGl ? 0 : 0.65,
      transparent: true,
      opacity: isSoftwareGl ? 0.35 : 0.85,
      depthWrite: false,
    })
  );

  // Build catwalk deck segments connecting spy waypoints at y = 4.5
  for (let i = 0; i < SPY_CATWALK_WAYPOINTS.length - 1; i++) {
    const a = SPY_CATWALK_WAYPOINTS[i];
    const b = SPY_CATWALK_WAYPOINTS[i + 1];
    const len = a.distanceTo(b);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const angle = Math.atan2(b.x - a.x, b.z - a.z);

    const seg = new THREE.Group();
    seg.position.set(mid.x, 4.5, mid.z);
    seg.rotation.y = angle;
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.18, len + 0.6)), catwalkMat);
    const railL = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.9, len)), glassMat);
    railL.position.set(-0.75, 0.54, 0);
    const railR = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.9, len)), glassMat);
    railR.position.set(0.75, 0.54, 0);
    seg.add(deck, railL, railR);
    scene.add(seg);
  }

  // Spy Silhouette Composite Model (5 parts, bottom-center pivoted on catwalk)
  const spyGroup = new THREE.Group();
  const spyCloakMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.78, metalness: 0.15 })
  );
  const spyTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.1,
      roughness: 0.25,
      metalness: 0.4,
    })
  );
  const spyLower = new THREE.Mesh(track(new THREE.ConeGeometry(0.38, 1.05, 12)), spyCloakMat);
  spyLower.position.y = 0.525;
  const spyTorso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.3, 0.55, 12)), spyCloakMat);
  spyTorso.position.y = 1.2;
  const spyHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 16, 12)), spyCloakMat);
  spyHead.position.y = 1.62;
  const spyVisor = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.06, 0.16)), spyTrimMat);
  spyVisor.position.set(0, 1.63, 0.12);
  const spyBeacon = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.12, 0)), spyTrimMat);
  spyBeacon.position.y = 2.02;
  spyGroup.add(spyLower, spyTorso, spyHead, spyVisor, spyBeacon);
  spyGroup.position.copy(SPY_CATWALK_WAYPOINTS[0]);
  scene.add(spyGroup);

  // Central Layered Blackwell-Inspired GPU Assembly Landmark (0, 0, 0)
  const gpuGroup = new THREE.Group();
  gpuGroup.position.set(0, 0, 0);
  const pedMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1a222d, roughness: 0.55, metalness: 0.6 })
  );
  const pedBase = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.9, 0.45, 8)), pedMat);
  pedBase.position.y = 0.225;
  const pedDeck = new THREE.Mesh(track(new THREE.CylinderGeometry(2.2, 2.5, 0.5, 8)), pedMat);
  pedDeck.position.y = 0.7;
  gpuGroup.add(pedBase, pedDeck, createContactShadow(3.1));

  // Layer 1: PCB Substrate (lights up on Mission 1)
  const pcbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2c1e,
      emissive: 0x000000,
      emissiveIntensity: 0.6,
      roughness: 0.45,
      metalness: 0.35,
    })
  );
  const pcbMesh = new THREE.Mesh(track(new THREE.BoxGeometry(3.1, 0.22, 2.2)), pcbMat);
  pcbMesh.position.y = 1.12;
  gpuGroup.add(pcbMesh);

  // Layer 2: Cooling Manifold (visible / highlighted on Mission 2)
  const coolingGroup = new THREE.Group();
  const aluMat = track(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.25, metalness: 0.88 })
  );
  const coolantMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  const frameOuter = new THREE.Mesh(track(new THREE.BoxGeometry(3.25, 0.18, 2.35)), aluMat);
  frameOuter.position.y = 1.32;
  const pipeL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 12)), coolantMat);
  pipeL.rotation.z = Math.PI / 2;
  pipeL.position.set(0, 1.44, -0.82);
  const pipeR = pipeL.clone();
  pipeR.position.set(0, 1.44, 0.82);
  coolingGroup.add(frameOuter, pipeL, pipeR);
  gpuGroup.add(coolingGroup);

  // Layer 3: Dual Compute Chiplets (Mission 3)
  const coresGroup = new THREE.Group();
  const dieMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x76b900,
      emissive: 0x4d7c0f,
      emissiveIntensity: 0.7,
      roughness: 0.22,
      metalness: 0.75,
    })
  );
  const dieL = new THREE.Mesh(track(new THREE.BoxGeometry(1.05, 0.26, 1.2)), dieMat);
  dieL.position.set(-0.72, 1.56, 0);
  const dieR = new THREE.Mesh(track(new THREE.BoxGeometry(1.05, 0.26, 1.2)), dieMat);
  dieR.position.set(0.72, 1.56, 0);
  coresGroup.add(dieL, dieR);
  gpuGroup.add(coresGroup);

  // Layer 4: High-Speed Interconnect Bridge (Mission 4)
  const bridgeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.0,
      roughness: 0.2,
      metalness: 0.5,
    })
  );
  const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.14, 0.75)), bridgeMat);
  bridge.position.set(0, 1.72, 0);
  gpuGroup.add(bridge);

  // Layer 5: Top Blackwell-Inspired Shroud & Holographic Ring (Mission 5)
  const shroudGroup = new THREE.Group();
  const shroudMat = track(
    new THREE.MeshStandardMaterial({ color: 0x111822, roughness: 0.3, metalness: 0.85 })
  );
  const shroudTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.2, 1.9)), shroudMat);
  shroudTop.position.y = 1.96;
  const sealMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x76b900,
      emissive: 0x76b900,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    })
  );
  const holoRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.85, 0.05, 12, 32)), sealMat);
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.y = 2.35;
  shroudGroup.add(shroudTop, holoRing);
  gpuGroup.add(shroudGroup);
  scene.add(gpuGroup);

  // Build the 5 Production Zones + Interactive Consoles + Floor Conduits
  const interactables: THREE.Object3D[] = [];
  const zones = new Map<number, ZoneVisualHandle>();

  const consoleBaseMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1f2835, roughness: 0.45, metalness: 0.7 })
  );
  const bezelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0f141b, roughness: 0.35, metalness: 0.8 })
  );

  for (const layout of ZONE_LAYOUTS) {
    const mission = MISSIONS.find((m) => m.id === layout.id)!;

    // 1. Floor Conduit connecting Zone Console to Central GPU Assembly (offset y=0.025)
    const conduitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(layout.consolePos.x, 0.03, layout.consolePos.z),
      new THREE.Vector3(layout.consolePos.x * 0.55, 0.03, layout.consolePos.z * 0.55),
      new THREE.Vector3(0, 0.03, 0),
    ]);
    const conduitGeo = track(new THREE.TubeGeometry(conduitCurve, 20, 0.09, 8, false));
    const conduitMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x263242,
        emissive: 0x000000,
        emissiveIntensity: 0.9,
        roughness: 0.3,
        metalness: 0.6,
      })
    );
    scene.add(new THREE.Mesh(conduitGeo, conduitMat));

    // 2. Overhead Zone Architectural Banner Sign
    const signTex = track(
      createSignTexture(`ZONE ${layout.id}: ${layout.name.toUpperCase()}`, mission.concept, '#38BDF8', maxAniso)
    );
    const signMat = track(
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: 0xffffff,
        emissiveMap: signTex,
        emissiveIntensity: 0.55,
        roughness: 0.3,
      })
    );
    const signMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(4.0, 0.85)), signMat);
    signMesh.position.set(layout.bayCenter.x, 3.45, layout.bayCenter.z);
    signMesh.lookAt(0, 3.45, 0);
    scene.add(signMesh);

    // 3. Composite 6-Part Engineering Terminal Console
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(layout.consolePos.x, 0, layout.consolePos.z);
    consoleGroup.rotation.y = layout.consoleYaw;

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.16, 1.0)), consoleBaseMat);
    plinth.position.y = 0.08;
    const stand = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.95, 0.55)), consoleBaseMat);
    stand.position.y = 0.63;
    const desk = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.1, 0.85)), bezelMat);
    desk.position.set(0, 1.12, 0.08);
    desk.rotation.x = 0.15;

    const monitorHousing = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.95, 0.14)), bezelMat);
    monitorHousing.position.set(0, 1.68, -0.18);
    monitorHousing.rotation.x = -0.14;

    const screenTex = track(createScreenTexture(layout.id, mission.methodName, false, maxAniso));
    const screenMat = track(
      new THREE.MeshStandardMaterial({
        map: screenTex,
        emissive: 0xffffff,
        emissiveMap: screenTex,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      })
    );
    const screenMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.24, 0.8)), screenMat);
    screenMesh.position.set(0, 1.68, -0.1);
    screenMesh.rotation.x = -0.14;

    const beaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    );
    const beaconMesh = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.16, 0)), beaconMat);
    beaconMesh.position.set(0, 2.45, -0.2);

    // Invisible raycast proxy box for fast picking
    const proxy = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.8, 2.6, 1.4)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    proxy.position.set(0, 1.3, 0);
    proxy.userData = { zoneId: layout.id };
    interactables.push(proxy);

    consoleGroup.add(
      plinth,
      stand,
      desk,
      monitorHousing,
      screenMesh,
      beaconMesh,
      proxy,
      createContactShadow(1.2)
    );
    scene.add(consoleGroup);

    const handle: ZoneVisualHandle = {
      id: layout.id,
      screenMat,
      conduitMat,
      beaconMat,
      beaconMesh,
    };

    // 4. Zone-Specific 3D Props
    if (layout.id === 1) {
      // Three circuit tiles beside Zone 1 console
      handle.tiles = [];
      for (let t = 0; t < 3; t++) {
        const tileMat = track(
          new THREE.MeshStandardMaterial({
            color: t < 2 ? 0x76b900 : 0x1e293b,
            emissive: t < 2 ? 0x4d7c0f : 0x000000,
            emissiveIntensity: 0.9,
            roughness: 0.35,
          })
        );
        const tile = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.14, 1.1)), tileMat);
        tile.position.set(layout.bayCenter.x - 2.4 + t * 1.4, 0.08, layout.bayCenter.z - 2.3);
        scene.add(tile);
        handle.tiles.push(tileMat);
      }
    } else if (layout.id === 2) {
      // Dual Cooling Towers + Turbine Fans
      handle.turbineMeshes = [];
      const coolingRingMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
          roughness: 0.3,
        })
      );
      handle.coolingRingMat = coolingRingMat;
      for (const offset of [-1.5, 1.5]) {
        const tower = new THREE.Group();
        tower.position.set(layout.bayCenter.x + offset, 0, layout.bayCenter.z - 2.4);
        const cyl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.65, 2.8, 16)), aluMat);
        cyl.position.y = 1.4;
        const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.62, 0.06, 10, 24)), coolingRingMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 2.4;
        const fan = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.08, 0.16)), trimMat);
        fan.position.y = 2.85;
        tower.add(cyl, ring, fan, createContactShadow(0.8));
        scene.add(tower);
        handle.turbineMeshes.push(fan);
      }
    } else if (layout.id === 3) {
      // 3 Core Pedestals [1, 0, 1] + Overhead Gantry Arm
      handle.coreMats = [];
      const bits = [1, 0, 1];
      for (let c = 0; c < 3; c++) {
        const active = bits[c] === 1;
        const cMat = track(
          new THREE.MeshStandardMaterial({
            color: active ? 0x38bdf8 : 0x1e293b,
            emissive: active ? 0x0284c7 : 0x000000,
            emissiveIntensity: 0.7,
            roughness: 0.3,
            metalness: 0.5,
          })
        );
        const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.9, 0.85)), consoleBaseMat);
        ped.position.set(layout.bayCenter.x - 2.2 + c * 1.2, 0.45, layout.bayCenter.z + 2.5);
        const core = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.55, 0.55)), cMat);
        core.position.set(layout.bayCenter.x - 2.2 + c * 1.2, 1.22, layout.bayCenter.z + 2.5);
        scene.add(ped, core);
        handle.coreMats.push(cMat);
      }
      const gantry = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.25, 0.35)), aluMat);
      gantry.position.set(layout.bayCenter.x - 1.0, 2.7, layout.bayCenter.z + 2.5);
      scene.add(gantry);
      handle.gantryArm = gantry;
    } else if (layout.id === 4) {
      // Elevated Packet Bus Tube + Moving Packets
      const pCurve = new THREE.LineCurve3(
        new THREE.Vector3(layout.bayCenter.x - 2.4, 2.2, layout.bayCenter.z + 2.4),
        new THREE.Vector3(layout.bayCenter.x + 2.4, 2.2, layout.bayCenter.z + 2.4)
      );
      const packetTubeMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.5,
        })
      );
      scene.add(new THREE.Mesh(track(new THREE.TubeGeometry(pCurve, 8, 0.16, 10, false)), packetTubeMat));
      handle.packetTubeMat = packetTubeMat;
      handle.packetMeshes = [];
      for (let p = 0; p < 3; p++) {
        const pkt = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.18, 12, 10)),
          track(
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x38bdf8,
              emissiveIntensity: 1.0,
            })
          )
        );
        pkt.position.set(layout.bayCenter.x - 2.0 + p * 1.4, 2.2, layout.bayCenter.z + 2.4);
        scene.add(pkt);
        handle.packetMeshes.push(pkt);
      }
    } else if (layout.id === 5) {
      // 5 Checksum Bridge Segments before Exit Door
      handle.checksumSegMats = [];
      for (let s = 0; s < 5; s++) {
        const sMat = track(
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            emissive: 0x000000,
            emissiveIntensity: 0.9,
            roughness: 0.35,
          })
        );
        const seg = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.12, 0.9)), sMat);
        seg.position.set(-2.2 + s * 1.1, 0.06, -18.2);
        scene.add(seg);
        handle.checksumSegMats.push(sMat);
      }
    }

    zones.set(layout.id, handle);
  }

  return {
    interactables,
    zones,
    gpuLayers: {
      pcbMat,
      coolingGroup,
      coresGroup,
      bridgeMat,
      shroudGroup,
      holoRing,
    },
    spyGroup,
    spyTargetIndex: 0,
    spyWaypoints: SPY_CATWALK_WAYPOINTS,
    exitLeftDoor,
    exitRightDoor,
    exitSignMat,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function syncFactoryVisualState(
  handles: FactoryWorldHandles,
  completedMissions: Record<number, boolean>,
  unlockedMissions: Record<number, boolean>,
  currentMissionId: number,
  renderer: THREE.WebGLRenderer
): number {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  let completedCount = 0;

  for (const m of MISSIONS) {
    const done = Boolean(completedMissions[m.id]);
    const unlocked = Boolean(unlockedMissions[m.id]);
    if (done) completedCount++;

    const z = handles.zones.get(m.id);
    if (!z) continue;

    // Update terminal screen canvas if completion changed
    if (z.screenMat.userData.lastDone !== done) {
      z.screenMat.userData.lastDone = done;
      const newTex = createScreenTexture(m.id, m.methodName, done, maxAniso);
      z.screenMat.map?.dispose();
      z.screenMat.map = newTex;
      z.screenMat.emissiveMap = newTex;
      z.screenMat.needsUpdate = true;
    }

    // Floor conduit glow
    z.conduitMat.emissive.setHex(done ? (m.id % 2 === 1 ? 0x76b900 : 0x0ea5e9) : 0x000000);
    z.conduitMat.color.setHex(done ? (m.id % 2 === 1 ? 0x84cc16 : 0x38bdf8) : 0x263242);

    // Beacon color
    if (done) {
      z.beaconMat.color.setHex(0x76b900);
      z.beaconMat.emissive.setHex(0x76b900);
    } else if (m.id === currentMissionId || unlocked) {
      z.beaconMat.color.setHex(0x38bdf8);
      z.beaconMat.emissive.setHex(0x0ea5e9);
    } else {
      z.beaconMat.color.setHex(0x475569);
      z.beaconMat.emissive.setHex(0x000000);
    }

    // Zone-specific updates
    if (z.tiles) {
      z.tiles[2].color.setHex(done ? 0x76b900 : 0x1e293b);
      z.tiles[2].emissive.setHex(done ? 0x4d7c0f : 0x000000);
    }
    if (z.coolingRingMat) {
      z.coolingRingMat.color.setHex(done ? 0x76b900 : 0xf59e0b);
      z.coolingRingMat.emissive.setHex(done ? 0x76b900 : 0xf59e0b);
    }
    if (z.coreMats) {
      z.coreMats[0].color.setHex(done ? 0x76b900 : 0x38bdf8);
      z.coreMats[0].emissive.setHex(done ? 0x4d7c0f : 0x0284c7);
      z.coreMats[2].color.setHex(done ? 0x76b900 : 0x38bdf8);
      z.coreMats[2].emissive.setHex(done ? 0x4d7c0f : 0x0284c7);
    }
    if (z.gantryArm) {
      z.gantryArm.position.y = done ? 1.85 : 2.7;
    }
    if (z.checksumSegMats) {
      z.checksumSegMats.forEach((mat, idx) => {
        const lit = done || idx < completedCount;
        mat.color.setHex(lit ? 0x76b900 : 0x1e293b);
        mat.emissive.setHex(lit ? 0x4d7c0f : 0x000000);
      });
    }
  }

  // Update Central Blackwell-Inspired GPU Assembly layers
  const m1 = Boolean(completedMissions[1]);
  const m2 = Boolean(completedMissions[2]);
  const m3 = Boolean(completedMissions[3]);
  const m4 = Boolean(completedMissions[4]);
  const m5 = Boolean(completedMissions[5]);

  handles.gpuLayers.pcbMat.emissive.setHex(m1 ? 0x365314 : 0x000000);
  handles.gpuLayers.coolingGroup.visible = m2;
  handles.gpuLayers.coresGroup.visible = m3;
  handles.gpuLayers.bridgeMat.emissiveIntensity = m4 ? 1.3 : 0.15;
  handles.gpuLayers.shroudGroup.visible = m5;

  handles.spyTargetIndex = completedCount;
  return completedCount;
}

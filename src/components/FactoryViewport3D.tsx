import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildStaticColliders,
  findNearestConsole,
  isPlayerInExitZone,
  PLAYER_EYE_HEIGHT,
  PLAYER_SPAWN,
  resolvePlayerMovement,
  ZONE_LAYOUTS,
} from '../game3d/collision';
import {
  buildFactoryWorld,
  syncFactoryVisualState,
  type FactoryWorldHandles,
} from '../game3d/worldBuilder';

export interface TeleportCommand {
  zoneId: number;
  nonce: number;
}

interface FactoryViewport3DProps {
  isPlaying: boolean;
  terminalOpen: boolean;
  reduceMotion: boolean;
  completedMissions: Record<number, boolean>;
  unlockedMissions: Record<number, boolean>;
  currentMissionId: number;
  teleportCmd: TeleportCommand | null;
  dockCollapsed?: boolean;
  onOpenZoneTerminal: (zoneId: number) => void;
  onReachExit: () => void;
  onNearbyZoneChange: (zoneId: number | null, unlocked: boolean) => void;
}

// Reusable scratch math objects (zero allocations inside render loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _ndcCenter = new THREE.Vector2(0, 0);
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function FactoryViewport3D({
  isPlaying,
  terminalOpen,
  reduceMotion,
  completedMissions,
  unlockedMissions,
  currentMissionId,
  teleportCmd,
  dockCollapsed = false,
  onOpenZoneTerminal,
  onReachExit,
  onNearbyZoneChange,
}: FactoryViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);

  // Latest props mirrored to refs so WebGL mount effect stays stable
  const isPlayingRef = useRef(isPlaying);
  const terminalOpenRef = useRef(terminalOpen);
  const reduceMotionRef = useRef(reduceMotion);
  const completedRef = useRef(completedMissions);
  const unlockedRef = useRef(unlockedMissions);
  const currentMissionRef = useRef(currentMissionId);
  const onOpenTerminalRef = useRef(onOpenZoneTerminal);
  const onReachExitRef = useRef(onReachExit);
  const onNearbyZoneChangeRef = useRef(onNearbyZoneChange);

  isPlayingRef.current = isPlaying;
  terminalOpenRef.current = terminalOpen;
  reduceMotionRef.current = reduceMotion;
  completedRef.current = completedMissions;
  unlockedRef.current = unlockedMissions;
  currentMissionRef.current = currentMissionId;
  onOpenTerminalRef.current = onOpenZoneTerminal;
  onReachExitRef.current = onReachExit;
  onNearbyZoneChangeRef.current = onNearbyZoneChange;

  const playerStateRef = useRef({
    x: PLAYER_SPAWN.x,
    z: PLAYER_SPAWN.z,
    yaw: PLAYER_SPAWN.yaw,
    pitch: -0.05,
    bobPhase: 0,
    exitTriggered: false,
  });

  const virtualMoveRef = useRef({ forward: 0, turn: 0 });
  const handlesRef = useRef<FactoryWorldHandles | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  // Sync 3D visual state whenever mission completions or selection change
  useEffect(() => {
    if (handlesRef.current && rendererRef.current) {
      syncFactoryVisualState(
        handlesRef.current,
        completedMissions,
        unlockedMissions,
        currentMissionId,
        rendererRef.current
      );
    }
  }, [completedMissions, unlockedMissions, currentMissionId]);

  // Teleport / quick-travel to stand in front of a zone console
  useEffect(() => {
    if (!teleportCmd) return;
    const layout = ZONE_LAYOUTS.find((z) => z.id === teleportCmd.zoneId);
    if (!layout) return;

    // Stand 2.7m in front of the console facing it cleanly
    const toCenter = new THREE.Vector2(-layout.consolePos.x, -layout.consolePos.z).normalize();
    const standX = layout.consolePos.x + toCenter.x * 2.7;
    const standZ = layout.consolePos.z + toCenter.y * 2.7;
    const lookYaw = Math.atan2(standX - layout.consolePos.x, standZ - layout.consolePos.z);

    playerStateRef.current.x = standX;
    playerStateRef.current.z = standZ;
    playerStateRef.current.yaw = lookYaw;
    playerStateRef.current.pitch = -0.06;
  }, [teleportCmd]);

  // Release pointer lock and clear input when terminal opens
  useEffect(() => {
    if (terminalOpen && typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [terminalOpen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser. Use the Simplified 2D Map toggle.');
      return;
    }

    rendererRef.current = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f15);
    scene.fog = new THREE.FogExp2(0x0b0f15, 0.018);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      68,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      120
    );
    camera.rotation.order = 'YXZ';

    // Warm/Cool 3-point lighting rig (1 shadow caster max)
    const hemi = new THREE.HemisphereLight(0x8ec5ff, 0x1a1e24, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.45);
    keyLight.position.set(10, 16, 10);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -22;
      keyLight.shadow.camera.right = 22;
      keyLight.shadow.camera.top = 22;
      keyLight.shadow.camera.bottom = -22;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 45;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-12, 8, -18);
    scene.add(rimLight);

    const centralLight = new THREE.PointLight(0x76b900, 2.5, 18, 1.5);
    centralLight.position.set(0, 3.6, 0);
    scene.add(centralLight);

    const worldHandles = buildFactoryWorld(scene, renderer, isSoftwareGl);
    handlesRef.current = worldHandles;
    syncFactoryVisualState(
      worldHandles,
      completedRef.current,
      unlockedRef.current,
      currentMissionRef.current,
      renderer
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Input state
    const keys = new Set<string>();
    let dragging = false;
    let dragMoved = false;
    let lastX = 0;
    let lastY = 0;
    const raycaster = new THREE.Raycaster();
    let lastNearbyId: number | null = null;
    let lastNearbyUnlocked = false;
    let doorOpenProgress = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (terminalOpenRef.current || !isPlayingRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      keys.add(e.code);
      if (e.code === 'KeyF') {
        const near = findNearestConsole(
          playerStateRef.current.x,
          playerStateRef.current.z,
          (id) => Boolean(unlockedRef.current[id])
        );
        if (near && near.unlocked) {
          e.preventDefault();
          onOpenTerminalRef.current(near.zone.id);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const clearInputs = () => {
      keys.clear();
      dragging = false;
      virtualMoveRef.current.forward = 0;
      virtualMoveRef.current.turn = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (terminalOpenRef.current || !isPlayingRef.current) return;
      dragging = true;
      dragMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (terminalOpenRef.current || !isPlayingRef.current) return;
      if (document.pointerLockElement === renderer.domElement) {
        playerStateRef.current.yaw -= e.movementX * 0.0024;
        playerStateRef.current.pitch = THREE.MathUtils.clamp(
          playerStateRef.current.pitch - e.movementY * 0.0022,
          -0.85,
          0.85
        );
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;
      lastX = e.clientX;
      lastY = e.clientY;
      playerStateRef.current.yaw -= dx * 0.0045;
      playerStateRef.current.pitch = THREE.MathUtils.clamp(
        playerStateRef.current.pitch - dy * 0.0038,
        -0.85,
        0.85
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (!dragMoved && !terminalOpenRef.current && isPlayingRef.current) {
        // Click-pick 3D console!
        const rect = renderer.domElement.getBoundingClientRect();
        if (document.pointerLockElement === renderer.domElement) {
          raycaster.setFromCamera(_ndcCenter, camera);
        } else {
          _pointerNdc.set(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1
          );
          raycaster.setFromCamera(_pointerNdc, camera);
        }
        const hits = raycaster.intersectObjects(worldHandles.interactables, false);
        if (hits.length > 0 && hits[0].distance <= 9.5) {
          const zId = hits[0].object.userData.zoneId as number;
          if (unlockedRef.current[zId]) {
            onOpenTerminalRef.current(zId);
          }
        }
      }
    };

    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === renderer.domElement);
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context paused. You can switch to Simplified 2D Map anytime.');
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let titleOrbit = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now * 0.001;

      const exitOpen = Boolean(completedRef.current[5]);

      if (!isPlayingRef.current) {
        // Gentle orbital tour around the Central GPU Assembly on the title screen
        titleOrbit += (reduceMotionRef.current ? 0 : dt * 0.22);
        camera.position.set(Math.sin(titleOrbit) * 11, 4.2, Math.cos(titleOrbit) * 11);
        camera.lookAt(0, 1.5, 0);
      } else {
        const ps = playerStateRef.current;
        if (!terminalOpenRef.current) {
          // Turn with ArrowLeft/Right or Q/E or mobile turn
          const turnInput =
            (keys.has('ArrowLeft') || keys.has('KeyQ') ? 1 : 0) -
            (keys.has('ArrowRight') || keys.has('KeyE') ? 1 : 0) +
            virtualMoveRef.current.turn;
          ps.yaw += turnInput * 2.1 * dt;

          // Move forward/back/strafe
          const moveForward =
            (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
            (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) +
            virtualMoveRef.current.forward;
          const moveStrafe =
            (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);

          if (moveForward !== 0 || moveStrafe !== 0) {
            _forward.set(-Math.sin(ps.yaw), 0, -Math.cos(ps.yaw));
            _right.set(Math.cos(ps.yaw), 0, -Math.sin(ps.yaw));
            const moveLen = Math.hypot(moveForward, moveStrafe);
            const speed = 6.4 * dt;
            const dx =
              ((_forward.x * moveForward + _right.x * moveStrafe) / moveLen) * speed;
            const dz =
              ((_forward.z * moveForward + _right.z * moveStrafe) / moveLen) * speed;
            const resolved = resolvePlayerMovement(
              ps.x,
              ps.z,
              dx,
              dz,
              buildStaticColliders(exitOpen)
            );
            ps.x = resolved.x;
            ps.z = resolved.z;
            if (!reduceMotionRef.current) {
              ps.bobPhase += dt * 9.5;
            }
          }
        }

        const bobOffset = reduceMotionRef.current ? 0 : Math.sin(ps.bobPhase) * 0.035;
        camera.position.set(ps.x, PLAYER_EYE_HEIGHT + bobOffset, ps.z);
        camera.rotation.set(ps.pitch, ps.yaw, 0, 'YXZ');

        // Check nearby console proximity
        const near = findNearestConsole(ps.x, ps.z, (id) => Boolean(unlockedRef.current[id]));
        const nextNearId = near ? near.zone.id : null;
        const nextNearUnlocked = near ? near.unlocked : false;
        if (nextNearId !== lastNearbyId || nextNearUnlocked !== lastNearbyUnlocked) {
          lastNearbyId = nextNearId;
          lastNearbyUnlocked = nextNearUnlocked;
          onNearbyZoneChangeRef.current(nextNearId, nextNearUnlocked);
        }

        // Check if player walked into the opened Exit Alcove
        if (exitOpen && !ps.exitTriggered && isPlayerInExitZone(ps.x, ps.z)) {
          ps.exitTriggered = true;
          onReachExitRef.current();
        }

        // Sync attributes for automated test verification
        document.body.dataset.playerX = ps.x.toFixed(1);
        document.body.dataset.playerZ = ps.z.toFixed(1);
        document.body.dataset.nearZone = nextNearId ? String(nextNearId) : '';
      }

      // World animations (respecting Reduce Motion)
      const motionScale = reduceMotionRef.current ? 0 : 1;

      // Spy smoothly glides along the upper catwalk to the checkpoint matching completed missions
      const targetWp = worldHandles.spyWaypoints[
        Math.min(worldHandles.spyTargetIndex, worldHandles.spyWaypoints.length - 1)
      ];
      const dampFactor = 1 - Math.exp(-3.2 * dt);
      worldHandles.spyGroup.position.lerp(targetWp, motionScale ? dampFactor : 1);
      worldHandles.spyGroup.lookAt(0, worldHandles.spyGroup.position.y, 0);

      // Exit doors slide open smoothly when Mission 5 passes
      const targetDoorOpen = exitOpen ? 1 : 0;
      doorOpenProgress = THREE.MathUtils.damp(doorOpenProgress, targetDoorOpen, 4.5, dt);
      worldHandles.exitLeftDoor.position.x = -1.65 - doorOpenProgress * 2.9;
      worldHandles.exitRightDoor.position.x = 1.65 + doorOpenProgress * 2.9;

      // Rotating holo ring & zone props
      if (motionScale) {
        worldHandles.gpuLayers.holoRing.rotation.z = t * 0.8;
        worldHandles.zones.forEach((z) => {
          z.beaconMesh.rotation.y = t * 1.4;
          if (z.turbineMeshes) {
            const fanSpeed = completedRef.current[2] ? 5.5 : 1.2;
            z.turbineMeshes.forEach((f) => {
              f.rotation.y = t * fanSpeed;
            });
          }
          if (z.packetMeshes) {
            const layout = ZONE_LAYOUTS.find((l) => l.id === 4)!;
            const speed = completedRef.current[4] ? 2.2 : 0.7;
            z.packetMeshes.forEach((pkt, idx) => {
              const phase = ((t * speed + idx * 0.33) % 1) * 4.4 - 2.2;
              pkt.position.x = layout.bayCenter.x + phase;
            });
          }
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      envTarget.dispose();
      worldHandles.dispose();
      renderer.dispose();
      handlesRef.current = null;
      rendererRef.current = null;
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#0E1116] p-6 text-center">
        <div className="max-w-md rounded-xl border border-[#2A3340] bg-[#161B22] p-5 space-y-2">
          <p className="text-sm font-semibold text-[#FCD34D]">3D View Unavailable</p>
          <p className="text-xs text-[#CBD5E1]">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#0B0F15]">
      <div ref={mountRef} className="h-full w-full" data-testid="three-viewport" />

      {/* Center First-Person Reticle */}
      {isPlaying && !terminalOpen && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
        >
          <div className="h-2.5 w-2.5 rounded-full border-2 border-[#F0F4F8]/80 bg-[#76B900]/40" />
        </div>
      )}

      {/* Optional Pointer-Lock FPS Toggle & Touch Steering Controls */}
      {isPlaying && !terminalOpen && (
        <>
          <div className="hidden md:flex items-center gap-2 absolute top-16 right-4 z-20">
            <button
              type="button"
              onClick={() => {
                const canvas = rendererRef.current?.domElement;
                if (!canvas) return;
                if (document.pointerLockElement === canvas) {
                  document.exitPointerLock?.();
                } else {
                  canvas.requestPointerLock?.();
                }
              }}
              className="rounded-lg border border-[#2A3340] bg-[#0E1116]/90 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white hover:border-[#38BDF8]"
            >
              {pointerLocked ? 'Mouse Locked (Esc to free)' : 'Drag to Look · Lock Mouse'}
            </button>
          </div>

          {/* Compact Mobile/Touch Movement Controls */}
          <div
            aria-label="Touch movement controls"
            className={`md:hidden absolute ${
              dockCollapsed ? 'bottom-16' : 'bottom-[260px]'
            } right-3 z-20 grid grid-cols-3 gap-1.5`}
          >
            <div />
            <button
              type="button"
              aria-label="Walk forward"
              onPointerDown={() => (virtualMoveRef.current.forward = 1)}
              onPointerUp={() => (virtualMoveRef.current.forward = 0)}
              onPointerLeave={() => (virtualMoveRef.current.forward = 0)}
              className="h-11 w-11 rounded-lg border border-[#2A3340] bg-[#12171E]/95 text-sm font-bold text-[#F0F4F8]"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label="Turn left"
              onPointerDown={() => (virtualMoveRef.current.turn = 1)}
              onPointerUp={() => (virtualMoveRef.current.turn = 0)}
              onPointerLeave={() => (virtualMoveRef.current.turn = 0)}
              className="h-11 w-11 rounded-lg border border-[#2A3340] bg-[#12171E]/95 text-sm font-bold text-[#F0F4F8]"
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Walk backward"
              onPointerDown={() => (virtualMoveRef.current.forward = -1)}
              onPointerUp={() => (virtualMoveRef.current.forward = 0)}
              onPointerLeave={() => (virtualMoveRef.current.forward = 0)}
              className="h-11 w-11 rounded-lg border border-[#2A3340] bg-[#12171E]/95 text-sm font-bold text-[#F0F4F8]"
            >
              ▼
            </button>
            <button
              type="button"
              aria-label="Turn right"
              onPointerDown={() => (virtualMoveRef.current.turn = -1)}
              onPointerUp={() => (virtualMoveRef.current.turn = 0)}
              onPointerLeave={() => (virtualMoveRef.current.turn = 0)}
              className="h-11 w-11 rounded-lg border border-[#2A3340] bg-[#12171E]/95 text-sm font-bold text-[#F0F4F8]"
            >
              ▶
            </button>
          </div>
        </>
      )}
    </div>
  );
}

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { VoxelAvatar } from './DefaultArtwork';

export interface Player3DProps {
  skinUrl: string;
  width: number;
  height: number;
  interactive: boolean;
  paused: boolean;
  /** Additional Y rotation in radians driven by the editor spin handle */
  yawOffset?: number;
}

const DEFAULT_YAW = -0.22;
const FOV_DEG = 32;

function setBoxSkinUVs(
  geometry: THREE.BoxGeometry,
  u: number,
  v: number,
  w: number,
  h: number,
  d: number,
  texW = 64,
  texH = 64,
) {
  const uvAttr = geometry.attributes.uv as THREE.BufferAttribute;

  // BoxGeometry face order: 0 +X (left), 1 -X (right), 2 +Y (top), 3 -Y (bottom), 4 +Z (front), 5 -Z (back).
  const rects: Array<[number, number, number, number]> = [
    [u + d + w, v + d, d, h],
    [u, v + d, d, h],
    [u + d, v, w, d],
    [u + d + w, v, w, d],
    [u + d, v + d, w, h],
    [u + d + w + d, v + d, w, h],
  ];

  rects.forEach(([rx, ry, rw, rh], faceIndex) => {
    const u0 = rx / texW;
    const u1 = (rx + rw) / texW;
    const v1 = 1 - ry / texH;
    const v0 = 1 - (ry + rh) / texH;
    const base = faceIndex * 4;
    uvAttr.setXY(base + 0, u0, v1);
    uvAttr.setXY(base + 1, u1, v1);
    uvAttr.setXY(base + 2, u0, v0);
    uvAttr.setXY(base + 3, u1, v0);
  });

  uvAttr.needsUpdate = true;
}

function makeSkinBox(
  w: number,
  h: number,
  d: number,
  u: number,
  v: number,
  material: THREE.Material,
  inflate = 0,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w + inflate * 2, h + inflate * 2, d + inflate * 2);
  setBoxSkinUVs(geo, u, v, w, h, d);
  return new THREE.Mesh(geo, material);
}

function normalizeSkinImage(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth || 64;
  const h = img.naturalHeight || 64;

  // Upgrade legacy 64x32 skins into 64x64 layout so left limbs mirror right limbs.
  if (w > 0 && h > 0 && Math.abs(w / h - 2) < 0.05) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = w;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);
      const s = w / 64;
      ctx.drawImage(img, 0, 16 * s, 16 * s, 16 * s, 16 * s, 48 * s, 16 * s, 16 * s);
      ctx.drawImage(img, 40 * s, 16 * s, 16 * s, 16 * s, 32 * s, 48 * s, 16 * s, 16 * s);
    }
    return canvas;
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
  }
  return canvas;
}

interface CharacterRig {
  root: THREE.Group;
  headPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

function buildCharacterRig(texture: THREE.Texture): CharacterRig {
  const innerMat = new THREE.MeshLambertMaterial({
    map: texture,
    transparent: false,
    alphaTest: 0.1,
  });
  const outerMat = new THREE.MeshLambertMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
  });

  const disposables: Array<{ dispose: () => void }> = [innerMat, outerMat];
  const track = (mesh: THREE.Mesh) => {
    disposables.push(mesh.geometry);
    return mesh;
  };

  const root = new THREE.Group();

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 24, 0);
  const head = track(makeSkinBox(8, 8, 8, 0, 0, innerMat));
  head.position.set(0, 4, 0);
  const hat = track(makeSkinBox(8, 8, 8, 32, 0, outerMat, 0.5));
  hat.position.set(0, 4, 0);
  headPivot.add(head, hat);
  root.add(headPivot);

  const body = track(makeSkinBox(8, 12, 4, 16, 16, innerMat));
  body.position.set(0, 18, 0);
  const jacket = track(makeSkinBox(8, 12, 4, 16, 32, outerMat, 0.25));
  jacket.position.set(0, 18, 0);
  root.add(body, jacket);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-6, 22, 0);
  const rightArm = track(makeSkinBox(4, 12, 4, 40, 16, innerMat));
  rightArm.position.set(0, -4, 0);
  const rightSleeve = track(makeSkinBox(4, 12, 4, 40, 32, outerMat, 0.25));
  rightSleeve.position.set(0, -4, 0);
  rightArmPivot.add(rightArm, rightSleeve);
  root.add(rightArmPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(6, 22, 0);
  const leftArm = track(makeSkinBox(4, 12, 4, 32, 48, innerMat));
  leftArm.position.set(0, -4, 0);
  const leftSleeve = track(makeSkinBox(4, 12, 4, 48, 48, outerMat, 0.25));
  leftSleeve.position.set(0, -4, 0);
  leftArmPivot.add(leftArm, leftSleeve);
  root.add(leftArmPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(-2, 12, 0);
  const rightLeg = track(makeSkinBox(4, 12, 4, 0, 16, innerMat));
  rightLeg.position.set(0, -6, 0);
  const rightPants = track(makeSkinBox(4, 12, 4, 0, 32, outerMat, 0.25));
  rightPants.position.set(0, -6, 0);
  rightLegPivot.add(rightLeg, rightPants);
  root.add(rightLegPivot);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(2, 12, 0);
  const leftLeg = track(makeSkinBox(4, 12, 4, 16, 48, innerMat));
  leftLeg.position.set(0, -6, 0);
  const leftPants = track(makeSkinBox(4, 12, 4, 0, 48, outerMat, 0.25));
  leftPants.position.set(0, -6, 0);
  leftLegPivot.add(leftLeg, leftPants);
  root.add(leftLegPivot);

  return {
    root,
    headPivot,
    rightArmPivot,
    leftArmPivot,
    rightLegPivot,
    leftLegPivot,
    disposables,
  };
}

function updateCameraFraming(camera: THREE.PerspectiveCamera, width: number, height: number) {
  const aspect = Math.max(0.2, width / Math.max(1, height));
  camera.aspect = aspect;
  const halfTan = Math.tan((FOV_DEG * Math.PI) / 360);
  const distV = 17.5 / halfTan;
  const distH = 10.5 / (halfTan * aspect);
  const dist = Math.max(distV, distH) * 1.04;
  camera.position.set(0, 17, dist);
  camera.lookAt(0, 16.2, 0);
  camera.updateProjectionMatrix();
}

export function Player3D({
  skinUrl,
  width,
  height,
  interactive,
  paused,
  yawOffset = 0,
}: Player3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bufWidth = Math.max(64, Math.min(1024, Math.round(width)));
  const bufHeight = Math.max(64, Math.min(1024, Math.round(height)));
  const loadKey = `${skinUrl}\0${bufWidth}\0${bufHeight}`;
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const pausedRef = useRef(paused);
  const yawOffsetRef = useRef(yawOffset);
  const dragYawRef = useRef(0);
  const renderNowRef = useRef<(() => void) | null>(null);
  const dragStartXRef = useRef(0);
  const dragBaseYawRef = useRef(0);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
    yawOffsetRef.current = yawOffset;
    renderNowRef.current?.();
  }, [yawOffset, paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      queueMicrotask(() => {
        if (!cancelled) setErrorKey(loadKey);
      });
      return () => {
        cancelled = true;
      };
    }

    renderer.setPixelRatio(1);
    renderer.setSize(bufWidth, bufHeight, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV_DEG, bufWidth / bufHeight, 0.1, 300);
    updateCameraFraming(camera, bufWidth, bufHeight);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x7b8599, 1.55);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffaf0, 1.35);
    key.position.set(-22, 36, 44);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xcfdfff, 0.4);
    fill.position.set(28, 18, -18);
    scene.add(fill);

    let rafId = 0;
    let texture: THREE.CanvasTexture | null = null;
    let rig: CharacterRig | null = null;

    const applyPoseAndRender = () => {
      if (!rig) return;
      rig.root.rotation.y = DEFAULT_YAW + yawOffsetRef.current + dragYawRef.current;
      rig.root.position.y = 0;
      rig.headPivot.rotation.set(0, 0, 0);
      rig.rightArmPivot.rotation.set(0, 0, 0.045);
      rig.leftArmPivot.rotation.set(0, 0, -0.045);
      rig.rightLegPivot.rotation.set(0, 0, 0);
      rig.leftLegPivot.rotation.set(0, 0, 0);
      renderer.render(scene, camera);
    };

    renderNowRef.current = applyPoseAndRender;

    const tick = () => {
      if (cancelled) return;
      if (!pausedRef.current) applyPoseAndRender();
      rafId = window.requestAnimationFrame(tick);
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const skinCanvas = normalizeSkinImage(img);
      texture = new THREE.CanvasTexture(skinCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      texture.generateMipmaps = false;
      texture.needsUpdate = true;

      rig = buildCharacterRig(texture);
      scene.add(rig.root);
      applyPoseAndRender();
      setReadyKey(loadKey);
      rafId = window.requestAnimationFrame(tick);
    };
    img.onerror = () => {
      if (!cancelled) setErrorKey(loadKey);
    };
    img.src = skinUrl;

    return () => {
      cancelled = true;
      renderNowRef.current = null;
      window.cancelAnimationFrame(rafId);
      if (rig) {
        scene.remove(rig.root);
        for (const item of rig.disposables) item.dispose();
      }
      texture?.dispose();
      renderer.dispose();
    };
  }, [skinUrl, bufWidth, bufHeight, loadKey]);

  const isError = errorKey === loadKey;
  const isReady = readyKey === loadKey;

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!interactive || e.button !== 0) return;
    e.stopPropagation();
    isDraggingRef.current = true;
    setDragging(true);
    dragStartXRef.current = e.clientX;
    dragBaseYawRef.current = dragYawRef.current;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    e.stopPropagation();
    const dx = e.clientX - dragStartXRef.current;
    dragYawRef.current = dragBaseYawRef.current + dx * 0.014;
    renderNowRef.current?.();
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    e.stopPropagation();
    isDraggingRef.current = false;
    setDragging(false);
  };

  if (isError) {
    return <VoxelAvatar width={width} height={height} />;
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {!isReady && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <VoxelAvatar width={width} height={height} />
        </div>
      )}
      <canvas
        ref={canvasRef}
        data-mc-webgl="player"
        data-ready={isReady ? 'true' : 'false'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title={interactive ? 'Drag to rotate character' : undefined}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: isReady ? 1 : 0,
          cursor: interactive ? (dragging ? 'grabbing' : 'grab') : 'default',
          pointerEvents: interactive ? 'auto' : 'none',
          touchAction: interactive ? 'none' : undefined,
        }}
      />
    </div>
  );
}

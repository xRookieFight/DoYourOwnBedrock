import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { DefaultPanoramaScene } from './DefaultArtwork';

export interface Panorama3DProps {
  /** Up to 6 faces in Bedrock order: 0 front, 1 right, 2 back, 3 left, 4 top, 5 bottom */
  faces: string[];
  isHdr: boolean;
  rotateSpeed: number;
  paused: boolean;
  fallbackColor: string;
}

const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;
const HDR_EXPOSURE = 0.38;
const BASE_PITCH = -0.14;
const PITCH_AMPLITUDE = 0.07;
const YAW_RAD_PER_SEC = (Math.PI * 2) / 120;

interface FaceTransform {
  position: [number, number, number];
  rotation: [number, number, number];
}

// Bedrock cube face order looking from inside the cube with -Z as front.
const FACE_TRANSFORMS: FaceTransform[] = [
  { position: [0, 0, -10], rotation: [0, 0, 0] },
  { position: [10, 0, 0], rotation: [0, -Math.PI / 2, 0] },
  { position: [0, 0, 10], rotation: [0, Math.PI, 0] },
  { position: [-10, 0, 0], rotation: [0, Math.PI / 2, 0] },
  { position: [0, 10, 0], rotation: [Math.PI / 2, 0, 0] },
  { position: [0, -10, 0], rotation: [-Math.PI / 2, 0, 0] },
];

const hdrBufferCache = new Map<string, Promise<ArrayBuffer>>();

function fetchHdrBuffer(url: string): Promise<ArrayBuffer> {
  let pending = hdrBufferCache.get(url);
  if (!pending) {
    pending = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`Failed to fetch HDR face: ${url}`);
      return res.arrayBuffer();
    });
    pending.catch(() => {
      hdrBufferCache.delete(url);
    });
    hdrBufferCache.set(url, pending);
  }
  return pending;
}

function isHdrUrl(url: string, hint: boolean): boolean {
  if (url.startsWith('data:')) return false;
  return hint || /\.hdr(?:$|\?)/i.test(url);
}

async function loadFaceTexture(url: string, hdrHint: boolean): Promise<{
  texture: THREE.Texture;
  isHdr: boolean;
}> {
  if (isHdrUrl(url, hdrHint)) {
    const buffer = await fetchHdrBuffer(url);
    const loader = new HDRLoader();
    const parsed = loader.parse(buffer);
    const tex = new THREE.DataTexture(
      parsed.data,
      parsed.width,
      parsed.height,
      THREE.RGBAFormat,
      parsed.type,
    );
    tex.colorSpace = THREE.LinearSRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false;
    tex.flipY = true;
    tex.needsUpdate = true;
    return { texture: tex, isHdr: true };
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      resolve({ texture: tex, isHdr: false });
    };
    img.onerror = () => reject(new Error(`Failed to load panorama face: ${url}`));
    img.src = url;
  });
}

export function Panorama3D({
  faces,
  isHdr,
  rotateSpeed,
  paused,
  fallbackColor,
}: Panorama3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const facesKey = faces.join('\0');
  const loadKey = `${facesKey}\0${isHdr ? '1' : '0'}\0${fallbackColor}`;
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const speedRef = useRef(rotateSpeed);
  const pausedRef = useRef(paused);

  useEffect(() => {
    speedRef.current = rotateSpeed;
    pausedRef.current = paused;
  }, [rotateSpeed, paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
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
    renderer.setSize(CANVAS_WIDTH, CANVAS_HEIGHT, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = isHdr ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    renderer.toneMappingExposure = isHdr ? HDR_EXPOSURE : 1.0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(fallbackColor || '#1b2230');

    const camera = new THREE.PerspectiveCamera(82, CANVAS_WIDTH / CANVAS_HEIGHT, 0.1, 100);
    camera.rotation.order = 'YXZ';
    camera.rotation.x = BASE_PITCH;
    camera.rotation.y = 0;

    // Slight overlap removes subpixel gaps along cube seams.
    const planeGeo = new THREE.PlaneGeometry(20.04, 20.04);
    const materials: THREE.MeshBasicMaterial[] = [];
    const textures: THREE.Texture[] = [];
    const meshes: THREE.Mesh[] = [];

    for (let i = 0; i < 6; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(fallbackColor || '#1b2230'),
        side: THREE.FrontSide,
        toneMapped: isHdr,
      });
      const mesh = new THREE.Mesh(planeGeo, mat);
      const t = FACE_TRANSFORMS[i];
      mesh.position.set(t.position[0], t.position[1], t.position[2]);
      mesh.rotation.set(t.rotation[0], t.rotation[1], t.rotation[2]);
      scene.add(mesh);
      materials.push(mat);
      meshes.push(mesh);
    }

    let rafId = 0;
    let yaw = 0;
    let elapsed = 0;
    let exporting = false;
    let lastTime = performance.now();
    const faceList = facesKey.split('\0');

    const renderFrame = () => {
      camera.rotation.y = yaw;
      camera.rotation.x = pausedRef.current
        ? BASE_PITCH
        : BASE_PITCH + Math.sin(elapsed * 0.25) * PITCH_AMPLITUDE;
      renderer.render(scene, camera);
    };

    const handleExportStart = () => {
      exporting = true;
      camera.rotation.y = 0;
      camera.rotation.x = BASE_PITCH;
      renderer.render(scene, camera);
    };

    const handleExportEnd = () => {
      exporting = false;
      lastTime = performance.now();
      renderFrame();
    };

    canvas.addEventListener('mc:export-start', handleExportStart);
    canvas.addEventListener('mc:export-end', handleExportEnd);

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const speed = Math.max(0, speedRef.current || 0);
      if (!exporting && !pausedRef.current && speed > 0) {
        elapsed += dt * speed;
        yaw -= dt * YAW_RAD_PER_SEC * speed;
        renderFrame();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const loadAll = async () => {
      const results = await Promise.allSettled(
        FACE_TRANSFORMS.map((_, i) => {
          const src = faceList[i];
          if (!src) return Promise.resolve(null);
          return loadFaceTexture(src, isHdr);
        }),
      );

      if (cancelled) {
        for (const r of results) {
          if (r.status === 'fulfilled' && r.value) {
            r.value.texture.dispose();
          }
        }
        return;
      }

      let loadedCount = 0;
      let anyHdr = false;
      results.forEach((result, idx) => {
        if (result.status === 'fulfilled' && result.value) {
          const { texture, isHdr: faceHdr } = result.value;
          textures.push(texture);
          materials[idx].map = texture;
          materials[idx].color.setHex(0xffffff);
          materials[idx].toneMapped = faceHdr;
          materials[idx].needsUpdate = true;
          loadedCount += 1;
          if (faceHdr) anyHdr = true;
        }
      });

      if (loadedCount === 0) {
        setErrorKey(loadKey);
        return;
      }

      renderer.toneMapping = anyHdr ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
      renderer.toneMappingExposure = anyHdr ? HDR_EXPOSURE : 1.0;

      renderFrame();
      setReadyKey(loadKey);
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    void loadAll();

    return () => {
      cancelled = true;
      canvas.removeEventListener('mc:export-start', handleExportStart);
      canvas.removeEventListener('mc:export-end', handleExportEnd);
      window.cancelAnimationFrame(rafId);
      for (const tex of textures) tex.dispose();
      for (const mat of materials) mat.dispose();
      for (const mesh of meshes) scene.remove(mesh);
      planeGeo.dispose();
      renderer.dispose();
    };
  }, [facesKey, isHdr, fallbackColor, loadKey]);

  const isError = errorKey === loadKey;
  const isReady = readyKey === loadKey;

  if (isError) {
    return (
      <div className="mc-panorama-track" style={{ animationPlayState: 'paused' }}>
        <DefaultPanoramaScene />
        <DefaultPanoramaScene />
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {!isReady && (
        <div style={{ position: 'absolute', inset: 0 }}>
          <DefaultPanoramaScene />
        </div>
      )}
      <canvas
        ref={canvasRef}
        data-mc-webgl="panorama"
        data-ready={isReady ? 'true' : 'false'}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: isReady ? 1 : 0,
        }}
      />
    </div>
  );
}

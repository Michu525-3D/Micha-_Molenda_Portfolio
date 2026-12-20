import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { Box, Grid, RotateCcw, RefreshCw, Layers } from 'lucide-react';

export interface Model3DItem {
  name: string;
  url: string;
}

interface ModelViewer3DProps {
  models: Model3DItem[];
}

type ViewMode = 'shaded' | 'wireframe' | 'overlay';

export const ModelViewer3D: React.FC<ModelViewer3DProps> = ({ models }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('shaded');
  const [autoRotate, setAutoRotate] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<{ vertices: number; triangles: number } | null>(null);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const wireframeOverlayRef = useRef<THREE.Group | null>(null);

  const activeModel = models[activeIndex] || models[0];

  // Apply view mode (shaded / wireframe / overlay)
  useEffect(() => {
    const group = modelGroupRef.current;
    const overlay = wireframeOverlayRef.current;
    if (!group) return;

    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((mat) => {
          if (mat && 'wireframe' in mat) {
            (mat as THREE.MeshStandardMaterial).wireframe = viewMode === 'wireframe';
            mat.needsUpdate = true;
          }
        });
      }
    });

    if (overlay) {
      overlay.visible = viewMode === 'overlay';
    }
  }, [viewMode]);

  // Toggle auto-rotate
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Initialize Three.js scene and load active FBX model
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !activeModel) return;

    setLoading(true);
    setError(null);
    setStats(null);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0c10');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.01, 1000);
    camera.position.set(2.5, 2.0, 3.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.5;
    controlsRef.current = controls;

    // Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x00e5ff, 0.7);
    fillLight.position.set(-5, 3, -4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x7c3aed, 0.6);
    rimLight.position.set(0, -4, -6);
    scene.add(rimLight);

    // Subtle ground grid
    const gridHelper = new THREE.GridHelper(6, 24, 0x00e5ff, 0x1e293b);
    (gridHelper.material as THREE.Material).opacity = 0.25;
    (gridHelper.material as THREE.Material).transparent = true;
    scene.add(gridHelper);

    const resolvedUrl = activeModel.url.startsWith('/')
      ? `${import.meta.env.BASE_URL}${activeModel.url.replace(/^\//, '')}`
      : activeModel.url;

    const loader = new FBXLoader();
    let isMounted = true;

    loader.load(
      resolvedUrl,
      (fbx) => {
        if (!isMounted) return;

        // Normalize scale & center model
        const box = new THREE.Box3().setFromObject(fbx);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.0 / maxDim;
        fbx.scale.setScalar(scale);

        // Recompute box after scaling
        const scaledBox = new THREE.Box3().setFromObject(fbx);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);

        fbx.position.x -= scaledCenter.x;
        fbx.position.z -= scaledCenter.z;
        fbx.position.y -= scaledBox.min.y;

        let vertCount = 0;
        let triCount = 0;

        // Create wireframe overlay group
        const overlayGroup = new THREE.Group();
        overlayGroup.position.copy(fbx.position);
        overlayGroup.scale.copy(fbx.scale);
        overlayGroup.visible = viewMode === 'overlay';

        fbx.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const geom = mesh.geometry;
            if (geom) {
              vertCount += geom.attributes.position ? geom.attributes.position.count : 0;
              triCount += geom.index ? geom.index.count / 3 : (geom.attributes.position ? geom.attributes.position.count / 3 : 0);

              // Ensure visible PBR-like material if FBX has none or dark default
              if (!mesh.material || (Array.isArray(mesh.material) && mesh.material.length === 0)) {
                mesh.material = new THREE.MeshStandardMaterial({
                  color: 0x94a3b8,
                  roughness: 0.45,
                  metalness: 0.35,
                });
              }

              const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              materials.forEach((mat) => {
                if (mat && 'wireframe' in mat) {
                  (mat as THREE.MeshStandardMaterial).wireframe = viewMode === 'wireframe';
                }
              });

              // Wireframe overlay clone
              const wireMat = new THREE.MeshBasicMaterial({
                color: 0x00e5ff,
                wireframe: true,
                transparent: true,
                opacity: 0.35,
              });
              const wireMesh = new THREE.Mesh(geom, wireMat);
              wireMesh.position.copy(mesh.position);
              wireMesh.rotation.copy(mesh.rotation);
              wireMesh.scale.copy(mesh.scale);
              overlayGroup.add(wireMesh);
            }
          }
        });

        modelGroupRef.current = fbx;
        wireframeOverlayRef.current = overlayGroup;
        scene.add(fbx);
        scene.add(overlayGroup);

        controls.target.set(0, (scaledBox.max.y - scaledBox.min.y) * 0.45, 0);
        controls.update();

        setStats({ vertices: Math.round(vertCount), triangles: Math.round(triCount) });
        setLoading(false);
      },
      undefined,
      (err) => {
        if (!isMounted) return;
        console.error('Error loading FBX:', err);
        setError('Failed to load 3D model.');
        setLoading(false);
      }
    );

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    window.addEventListener('resize', handleResize);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      isMounted = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [activeModel]);

  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(2.5, 2.0, 3.2);
      controlsRef.current.target.set(0, 0.8, 0);
      controlsRef.current.update();
    }
  };

  return (
    <div className="space-y-3">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Box className="w-4 h-4 text-[#00e5ff]" />
          <span className="text-xs font-mono-tech uppercase tracking-widest text-white font-semibold">
            Interactive 3D &amp; Wireframe Viewer
          </span>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1.5 bg-[#08080a] p-1 rounded-lg border border-white/10">
          <button
            onClick={() => setViewMode('shaded')}
            className={`px-2.5 py-1 rounded text-xs font-mono-tech transition-colors cursor-pointer ${
              viewMode === 'shaded'
                ? 'bg-[#00e5ff]/20 text-[#00e5ff] border border-[#00e5ff]/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Shaded
          </button>
          <button
            onClick={() => setViewMode('wireframe')}
            className={`px-2.5 py-1 rounded text-xs font-mono-tech flex items-center gap-1 transition-colors cursor-pointer ${
              viewMode === 'wireframe'
                ? 'bg-[#00e5ff]/20 text-[#00e5ff] border border-[#00e5ff]/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Grid className="w-3 h-3" />
            Wireframe
          </button>
          <button
            onClick={() => setViewMode('overlay')}
            className={`px-2.5 py-1 rounded text-xs font-mono-tech flex items-center gap-1 transition-colors cursor-pointer ${
              viewMode === 'overlay'
                ? 'bg-[#00e5ff]/20 text-[#00e5ff] border border-[#00e5ff]/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3 h-3" />
            Overlay
          </button>
        </div>
      </div>

      {/* Model Selector Tabs */}
      {models.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {models.map((m, idx) => (
            <button
              key={m.url}
              onClick={() => setActiveIndex(idx)}
              className={`px-3 py-1.5 rounded-md text-xs font-mono-tech border transition-all cursor-pointer ${
                activeIndex === idx
                  ? 'bg-[#00e5ff]/15 border-[#00e5ff] text-[#00e5ff]'
                  : 'bg-[#08080a] border-white/10 text-slate-400 hover:text-white hover:border-white/30'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      )}

      {/* 3D Canvas Container */}
      <div className="relative w-full h-[380px] sm:h-[440px] rounded-lg overflow-hidden border border-white/10 bg-[#0a0c10]">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0c10]/80 backdrop-blur-xs pointer-events-none">
            <div className="w-8 h-8 border-2 border-[#00e5ff] border-t-transparent rounded-full animate-spin mb-2" />
            <span className="text-xs font-mono-tech text-[#00e5ff]">LOADING FBX MODEL...</span>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0a0c10]/90 text-red-400 text-xs font-mono-tech">
            {error}
          </div>
        )}

        {/* Bottom HUD */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <div className="px-2.5 py-1 rounded bg-black/60 border border-white/10 text-[11px] font-mono-tech text-slate-300 backdrop-blur-xs">
            {stats ? `VERTS: ${stats.vertices.toLocaleString()} | TRIS: ${stats.triangles.toLocaleString()}` : 'LMB: Orbit • RMB: Pan • Scroll: Zoom'}
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              onClick={() => setAutoRotate(!autoRotate)}
              title="Toggle Auto-Rotate"
              className={`p-1.5 rounded bg-black/60 border transition-colors cursor-pointer ${
                autoRotate ? 'border-[#00e5ff]/50 text-[#00e5ff]' : 'border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
            </button>
            <button
              onClick={handleResetCamera}
              title="Reset Camera"
              className="p-1.5 rounded bg-black/60 border border-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

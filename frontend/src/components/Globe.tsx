import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface GlobeLocation {
  latitude: number;
  longitude: number;
}

// Default origin: Tehran, Iran. The globe always begins its movement from here.
const IRAN: GlobeLocation = { latitude: 32.4279, longitude: 53.6880 };

interface GlobeProps {
  active: boolean;
  location: GlobeLocation | null;
}

function surfacePosition(latitude: number, longitude: number): THREE.Vector3 {
  const lat = THREE.MathUtils.degToRad(latitude);
  const lon = THREE.MathUtils.degToRad(longitude + 180);
  return new THREE.Vector3(
    -Math.cos(lon) * Math.cos(lat),
    Math.sin(lat),
    Math.sin(lon) * Math.cos(lat),
  ).normalize();
}

function facingQuaternion(location: GlobeLocation): THREE.Quaternion {
  const position = surfacePosition(location.latitude, location.longitude);
  const front = new THREE.Vector3(0, 0, 1);
  return new THREE.Quaternion().setFromUnitVectors(position, front);
}

export function Globe({ active, location }: GlobeProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const markerRef = useRef<THREE.Group | null>(null);
  const cloudsRef = useRef<THREE.Mesh | null>(null);
  const starsRef = useRef<THREE.Points | null>(null);

  const activeRef = useRef(active);
  const locationRef = useRef(location);
  const wasConnectedRef = useRef(false);
  const targetQuatRef = useRef(new THREE.Quaternion());

  useEffect(() => {
    activeRef.current = active;
    locationRef.current = location;
  }, [active, location]);

  function setTarget() {
    targetQuatRef.current.copy(facingQuaternion(locationRef.current ?? IRAN));
  }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04090b);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 70);
    camera.position.set(0, 0, 5.35);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    groupRef.current = globeGroup;
    scene.add(globeGroup);

    // ---------- Starfield ----------
    const starCount = 900;
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starPositions.length; i += 3) {
      starPositions[i] = (Math.random() - 0.5) * 50;
      starPositions[i + 1] = (Math.random() - 0.5) * 50;
      starPositions[i + 2] = (Math.random() - 0.5) * 50;
    }
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, transparent: true, opacity: 0.8, sizeAttenuation: true }),
    );
    starsRef.current = stars;
    scene.add(stars);

    // ---------- Earth ----------
    const textureLoader = new THREE.TextureLoader();
    const earthMap = textureLoader.load("/earth_atmos_2048.jpg");
    earthMap.colorSpace = THREE.SRGBColorSpace;
    const maxAniso = renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 0;
    if (maxAniso) earthMap.anisotropy = maxAniso;

    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 140, 100),
      new THREE.MeshStandardMaterial({
        map: earthMap,
        bumpMap: earthMap,
        bumpScale: 0.05,
        roughness: 0.5,
        metalness: 0.04,
        emissive: 0x04080c,
        emissiveIntensity: 1,
      }),
    );
    globeGroup.add(earth);

    // ---------- Procedural cloud layer ----------
    const cloudCanvas = document.createElement("canvas");
    cloudCanvas.width = 1024;
    cloudCanvas.height = 512;
    const cloudCtx = cloudCanvas.getContext("2d")!;
    const grad = cloudCtx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.45, "rgba(225,238,244,0.42)");
    grad.addColorStop(0.55, "rgba(225,238,244,0.42)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    cloudCtx.fillStyle = grad;
    cloudCtx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 140; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 512;
      const r = 45 + Math.random() * 170;
      const g = cloudCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(240,248,252,0.55)");
      g.addColorStop(1, "rgba(240,248,252,0)");
      cloudCtx.fillStyle = g;
      cloudCtx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const cloudTexture = new THREE.CanvasTexture(cloudCanvas);
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(1.56, 100, 70),
      new THREE.MeshStandardMaterial({
        map: cloudTexture,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    cloudsRef.current = clouds;
    globeGroup.add(clouds);

    // ---------- Atmosphere glow (fresnel shader) ----------
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.64, 120, 90),
      new THREE.ShaderMaterial({
        vertexShader: [
          "varying vec3 vNormal;",
          "void main() {",
          "  vNormal = normalize(normalMatrix * normal);",
          "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
          "}",
        ].join("\n"),
        fragmentShader: [
          "varying vec3 vNormal;",
          "void main() {",
          "  float intensity = pow(0.55 - dot(vNormal, vec3(0, 0, 1.0)), 5.0);",
          "  gl_FragColor = vec4(0.5, 0.85, 1.0, intensity * 0.6);",
          "}",
        ].join("\n"),
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    );
    globeGroup.add(atmosphere);

    // ---------- Exit-location marker ----------
    const marker = new THREE.Group();
    marker.visible = false;
    markerRef.current = marker;
    const markerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.05, 0.075, 64),
      new THREE.MeshBasicMaterial({ color: 0xc7f36a, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }),
    );
    const markerCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.024, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
    );
    const markerPulse = new THREE.Mesh(
      new THREE.RingGeometry(0.05, 0.18, 64),
      new THREE.MeshBasicMaterial({ color: 0xc7f36a, side: THREE.DoubleSide, transparent: true, opacity: 0 }),
    );
    marker.add(markerRing, markerCore, markerPulse);
    globeGroup.add(marker);

    // ---------- Lights ----------
    scene.add(new THREE.AmbientLight(0x9ab4bc, 1.8));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.0);
    keyLight.position.set(-3, 2.5, 4);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x5aa9d9, 1.0);
    fillLight.position.set(3, -1.5, -3);
    scene.add(fillLight);

    // ---------- Animation ----------
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    let previousFrame = performance.now();
    let autoSpin = 0;

    setTarget();
    globeGroup.quaternion.copy(targetQuatRef.current);

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const animate = (now: number) => {
      const elapsed = Math.min((now - previousFrame) / 1000, 0.05);
      previousFrame = now;

      const connected = activeRef.current && Boolean(locationRef.current);

      // A new connection established -> special fly-to animation to grab the country.
      if (connected && !wasConnectedRef.current) {
        setTarget();
      }
      wasConnectedRef.current = connected;

      if (!pointer) {
        let q = targetQuatRef.current.clone();
        if (!locationRef.current) {
          // Idle: begin from Iran and keep drifting slowly.
          autoSpin += elapsed * 0.14;
          const spin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), autoSpin);
          q.premultiply(spin);
        }
        const speed = connected ? 1.8 : 0.5;
        globeGroup.quaternion.slerp(q, Math.min(elapsed * speed, 1));
      }

      // Slow drifting clouds and stars.
      if (cloudsRef.current) cloudsRef.current.rotation.y += elapsed * 0.04;
      if (starsRef.current) starsRef.current.rotation.y += elapsed * 0.012;

      // Continuous marker pulse while connected.
      const pulse = marker.children[2] as THREE.Mesh;
      const pulseMaterial = pulse.material as THREE.MeshBasicMaterial;
      if (connected && marker.visible) {
        const wave = Math.sin(now * 0.003);
        pulse.scale.set(1 + wave * 0.35, 1 + wave * 0.35, 1);
        pulseMaterial.opacity = 0.3 + Math.sin(now * 0.003 + 1) * 0.25;
      }

      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);

    const onPointerDown = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!pointer) return;
      globeGroup.rotation.y += (event.clientX - pointer.x) * 0.005;
      globeGroup.rotation.x = THREE.MathUtils.clamp(
        globeGroup.rotation.x + (event.clientY - pointer.y) * 0.005,
        -0.9,
        0.9,
      );
      pointer = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = () => { pointer = null; };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      earthMap.dispose();
      cloudTexture.dispose();
      earth.geometry.dispose();
      (earth.material as THREE.Material).dispose();
      clouds.geometry.dispose();
      (clouds.material as THREE.Material).dispose();
      atmosphere.geometry.dispose();
      (atmosphere.material as THREE.Material).dispose();
      starGeometry.dispose();
      (stars.material as THREE.Material).dispose();
      marker.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          (child.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      groupRef.current = null;
      markerRef.current = null;
      cloudsRef.current = null;
      starsRef.current = null;
    };
  }, []);

  // Keep the exit-location marker stuck to the connected country on the surface.
  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    setTarget();
    if (!location) {
      marker.visible = false;
      return;
    }
    const latitude = THREE.MathUtils.degToRad(location.latitude);
    const longitude = THREE.MathUtils.degToRad(location.longitude + 180);
    const position = new THREE.Vector3(
      -Math.cos(longitude) * Math.cos(latitude),
      Math.sin(latitude),
      Math.sin(longitude) * Math.cos(latitude),
    ).normalize();
    marker.position.copy(position.multiplyScalar(1.51));
    marker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), position);
    marker.visible = true;
  }, [location]);

  return <div className="globe-canvas" ref={hostRef} role="img" aria-label={location ? "Earth globe centered on the connection exit location" : "Rotating Earth globe"} />;
}

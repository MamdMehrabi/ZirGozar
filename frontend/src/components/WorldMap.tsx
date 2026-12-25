import { memo, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { CountryFlag } from "./flags";
import countryShapes from "./world-countries.json";

export interface GlobeLocation {
  latitude: number;
  longitude: number;
  country?: string;
  countryCode?: string;
  city?: string;
}

// Default origin: Tehran, Iran.
const IRAN: GlobeLocation = {
  latitude: 32.4279,
  longitude: 53.6880,
  country: "Iran",
  countryCode: "IR",
  city: "Tehran",
};

// Internal coordinate space matches the equirectangular Natural Earth
// country borders (world-countries.json, 2:1).
const MAP_WIDTH = 1000;
const MAP_HEIGHT = 500;
// Zoom factor used when focusing on Iran or a single country.
const FOCUS_SCALE = 6;
// Never zoom out past the full-map scale.
const MIN_FIT_SCALE = 1;

function project(latitude: number, longitude: number) {
  return {
    x: ((longitude + 180) / 360) * MAP_WIDTH,
    y: ((90 - latitude) / 180) * MAP_HEIGHT,
  };
}

interface Camera {
  cx: number;
  cy: number;
  scale: number;
}

interface ViewBounds {
  // Half of the map units visible in the viewport at camera scale 1. The
  // contain-fitted map keeps at least the full map visible on one axis.
  halfWidth: number;
  halfHeight: number;
}

const DEFAULT_BOUNDS: ViewBounds = {
  halfWidth: MAP_WIDTH / 2,
  halfHeight: MAP_HEIGHT / 2,
};

function clampCamera(camera: Camera, bounds: ViewBounds = DEFAULT_BOUNDS): Camera {
  const halfW = bounds.halfWidth / camera.scale;
  const halfH = bounds.halfHeight / camera.scale;
  const cx = halfW >= MAP_WIDTH / 2
    ? MAP_WIDTH / 2
    : Math.min(Math.max(camera.cx, halfW), MAP_WIDTH - halfW);
  const cy = halfH >= MAP_HEIGHT / 2
    ? MAP_HEIGHT / 2
    : Math.min(Math.max(camera.cy, halfH), MAP_HEIGHT - halfH);
  return { cx, cy, scale: camera.scale };
}

function lerpCamera(a: Camera, b: Camera, t: number): Camera {
  // Interpolate zoom in log space so the zoom feels uniform.
  const scale = a.scale * Math.pow(b.scale / a.scale, t);
  return {
    cx: a.cx + (b.cx - a.cx) * t,
    cy: a.cy + (b.cy - a.cy) * t,
    scale,
  };
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const IRAN_POINT = project(IRAN.latitude, IRAN.longitude);
// Idle: zoom in on the origin country (Iran).
const IDLE_CAMERA: Camera = {
  cx: IRAN_POINT.x,
  cy: IRAN_POINT.y,
  scale: FOCUS_SCALE,
};

// Frame both countries with padding so the user can see origin + destination.
function fitCamera(
  a: { x: number; y: number },
  b: { x: number; y: number },
  bounds: ViewBounds,
): Camera {
  const padX = 60;
  const padY = 48;
  const minX = Math.min(a.x, b.x) - padX;
  const maxX = Math.max(a.x, b.x) + padX;
  const minY = Math.min(a.y, b.y) - padY;
  const maxY = Math.max(a.y, b.y) + padY;
  const spanW = Math.max(maxX - minX, 140);
  const spanH = Math.max(maxY - minY, 100);
  const rawScale = Math.min((bounds.halfWidth * 2) / spanW, (bounds.halfHeight * 2) / spanH);
  const scale = Math.min(Math.max(rawScale, MIN_FIT_SCALE), FOCUS_SCALE);
  return clampCamera({
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    scale,
  }, bounds);
}

// Static country borders. Memoized so camera / arc updates never re-render the
// 242 large SVG paths (this is what caused the animation stutter).
const CountriesLayer = memo(function CountriesLayer({
  destinationCode,
}: {
  destinationCode?: string;
}) {
  return (
    <g className="map-countries">
      {countryShapes.map((country, index) => {
        const isOrigin = country.code === IRAN.countryCode;
        const isDestination =
          destinationCode !== undefined && country.code === destinationCode;
        const classes = [
          "map-country",
          isOrigin ? "map-country--origin" : "",
          isDestination ? "map-country--dest" : "",
        ].filter(Boolean).join(" ");
        return (
          <path
            key={`${country.code}-${country.name}-${index}`}
            className={classes}
            d={country.d}
            fillRule="evenodd"
          />
        );
      })}
    </g>
  );
});

interface WorldMapProps {
  active: boolean;
  location: GlobeLocation | null;
}

export function WorldMap({ active, location }: WorldMapProps) {
  const destination = active && location ? location : null;
  const destKey = destination
    ? `${destination.latitude},${destination.longitude}`
    : "idle";

  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraLayerRef = useRef<HTMLDivElement | null>(null);
  const arcRef = useRef<SVGPathElement | null>(null);
  const arcGlowRef = useRef<SVGPathElement | null>(null);
  const destMarkerRef = useRef<SVGGElement | null>(null);
  const infoRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const cameraRef = useRef<Camera>(IDLE_CAMERA);
  // Screen pixels per SVG map unit at scale 1 (for the fitted map).
  const baseScaleRef = useRef(0.6);
  const boundsRef = useRef<ViewBounds>(DEFAULT_BOUNDS);

  const applyCamera = useCallback(() => {
    const layer = cameraLayerRef.current;
    if (!layer) return;
    const { cx, cy, scale } = cameraRef.current;
    const k = baseScaleRef.current;
    const tx = -scale * k * (cx - MAP_WIDTH / 2);
    const ty = -scale * k * (cy - MAP_HEIGHT / 2);
    layer.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale})`;
  }, []);

  const setCamera = useCallback(
    (camera: Camera) => {
      cameraRef.current = camera;
      applyCamera();
    },
    [applyCamera],
  );

  // Measure the container so the CSS camera transform lines up with the SVG
  // viewBox ("xMidYMid meet"), and keep it in sync on resize.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const baseScale = Math.min(rect.width / MAP_WIDTH, rect.height / MAP_HEIGHT);
        baseScaleRef.current = baseScale;
        boundsRef.current = {
          halfWidth: rect.width / (2 * baseScale),
          halfHeight: rect.height / (2 * baseScale),
        };
        cameraRef.current = clampCamera(cameraRef.current, boundsRef.current);
        applyCamera();
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [applyCamera]);

  // Drive the camera, arc and marker imperatively via rAF + CSS transforms so
  // the animation runs on the compositor without per-frame React renders.
  useEffect(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    const startTime = performance.now();
    const startCam = cameraRef.current;
    const setAnimating = (on: boolean) => {
      cameraLayerRef.current?.classList.toggle("world-map__camera--animating", on);
    };
    setAnimating(true);

    const updateProgress = (p: number) => {
      const offset = String(1 - p);
      if (arcRef.current) arcRef.current.style.strokeDashoffset = offset;
      if (arcGlowRef.current) arcGlowRef.current.style.strokeDashoffset = offset;
      if (destMarkerRef.current) {
        destMarkerRef.current.style.opacity = String(Math.min(p * 3, 1));
      }
      if (infoRef.current) {
        infoRef.current.classList.toggle("map-info--visible", p > 0.05);
      }
    };

    if (!destination) {
      // Idle: zoom back onto the origin country (Iran) and clear the arc.
      updateProgress(0);
      const bounds = boundsRef.current;
      const idleCamera = clampCamera(IDLE_CAMERA, bounds);
      const tick = (now: number) => {
        const t = Math.min((now - startTime) / 700, 1);
        setCamera(lerpCamera(startCam, idleCamera, easeInOutCubic(t)));
        if (t < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          setAnimating(false);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }

    const bounds = boundsRef.current;
    const destPoint = project(destination.latitude, destination.longitude);
    const focusDest = clampCamera({
      cx: destPoint.x,
      cy: destPoint.y,
      scale: FOCUS_SCALE,
    }, bounds);
    const fitBoth = fitCamera(IRAN_POINT, destPoint, bounds);

    const FLY_MS = 1200;
    const HOLD_MS = 260;
    const ZOOM_OUT_MS = 900;
    let zoomOutStart: number | null = null;

    updateProgress(0);

    const tick = (now: number) => {
      // Phase 1: fly to the destination while the arc is drawn from Iran.
      const p1 = Math.min((now - startTime) / FLY_MS, 1);
      updateProgress(p1);

      if (p1 < 1) {
        setCamera(lerpCamera(startCam, focusDest, easeInOutCubic(p1)));
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (zoomOutStart === null) zoomOutStart = now + HOLD_MS;
      if (now < zoomOutStart) {
        setCamera(focusDest);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      // Phase 2: zoom out so both Iran and the destination are visible.
      const p2 = Math.min((now - zoomOutStart) / ZOOM_OUT_MS, 1);
      setCamera(lerpCamera(focusDest, fitBoth, easeInOutCubic(p2)));
      if (p2 < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setAnimating(false);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // destKey encodes the only inputs that require restarting the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destKey, setCamera]);

  const dest = destination ? project(destination.latitude, destination.longitude) : null;
  const destinationCode = destination?.countryCode?.toUpperCase() || undefined;

  // Quadratic bezier arc from Iran to the destination, bowed upward.
  let arcPath = "";
  if (dest) {
    const cx = (IRAN_POINT.x + dest.x) / 2;
    const cy = Math.min(IRAN_POINT.y, dest.y) - 75;
    arcPath = `M ${IRAN_POINT.x.toFixed(1)} ${IRAN_POINT.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${dest.x.toFixed(1)} ${dest.y.toFixed(1)}`;
  }

  const destinationName = destination
    ? destination.country && destination.city
      ? `${destination.country}, ${destination.city}`
      : destination.country || destination.city || "Unknown location"
    : "";

  const destinationMeta = destination
    ? destination.city && destination.country
      ? destination.city
      : destination.countryCode ?? ""
    : "";

  return (
    <div className="world-map" ref={containerRef}>
      <div className="world-map__camera" ref={cameraLayerRef}>
        {/* Static world map layer */}
        <svg
          className="world-map__layer"
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
          <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="#0d1f33" />
          <CountriesLayer destinationCode={destinationCode} />
        </svg>

        {/* Route and markers overlay */}
        <svg
          className="world-map__layer world-map__overlay"
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="World map with the connection route from Iran"
        >
          {/* Connection arc from Iran to the exit country */}
          {dest && arcPath && (
            <>
              <path
                ref={arcGlowRef}
                className="connection-arc-glow"
                d={arcPath}
                fill="none"
                stroke="#4caf6e"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.16"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1}
              />
              <path
                ref={arcRef}
                className="connection-arc"
                d={arcPath}
                fill="none"
                stroke="#63d38a"
                strokeWidth="1.1"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1}
              />
            </>
          )}

          {/* Origin: Iran */}
          <g
            className="map-marker map-marker--origin"
            transform={`translate(${IRAN_POINT.x},${IRAN_POINT.y})`}
          >
            <circle r="5.5" fill="#4caf6e" opacity="0.12" />
            <circle r="2.6" fill="#4caf6e" />
            <circle r="1" fill="#ffffff" />
          </g>

          {/* Destination marker with pulse */}
          {dest && (
            <g
              ref={destMarkerRef}
              className="map-marker map-marker--dest"
              transform={`translate(${dest.x},${dest.y})`}
              opacity={0}
            >
              <circle
                className="map-marker__pulse"
                r="4.8"
                fill="none"
                stroke="#4caf6e"
                strokeWidth="1"
              />
              <circle r="5.5" fill="#4caf6e" opacity="0.14" />
              <circle r="3.2" fill="#4caf6e" />
              <circle r="1.2" fill="#ffffff" />
            </g>
          )}
        </svg>
      </div>

      {/* Country information card */}
      {destination && (
        <div ref={infoRef} className="map-info" aria-live="polite">
          <CountryFlag code={destination.countryCode} />
          <div className="map-info__text">
            <span className="map-info__status">CONNECTED</span>
            <strong className="map-info__country">{destinationName}</strong>
            {destinationMeta && <span className="map-info__meta">{destinationMeta}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

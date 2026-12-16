import React, { useEffect, useRef, useState } from 'react';
import { geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import { Navigation, RotateCw, PlaneTakeoff, MapPin } from 'lucide-react';
import type { ContinentId, DestinationSeries, VibeId } from '../types/atlas';

interface FlightLeg {
  from: DestinationSeries;
  to: DestinationSeries;
  progress: number; // 0 -> 1
}

interface InteractiveGlobeProps {
  destinations: DestinationSeries[];
  selectedId: string;
  activeContinent: ContinentId;
  activeVibe: VibeId;
  isNight: boolean;
  guessMode?: boolean;
  spinTrigger?: number;
  flightLeg?: FlightLeg | null;
  onSelectDestination: (id: string) => void;
}

const topology = countriesAtlas as unknown as Topology<{
  countries: GeometryCollection<{ name?: string }>;
}>;
const worldCountries = feature(topology, topology.objects.countries);
const graticule = geoGraticule10();

function shortestAngleDiff(target: number, current: number): number {
  return ((((target - current) % 360) + 540) % 360) - 180;
}

export const InteractiveGlobe: React.FC<InteractiveGlobeProps> = ({
  destinations,
  selectedId,
  activeContinent,
  activeVibe,
  isNight,
  guessMode = false,
  spinTrigger = 0,
  flightLeg = null,
  onSelectDestination,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showRoutes, setShowRoutes] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hoveredDest, setHoveredDest] = useState<DestinationSeries | null>(null);

  const visibleDestinations = destinations.filter((d) => {
    const matchCont = activeContinent === 'all' || d.continent === activeContinent;
    const matchVibe = activeVibe === 'all' || d.vibes.includes(activeVibe);
    return matchCont && matchVibe;
  });

  const selectedDest =
    destinations.find((d) => d.id === selectedId) ?? destinations[0] ?? null;

  const stateRef = useRef({
    rotLon: -36.2,
    rotLat: -33.5,
    targetLon: -36.2,
    targetLat: -33.5,
    velLon: 0,
    velLat: 0,
    isDragging: false,
    dragMoved: false,
    lastX: 0,
    lastY: 0,
    autoRotate: true,
    showRoutes: true,
    isNight: false,
    guessMode: false,
    selectedId: '',
    hoveredId: '',
    flightLeg: null as FlightLeg | null,
    destinations: [] as DestinationSeries[],
    visibleDestinations: [] as DestinationSeries[],
  });

  stateRef.current.autoRotate = autoRotate;
  stateRef.current.showRoutes = showRoutes;
  stateRef.current.isNight = isNight;
  stateRef.current.guessMode = guessMode;
  stateRef.current.selectedId = selectedId;
  stateRef.current.flightLeg = flightLeg;
  stateRef.current.destinations = destinations;
  stateRef.current.visibleDestinations = visibleDestinations;

  // Center selected country properly using shortest longitude path
  useEffect(() => {
    if (guessMode) return;
    const dest = destinations.find((d) => d.id === selectedId);
    if (!dest) return;
    stateRef.current.targetLon = -dest.lon;
    stateRef.current.targetLat = Math.max(-62, Math.min(62, -dest.lat));
    stateRef.current.velLon = 0;
    stateRef.current.velLat = 0;
  }, [selectedId, destinations, guessMode]);

  // Follow seaplane during Fly Route challenge
  useEffect(() => {
    if (!flightLeg) return;
    const interp = geoInterpolate(
      [flightLeg.from.lon, flightLeg.from.lat],
      [flightLeg.to.lon, flightLeg.to.lat]
    );
    const [lon, lat] = interp(flightLeg.progress);
    stateRef.current.targetLon = -lon;
    stateRef.current.targetLat = Math.max(-62, Math.min(62, -lat));
    setAutoRotate(false);
  }, [flightLeg]);

  // Roulette burst spin animation
  useEffect(() => {
    if (spinTrigger <= 0) return;
    setAutoRotate(false);
    stateRef.current.velLon = 24;
  }, [spinTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const size = 500;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const visitedCodes = new Set(destinations.map((d) => d.countryCode));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const projection = geoOrthographic()
      .translate([size / 2, size / 2])
      .scale(206)
      .clipAngle(90);

    const path = geoPath(projection, ctx);

    const drawSeaplane = (x: number, y: number, angleRad: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angleRad);
      // Drop shadow
      ctx.fillStyle = 'rgba(24,28,32,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wings
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = '#181C20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-5, -15, 9, 30, 4);
      ctx.fill();
      ctx.stroke();
      // Fuselage
      ctx.fillStyle = '#FE694C';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-14, -6, 5, 12, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const draw = () => {
      const s = stateRef.current;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const radius = 206;

      projection.rotate([s.rotLon, s.rotLat, 0]);

      // Outer white cartoon sticker halo
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 11, 0, Math.PI * 2);
      ctx.fillStyle = s.isNight ? 'rgba(28, 32, 36, 0.85)' : 'rgba(255, 255, 255, 0.88)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#181C20';
      ctx.stroke();

      // Ocean radial gradient
      const oceanGrad = ctx.createRadialGradient(cx - 65, cy - 65, 24, cx, cy, radius);
      if (s.isNight) {
        oceanGrad.addColorStop(0, '#1D749E');
        oceanGrad.addColorStop(0.55, '#0E4870');
        oceanGrad.addColorStop(1, '#072742');
      } else {
        oceanGrad.addColorStop(0, '#8EE3EF');
        oceanGrad.addColorStop(0.55, '#1484C4');
        oceanGrad.addColorStop(1, '#005D90');
      }

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = oceanGrad;
      ctx.fill();

      // Subtle Lat/Lon graticule
      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = s.isNight ? 'rgba(148, 204, 255, 0.14)' : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      const selectedCountryCode = !s.guessMode
        ? s.destinations.find((d) => d.id === s.selectedId)?.countryCode
        : undefined;

      // Draw Countries
      for (const feat of worldCountries.features) {
        const code = String(feat.id ?? '').padStart(3, '0');
        const isVisited = visitedCodes.has(code);
        const isSelectedCountry = selectedCountryCode === code;

        ctx.beginPath();
        path(feat);
        if (isSelectedCountry) {
          ctx.fillStyle = '#FFD166';
        } else if (isVisited) {
          ctx.fillStyle = s.isNight ? '#2CA57B' : '#058163';
        } else {
          ctx.fillStyle = s.isNight ? '#28333D' : '#E7F0E4';
        }
        ctx.fill();
        ctx.lineWidth = isVisited ? 1.3 : 0.7;
        ctx.strokeStyle = s.isNight ? '#0B0F12' : '#181C20';
        ctx.stroke();
      }

      // Draw Dashed Flight Routes between seasons chronologically
      if (s.showRoutes && s.visibleDestinations.length > 1) {
        const ordered = [...s.visibleDestinations].sort(
          (a, b) => a.seasonNumber - b.seasonNumber
        );
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = '#FFD166';
        for (let i = 0; i < ordered.length - 1; i++) {
          const a = ordered[i];
          const b = ordered[i + 1];
          const interp = geoInterpolate([a.lon, a.lat], [b.lon, b.lat]);
          const coords: [number, number][] = [];
          for (let t = 0; t <= 1; t += 0.1) {
            coords.push(interp(t));
          }
          coords.push([b.lon, b.lat]);
          ctx.beginPath();
          path({ type: 'LineString', coordinates: coords });
          ctx.stroke();
        }
        ctx.restore();
      }

      // Crisp Globe Ink Rim
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#181C20';
      ctx.stroke();

      // Draw Destination Sticker Pins on front hemisphere
      const centerLonLat: [number, number] = [-s.rotLon, -s.rotLat];
      const drawnPins: { dest: DestinationSeries; x: number; y: number }[] = [];

      for (const dest of s.visibleDestinations) {
        const dLon = ((dest.lon - centerLonLat[0]) * Math.PI) / 180;
        const lat1 = (dest.lat * Math.PI) / 180;
        const lat2 = (centerLonLat[1] * Math.PI) / 180;
        const cosAngle =
          Math.sin(lat1) * Math.sin(lat2) +
          Math.cos(lat1) * Math.cos(lat2) * Math.cos(dLon);
        if (cosAngle < 0.08) continue;

        const pt = projection([dest.lon, dest.lat]);
        if (!pt) continue;
        drawnPins.push({ dest, x: pt[0], y: pt[1] });
      }

      drawnPins.sort((a, b) => {
        if (!s.guessMode) {
          if (a.dest.id === s.selectedId) return 1;
          if (b.dest.id === s.selectedId) return -1;
        }
        return 0;
      });

      for (const { dest, x, y } of drawnPins) {
        const isSelected = !s.guessMode && dest.id === s.selectedId;
        const isHovered = dest.id === s.hoveredId;
        const pinR = isSelected ? 14 : isHovered ? 12.5 : 10.5;

        ctx.beginPath();
        ctx.arc(x, y + 3, pinR, 0, Math.PI * 2);
        ctx.fillStyle = '#181C20';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, pinR, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#FFD166' : isHovered ? '#8EE3EF' : '#FE694C';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        ctx.fillStyle = isSelected || isHovered ? '#181C20' : '#FFFFFF';
        ctx.font = '700 10.5px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.guessMode ? '?' : String(dest.videos.length), x, y + 0.5);

        if ((isSelected || isHovered) && !s.guessMode) {
          const label = dest.shortName;
          ctx.font = '600 12px Fredoka, sans-serif';
          const w = ctx.measureText(label).width + 18;
          const bx = Math.max(12, Math.min(size - w - 12, x - w / 2));
          const by = Math.max(12, y - 36);

          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(bx, by, w, 22, 11);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#181C20';
          ctx.fillText(label, bx + w / 2, by + 11.5);
        }
      }

      // Draw animated Seaplane when Fly Route challenge is active
      if (s.flightLeg) {
        const interp = geoInterpolate(
          [s.flightLeg.from.lon, s.flightLeg.from.lat],
          [s.flightLeg.to.lon, s.flightLeg.to.lat]
        );
        const curLL = interp(s.flightLeg.progress);
        const nextLL = interp(Math.min(1, s.flightLeg.progress + 0.04));
        const p1 = projection(curLL);
        const p2 = projection(nextLL);
        if (p1) {
          const angle = p2 ? Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) : 0;
          drawSeaplane(p1[0], p1[1], angle);
        }
      }

      ctx.restore();
    };

    const tick = () => {
      const s = stateRef.current;
      if (!s.isDragging) {
        if (Math.abs(s.velLon) > 0.08 || Math.abs(s.velLat) > 0.08) {
          s.rotLon += s.velLon;
          s.rotLat = Math.max(-62, Math.min(62, s.rotLat + s.velLat));
          s.velLon *= 0.92;
          s.velLat *= 0.92;
          if (Math.abs(s.velLon) <= 0.08 && !s.autoRotate) {
            // settle toward target
          }
        } else {
          if (s.autoRotate && !reducedMotion && !s.flightLeg) {
            s.targetLon -= 0.12;
          }
          const dLon = shortestAngleDiff(s.targetLon, s.rotLon);
          s.rotLon += dLon * 0.1;
          s.rotLat += (s.targetLat - s.rotLat) * 0.1;
        }
      }
      draw();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [destinations]);

  const getHitDestination = (clientX: number, clientY: number): DestinationSeries | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 500;
    const y = ((clientY - rect.top) / rect.height) * 500;

    const s = stateRef.current;
    const projection = geoOrthographic()
      .translate([250, 250])
      .scale(206)
      .clipAngle(90)
      .rotate([s.rotLon, s.rotLat, 0]);

    const centerLonLat: [number, number] = [-s.rotLon, -s.rotLat];
    let best: { dest: DestinationSeries; dist: number } | null = null;

    for (const dest of s.visibleDestinations) {
      const dLon = ((dest.lon - centerLonLat[0]) * Math.PI) / 180;
      const lat1 = (dest.lat * Math.PI) / 180;
      const lat2 = (centerLonLat[1] * Math.PI) / 180;
      const cosAngle =
        Math.sin(lat1) * Math.sin(lat2) +
        Math.cos(lat1) * Math.cos(lat2) * Math.cos(dLon);
      if (cosAngle < 0.08) continue;

      const pt = projection([dest.lon, dest.lat]);
      if (!pt) continue;
      const dist = Math.hypot(x - pt[0], y - pt[1]);
      if (dist < 24 && (!best || dist < best.dist)) {
        best = { dest, dist };
      }
    }
    return best?.dest ?? null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    s.isDragging = true;
    s.dragMoved = false;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.velLon = 0;
    s.velLat = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (s.isDragging) {
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      if (Math.hypot(dx, dy) > 3) {
        s.dragMoved = true;
        if (autoRotate) setAutoRotate(false);
      }
      s.rotLon += dx * 0.42;
      s.rotLat = Math.max(-62, Math.min(62, s.rotLat - dy * 0.42));
      s.targetLon = s.rotLon;
      s.targetLat = s.rotLat;
      s.velLon = dx * 0.22;
      s.velLat = -dy * 0.22;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      return;
    }

    const hit = getHitDestination(e.clientX, e.clientY);
    s.hoveredId = hit?.id ?? '';
    setHoveredDest(hit);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (!s.isDragging) return;
    s.isDragging = false;
    if (!s.dragMoved) {
      const hit = getHitDestination(e.clientX, e.clientY);
      if (hit) {
        setAutoRotate(false);
        onSelectDestination(hit.id);
      }
    }
  };

  const activeCallout = hoveredDest ?? selectedDest;

  return (
    <section
      aria-label="Interactive 3D travel globe"
      className="flex flex-col items-center justify-center relative"
    >
      {/* Hint Pill */}
      <div className="mb-1.5 hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow-sm">
        <Navigation className="w-3.5 h-3.5 text-light-secondary dark:text-dark-secondary" />
        <span className="font-label text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
          {guessMode
            ? 'Quiz Active: Click the matching country pin!'
            : 'Drag to spin · Click any pin to open playlist'}
        </span>
      </div>

      {/* Globe Canvas */}
      <div className="relative w-full max-w-[275px] sm:max-w-[390px] lg:max-w-[440px] aspect-square flex items-center justify-center">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            stateRef.current.hoveredId = '';
            setHoveredDest(null);
          }}
          className={`w-full h-full touch-none select-none ${
            hoveredDest ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
          }`}
          aria-label="Interactive globe with Backpacker Kumar travel pins"
        />

        {/* Active / Hovered Pin Callout */}
        {activeCallout && !guessMode && (
          <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow flex items-center gap-1.5 max-w-[92%]">
            <MapPin className="w-3.5 h-3.5 text-light-secondary dark:text-dark-secondary shrink-0" />
            <span className="font-label text-[11px] sm:text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {activeCallout.shortName} · {activeCallout.seasonLabel} ({activeCallout.videos.length}{' '}
              {activeCallout.videos.length === 1 ? 'video' : 'videos'})
            </span>
          </div>
        )}
      </div>

      {/* Globe Controls */}
      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          aria-pressed={showRoutes}
          onClick={() => setShowRoutes((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-semibold transition-colors duration-150 cursor-pointer ${
            showRoutes
              ? 'bg-light-primary text-light-on-primary'
              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
          }`}
        >
          <PlaneTakeoff className="w-3.5 h-3.5" />
          <span>Routes: {showRoutes ? 'ON' : 'OFF'}</span>
        </button>

        <button
          type="button"
          aria-pressed={autoRotate}
          onClick={() => setAutoRotate((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-semibold transition-colors duration-150 cursor-pointer ${
            autoRotate
              ? 'bg-sand-gold text-on-sand-gold'
              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>Spin: {autoRotate ? 'ON' : 'OFF'}</span>
        </button>
      </div>
    </section>
  );
};

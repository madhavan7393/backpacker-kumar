import React, { useEffect, useRef, useState } from 'react';
import { geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import {
  Minus,
  PlaneTakeoff,
  Plus,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import type { ContinentId, DestinationSeries, VibeId } from '../types/atlas';
import { NUMERIC_TO_ALPHA2 } from '../data/country-flags';
import { getCountryGuide, type BudgetTier } from '../data/country-guides';
import indiaOfficial from '../data/india-official.json';

interface FlightLeg {
  from: DestinationSeries;
  to: DestinationSeries;
  progress: number;
}

interface InteractiveGlobeProps {
  destinations: DestinationSeries[];
  selectedId: string;
  activeContinent: ContinentId;
  activeVibe: VibeId;
  activeBudget?: 'all' | BudgetTier;
  activeVisa?: 'all' | 'easy-or-evisa' | 'sticker';
  isNight: boolean;
  highlightSelected: boolean;
  drawerOpen: boolean;
  hideLabels?: boolean;
  spinTrigger?: number;
  flightLeg?: FlightLeg | null;
  onSelectDestination: (id: string) => void;
}

const topology = countriesAtlas as unknown as Topology<{
  countries: GeometryCollection<{ name?: string }>;
}>;
const worldCountries = feature(topology, topology.objects.countries);
const graticule = geoGraticule10();

// Replace Natural Earth's clipped India (356) with the unified official composite boundary
// and sort it last so neighboring borders never cut across Jammu & Kashmir or Ladakh.
const orderedFeatures = worldCountries.features
  .map((feat) => {
    const code = String(feat.id ?? '').padStart(3, '0');
    return code === '356' ? (indiaOfficial as unknown as typeof feat) : feat;
  })
  .sort((a, b) => {
    const ca = String(a.id ?? '').padStart(3, '0');
    const cb = String(b.id ?? '').padStart(3, '0');
    if (ca === '356' && cb !== '356') return 1;
    if (cb === '356' && ca !== '356') return -1;
    return 0;
  });

const flagImageCache = new Map<string, HTMLImageElement | 'loading' | 'error'>();

function getFlagImage(countryCode: string): HTMLImageElement | null {
  const alpha2 = NUMERIC_TO_ALPHA2[countryCode];
  if (!alpha2) return null;
  const cached = flagImageCache.get(alpha2);
  if (cached && cached !== 'loading' && cached !== 'error') return cached;
  if (cached === 'loading' || cached === 'error') return null;

  flagImageCache.set(alpha2, 'loading');
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => flagImageCache.set(alpha2, img);
  img.onerror = () => flagImageCache.set(alpha2, 'error');
  img.src = `https://flagcdn.com/${alpha2}.svg`;
  return null;
}

function shortestAngleDiff(target: number, current: number): number {
  return ((((target - current) % 360) + 540) % 360) - 180;
}

export const InteractiveGlobe: React.FC<InteractiveGlobeProps> = ({
  destinations,
  selectedId,
  activeContinent,
  activeVibe,
  activeBudget = 'all',
  activeVisa = 'all',
  isNight,
  highlightSelected,
  drawerOpen,
  hideLabels = false,
  spinTrigger = 0,
  flightLeg = null,
  onSelectDestination,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showRoutes, setShowRoutes] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [hoveredDest, setHoveredDest] = useState<DestinationSeries | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  const visibleDestinations = destinations.filter((d) => {
    const matchCont = activeContinent === 'all' || d.continent === activeContinent;
    const matchVibe = activeVibe === 'all' || d.vibes.includes(activeVibe);
    if (!matchCont || !matchVibe) return false;
    if (activeBudget !== 'all' || activeVisa !== 'all') {
      const guide = getCountryGuide(d.countryCode);
      if (!guide) return false;
      if (activeBudget !== 'all' && guide.budgetTier !== activeBudget) return false;
      if (activeVisa === 'easy-or-evisa' && guide.visaCategory !== 'easy' && guide.visaCategory !== 'evisa') {
        return false;
      }
      if (activeVisa === 'sticker' && guide.visaCategory !== 'sticker') return false;
    }
    return true;
  });

  const hasGuideFilter = activeBudget !== 'all' || activeVisa !== 'all';

  const selectedDest =
    destinations.find((d) => d.id === selectedId) ?? destinations[0] ?? null;

  const latestDestId = destinations[0]?.id ?? '';

  const stateRef = useRef({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
    rotLon: -36.2,
    rotLat: -33.5,
    targetLon: -36.2,
    targetLat: -33.5,
    zoom: 1,
    targetZoom: 1,
    centerOffsetX: 0,
    targetCenterOffsetX: 0,
    velLon: 0,
    velLat: 0,
    isDragging: false,
    dragMoved: false,
    lastX: 0,
    lastY: 0,
    autoRotate: true,
    showRoutes: true,
    isNight: false,
    hideLabels: false,
    highlightSelected: true,
    drawerOpen: false,
    selectedId: '',
    latestDestId: '',
    hoveredId: '',
    hasGuideFilter: false,
    flightLeg: null as FlightLeg | null,
    destinations: [] as DestinationSeries[],
    visibleDestinations: [] as DestinationSeries[],
  });

  stateRef.current.autoRotate = autoRotate;
  stateRef.current.showRoutes = showRoutes;
  stateRef.current.isNight = isNight;
  stateRef.current.hideLabels = hideLabels;
  stateRef.current.highlightSelected = highlightSelected;
  stateRef.current.drawerOpen = drawerOpen;
  stateRef.current.selectedId = selectedId;
  stateRef.current.latestDestId = latestDestId;
  stateRef.current.hasGuideFilter = hasGuideFilter;
  stateRef.current.flightLeg = flightLeg;
  stateRef.current.destinations = destinations;
  stateRef.current.visibleDestinations = visibleDestinations;
  stateRef.current.targetZoom = zoom;

  // Keep normal 1.0x size unless user explicitly zooms via +/- or touchpad;
  // only smoothly center on selected destination.
  useEffect(() => {
    if (hideLabels) return;
    const dest = destinations.find((d) => d.id === selectedId);
    if (!dest) return;
    stateRef.current.targetLon = -dest.lon;
    stateRef.current.targetLat = Math.max(-62, Math.min(62, -dest.lat));
    stateRef.current.velLon = 0;
    stateRef.current.velLat = 0;
  }, [selectedId, destinations, hideLabels]);

  // Window-level non-passive wheel listener so Mac touchpad scroll & pinch zoom the globe
  // immediately from anywhere on the landing page (while preserving playlist/modal scrolling).
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('.atlas-scroll, [role="dialog"]')) {
        return;
      }
      e.preventDefault();
      if (e.deltaY === 0) return;

      const lineScale = e.deltaMode === 1 ? 24 : 1;
      const dy = e.deltaY * lineScale;
      const sensitivity = e.ctrlKey ? 0.016 : 0.0055;
      const next = Math.max(
        0.85,
        Math.min(3.5, stateRef.current.targetZoom - dy * sensitivity)
      );
      stateRef.current.targetZoom = next;
      setZoom(Number(next.toFixed(2)));
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, []);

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

  useEffect(() => {
    if (spinTrigger <= 0) return;
    setAutoRotate(false);
    stateRef.current.velLon = 24;
  }, [spinTrigger]);

  // Size canvas to full viewport (100vw x 100dvh) so zooming expands cleanly to screen edges
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      stateRef.current.width = w;
      stateRef.current.height = h;
      stateRef.current.targetCenterOffsetX =
        w >= 1024 && stateRef.current.drawerOpen ? -175 : 0;
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Re-evaluate center offset whenever drawerOpen changes
  useEffect(() => {
    const w = stateRef.current.width;
    stateRef.current.targetCenterOffsetX = w >= 1024 && drawerOpen ? -175 : 0;
  }, [drawerOpen]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const visitedCodes = new Set(destinations.map((d) => d.countryCode));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const projection = geoOrthographic().clipAngle(90);
    const path = geoPath(projection, ctx);

    const drawSeaplane = (x: number, y: number, angleRad: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angleRad);
      ctx.fillStyle = 'rgba(24,28,32,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = '#181C20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-5, -16, 10, 32, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FE694C';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-15, -6, 5, 12, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const getGeometry = (s: typeof stateRef.current) => {
      const w = s.width;
      const h = s.height;
      const isMobile = w < 1024;
      const baseR = isMobile
        ? Math.min(w * 0.44, h * 0.33)
        : Math.min(w * 0.25, h * 0.32);
      const cx = w / 2 + s.centerOffsetX;
      const cy = isMobile ? h * (s.flightLeg ? 0.33 : 0.43) : h * 0.5;
      const radius = baseR * s.zoom;
      return { w, h, cx, cy, radius };
    };

    const draw = (nowMs: number) => {
      const s = stateRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { w, h, cx, cy, radius } = getGeometry(s);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Subtle atmospheric backdrop fade as globe fills the entire screen (>1.6x zoom)
      if (s.zoom > 1.5) {
        const bgOpacity = Math.min(0.95, (s.zoom - 1.5) * 0.9);
        ctx.fillStyle = s.isNight
          ? `rgba(7, 22, 34, ${bgOpacity})`
          : `rgba(10, 88, 138, ${bgOpacity})`;
        ctx.fillRect(0, 0, w, h);
      }

      projection
        .translate([cx, cy])
        .scale(radius)
        .rotate([s.rotLon, s.rotLat, 0]);

      // Outer cartoon sticker halo
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 11, 0, Math.PI * 2);
      ctx.fillStyle = s.isNight ? 'rgba(28, 32, 36, 0.85)' : 'rgba(255, 255, 255, 0.88)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#181C20';
      ctx.stroke();

      // Clip interior of globe sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      const oceanGrad = ctx.createRadialGradient(
        cx - radius * 0.28,
        cy - radius * 0.28,
        24,
        cx,
        cy,
        radius
      );
      if (s.isNight) {
        oceanGrad.addColorStop(0, '#1D749E');
        oceanGrad.addColorStop(0.55, '#0E4870');
        oceanGrad.addColorStop(1, '#072742');
      } else {
        oceanGrad.addColorStop(0, '#8EE3EF');
        oceanGrad.addColorStop(0.55, '#1484C4');
        oceanGrad.addColorStop(1, '#005D90');
      }

      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle Lat/Lon graticule
      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = s.isNight ? 'rgba(148, 204, 255, 0.14)' : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      const selectedDestObj =
        !s.hideLabels && s.highlightSelected
          ? s.destinations.find((d) => d.id === s.selectedId)
          : undefined;
      const selectedCountryCode = selectedDestObj?.countryCode;

      const visibleCodes = new Set(s.visibleDestinations.map((d) => d.countryCode));

      for (const feat of orderedFeatures) {
        const code = String(feat.id ?? '').padStart(3, '0');
        const isVisited = visitedCodes.has(code);
        const isMatched = !s.hasGuideFilter || visibleCodes.has(code);
        const isSelectedCountry = selectedCountryCode === code;

        ctx.beginPath();
        path(feat);

        if (isSelectedCountry) {
          const flagImg = getFlagImage(code);
          if (flagImg) {
            const bounds = path.bounds(feat);
            const bw = Math.max(16, bounds[1][0] - bounds[0][0]);
            const bh = Math.max(12, bounds[1][1] - bounds[0][1]);
            ctx.save();
            ctx.clip();
            if (code === '356') {
              // Center India's flag on the mainland so islands (Andaman & Nicobar) don't shift the Ashoka Chakra right
              const mainlandCenter = projection([79.0, 22.0]);
              if (mainlandCenter) {
                const [cx, cy] = mainlandCenter;
                const halfW = Math.max(16, cx - bounds[0][0], bounds[1][0] - cx);
                const halfH = Math.max(12, cy - bounds[0][1], bounds[1][1] - cy);
                ctx.drawImage(flagImg, cx - halfW, cy - halfH, halfW * 2, halfH * 2);
              } else {
                ctx.drawImage(flagImg, bounds[0][0], bounds[0][1], bw, bh);
              }
            } else {
              ctx.drawImage(flagImg, bounds[0][0], bounds[0][1], bw, bh);
            }
            ctx.restore();
          } else {
            ctx.fillStyle = '#FFD166';
            ctx.fill();
          }
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
        } else {
          ctx.fillStyle = isVisited
            ? isMatched
              ? s.isNight
                ? '#2CA57B'
                : '#058163'
              : s.isNight
              ? 'rgba(44, 165, 123, 0.28)'
              : 'rgba(5, 129, 99, 0.28)'
            : s.isNight
            ? '#28333D'
            : '#E7F0E4';
          ctx.fill();
          ctx.lineWidth = isVisited && isMatched ? 1.2 : 0.7;
          ctx.strokeStyle = s.isNight ? '#0B0F12' : '#181C20';
          ctx.stroke();
        }
      }

      if (s.showRoutes && s.visibleDestinations.length > 1) {
        const ordered = [...s.visibleDestinations].sort(
          (a, b) => a.seasonNumber - b.seasonNumber
        );
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFD166';
        for (let i = 0; i < ordered.length - 1; i++) {
          const a = ordered[i];
          const b = ordered[i + 1];
          const interp = geoInterpolate([a.lon, a.lat], [b.lon, b.lat]);
          const coords: [number, number][] = [];
          for (let t = 0; t <= 1; t += 0.1) coords.push(interp(t));
          coords.push([b.lon, b.lat]);
          ctx.beginPath();
          path({ type: 'LineString', coordinates: coords });
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore(); // end sphere clip

      // Crisp Globe Ink Rim
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#181C20';
      ctx.stroke();

      // Destination Sticker Pins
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
        if (!s.hideLabels) {
          if (a.dest.id === s.selectedId) return 1;
          if (b.dest.id === s.selectedId) return -1;
        }
        return 0;
      });

      const pulse = 0.5 + 0.5 * Math.sin(nowMs / 320);

      for (const { dest, x, y } of drawnPins) {
        const isSelected = !s.hideLabels && s.highlightSelected && dest.id === s.selectedId;
        const isLatest = !s.hideLabels && dest.id === s.latestDestId;
        const isHovered = dest.id === s.hoveredId;
        const pinR = isSelected ? 14.5 : isHovered ? 13 : 10.5;

        if (isLatest && !reducedMotion) {
          ctx.beginPath();
          ctx.arc(x, y, pinR + 4 + pulse * 8, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(254, 105, 76, ${0.65 - pulse * 0.5})`;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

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
        ctx.fillText(s.hideLabels ? '?' : String(dest.videos.length), x, y + 0.5);

        if ((isSelected || isHovered || isLatest) && !s.hideLabels) {
          const label =
            isLatest && !isSelected && !isHovered ? `NEW · ${dest.shortName}` : dest.shortName;
          ctx.font = '600 12px Fredoka, sans-serif';
          const tw = ctx.measureText(label).width + 18;
          const bx = Math.max(12, Math.min(w - tw - 12, x - tw / 2));
          const by = Math.max(70, y - 36);

          ctx.fillStyle = isLatest && !isSelected && !isHovered ? '#FE694C' : '#FFFFFF';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, 22, 11);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isLatest && !isSelected && !isHovered ? '#FFFFFF' : '#181C20';
          ctx.fillText(label, bx + tw / 2, by + 11.5);
        }
      }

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

    let needsInitialDraw = true;
    const tick = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const s = stateRef.current;
      const dZoom = s.targetZoom - s.zoom;
      const dOffsetX = s.targetCenterOffsetX - s.centerOffsetX;
      s.zoom += dZoom * 0.14;
      s.centerOffsetX += dOffsetX * 0.12;

      let moving =
        needsInitialDraw ||
        s.isDragging ||
        Boolean(s.flightLeg) ||
        Math.abs(dZoom) > 0.001 ||
        Math.abs(dOffsetX) > 0.25;

      if (!s.isDragging) {
        if (Math.abs(s.velLon) > 0.08 || Math.abs(s.velLat) > 0.08) {
          s.rotLon += s.velLon;
          s.rotLat = Math.max(-62, Math.min(62, s.rotLat + s.velLat));
          s.velLon *= 0.92;
          s.velLat *= 0.92;
          moving = true;
        } else {
          if (s.autoRotate && !reducedMotion && !s.flightLeg) {
            s.targetLon -= 0.12;
            moving = true;
          }
          const dLon = shortestAngleDiff(s.targetLon, s.rotLon);
          const dLat = s.targetLat - s.rotLat;
          if (Math.abs(dLon) > 0.01 || Math.abs(dLat) > 0.01) {
            s.rotLon += dLon * 0.1;
            s.rotLat += dLat * 0.1;
            moving = true;
          }
        }
      }

      if (moving) {
        needsInitialDraw = false;
        draw(now);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [destinations]);

  const getHitDestination = (clientX: number, clientY: number): DestinationSeries | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const s = stateRef.current;
    const isMobile = s.width < 1024;
    const baseR = isMobile
      ? Math.min(s.width * 0.44, s.height * 0.33)
      : Math.min(s.width * 0.25, s.height * 0.32);
    const cx = s.width / 2 + s.centerOffsetX;
    const cy = isMobile ? s.height * (s.flightLeg ? 0.33 : 0.43) : s.height * 0.5;

    const projection = geoOrthographic()
      .translate([cx, cy])
      .scale(baseR * s.zoom)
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
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);

    if (activePointersRef.current.size === 2) {
      const pts = [...activePointersRef.current.values()];
      pinchStartDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartZoomRef.current = stateRef.current.targetZoom;
      stateRef.current.isDragging = false;
      return;
    }

    const s = stateRef.current;
    s.isDragging = true;
    s.dragMoved = false;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.velLon = 0;
    s.velLat = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointersRef.current.size === 2 && pinchStartDistRef.current) {
      const pts = [...activePointersRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const next = Math.max(
        0.85,
        Math.min(3.0, pinchStartZoomRef.current * (dist / pinchStartDistRef.current))
      );
      stateRef.current.targetZoom = next;
      setZoom(Number(next.toFixed(2)));
      return;
    }

    const s = stateRef.current;
    if (s.isDragging) {
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      if (Math.hypot(dx, dy) > 3) {
        s.dragMoved = true;
        if (autoRotate) setAutoRotate(false);
      }
      const dragSensitivity = 0.36 / s.zoom;
      s.rotLon += dx * dragSensitivity;
      s.rotLat = Math.max(-62, Math.min(62, s.rotLat - dy * dragSensitivity));
      s.targetLon = s.rotLon;
      s.targetLat = s.rotLat;
      s.velLon = dx * (0.18 / s.zoom);
      s.velLat = -dy * (0.18 / s.zoom);
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      return;
    }

    const hit = getHitDestination(e.clientX, e.clientY);
    s.hoveredId = hit?.id ?? '';
    setHoveredDest(hit);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartDistRef.current = null;
    }
    const s = stateRef.current;
    if (!s.isDragging) return;
    s.isDragging = false;
    if (!s.dragMoved) {
      const hit = getHitDestination(e.clientX, e.clientY);
      if (hit) {
        setAutoRotate(false);
        setZoom((z) => (z < 1.4 ? 1.4 : z));
        onSelectDestination(hit.id);
      }
    }
  };

  void hoveredDest;
  void selectedDest;

  return (
    <>
      {/* Full-Viewport Globe Canvas (no box edges when zoomed!) */}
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
        className={`fixed inset-0 z-10 w-full h-full touch-none select-none ${
          hoveredDest ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        }`}
        aria-label="Interactive globe with Backpacker Kumar travel pins"
      />

      {/* Bottom-Right Horizontal Controls (matching bottom-left dock baseline) */}
      <div
        className={`pointer-events-auto fixed right-3 sm:right-6 z-30 flex-row items-center gap-1.5 sm:gap-2 ${
          'hidden xl:flex bottom-2.5'
        }`}
      >
        <button
          type="button"
          aria-pressed={showRoutes}
          onClick={() => setShowRoutes((v) => !v)}
          title="Toggle flight routes"
          className={`interactive-lift inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-semibold cursor-pointer ${
            showRoutes
              ? 'bg-light-primary text-light-on-primary'
              : 'bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
          }`}
        >
          <PlaneTakeoff className="w-3.5 h-3.5" />
          <span>Routes</span>
        </button>

        <button
          type="button"
          aria-pressed={autoRotate}
          onClick={() => setAutoRotate((v) => !v)}
          title="Toggle auto-spin"
          className={`interactive-lift inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-semibold cursor-pointer ${
            autoRotate
              ? 'bg-sand-gold text-on-sand-gold'
              : 'bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>Spin</span>
        </button>

        <div className="inline-flex items-center bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high border-2 border-light-on-surface rounded-full sticker-shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => {
              const next = Math.max(0.85, Number((stateRef.current.targetZoom - 0.35).toFixed(2)));
              stateRef.current.targetZoom = next;
              setZoom(next);
            }}
            aria-label="Zoom out globe"
            title="Zoom out"
            className="px-2.5 py-1.5 hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 font-mono text-[11px] font-bold tabular-nums">
            {zoom.toFixed(1)}x
          </span>
          <button
            type="button"
            onClick={() => {
              const next = Math.min(3.5, Number((stateRef.current.targetZoom + 0.35).toFixed(2)));
              stateRef.current.targetZoom = next;
              setZoom(next);
            }}
            aria-label="Zoom in globe"
            title="Zoom in"
            className="px-2.5 py-1.5 hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          {zoom !== 1 && (
            <button
              type="button"
              onClick={() => {
                stateRef.current.targetZoom = 1;
                setZoom(1);
              }}
              aria-label="Reset zoom"
              title="Reset zoom"
              className="px-2 py-1.5 border-l border-light-on-surface/15 hover:bg-lagoon-sky hover:text-on-lagoon-sky cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </>
  );
};

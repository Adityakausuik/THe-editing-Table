/* global ResizeObserver, clearTimeout */
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import * as THREE from "three";
import { MapPin, X } from "lucide-react";
import { GLOBAL_LOCATIONS } from "../../data/globalLocations.js";
import { mediaUrl } from "../../lib/api.js";

const GLOBE_RADIUS = 1.35;

/**
 * Converts geographic latitude and longitude into 3D Cartesian coordinates on the globe
 */
export function latLonToVector3(lat, lon, radius = GLOBE_RADIUS) {
  const latRad = lat * (Math.PI / 180);
  const lonRad = lon * (Math.PI / 180);
  const x = radius * Math.cos(latRad) * Math.sin(lonRad);
  const y = radius * Math.sin(latRad);
  const z = radius * Math.cos(latRad) * Math.cos(lonRad);
  return new THREE.Vector3(x, y, z);
}

/**
 * Normalizes city/country names for consistent geographic matching across Admin records
 */
function normalizeGeoText(val) {
  const cleaned = String(val || "").trim().toLowerCase();
  if (!cleaned) return "";
  if (["uk", "u.k.", "great britain", "england", "britain"].includes(cleaned)) return "united kingdom";
  if (["usa", "u.s.a.", "us", "u.s.", "united states of america"].includes(cleaned)) return "united states";
  if (["uae", "u.a.e.", "united arab emirates"].includes(cleaned)) return "uae";
  return cleaned;
}

function hasValidCoordinates(lat, lon) {
  if (lat === null || lat === undefined || lat === "" || lon === null || lon === undefined || lon === "") {
    return false;
  }
  const nLat = Number(lat);
  const nLon = Number(lon);
  return Number.isFinite(nLat) && Number.isFinite(nLon) && nLat >= -90 && nLat <= 90 && nLon >= -180 && nLon <= 180;
}

/**
 * Filters actual published collaborations belonging to the currently selected globe location.
 */
function matchCompaniesForLocation(activeLoc, collaborations = []) {
  if (!activeLoc || !Array.isArray(collaborations) || collaborations.length === 0) return [];

  const targetCity = normalizeGeoText(activeLoc.city);
  const targetCountry = normalizeGeoText(activeLoc.country);
  const targetLat = Number(activeLoc.lat);
  const targetLon = Number(activeLoc.lon);

  return collaborations.filter((item) => {
    if (!item || item.published === false || item.active === false) return false;
    const isRealRecord = Boolean(item._id || item.id);
    if (!isRealRecord) return false;

    const itemCity = normalizeGeoText(item.city);
    const itemCountry = normalizeGeoText(item.country);

    if (itemCity && targetCity) {
      if (itemCity === targetCity) {
        return !itemCountry || !targetCountry || itemCountry === targetCountry;
      }
      // Also match if city starts/contains clean match e.g. "Toronto" vs "Greater Toronto"
      return false;
    }

    if (!itemCity && itemCountry && targetCountry && itemCountry === targetCountry) {
      return true;
    }

    if (hasValidCoordinates(item.latitude ?? item.lat, item.longitude ?? item.lon)) {
      const cLat = Number(item.latitude ?? item.lat);
      const cLon = Number(item.longitude ?? item.lon);
      if (Number.isFinite(targetLat) && Number.isFinite(targetLon)) {
        const dLat = Math.abs(cLat - targetLat);
        const dLon = Math.min(Math.abs(cLon - targetLon), 360 - Math.abs(cLon - targetLon));
        return Math.hypot(dLat, dLon) <= 3.0;
      }
    }

    return false;
  });
}

/**
 * Generates non-overlapping spherical anchor points around a selected city
 * along the Earth's curvature, preserving exact geographic coordinates when spread apart
 * and cleanly fanning out clustered city companies around the city beacon.
 */
function layoutCompaniesOnSphere(cityLoc, companies, baseAngularRadius = 0.22) {
  if (!cityLoc || !companies.length) return [];

  const anchorLat = Number(cityLoc.lat);
  const anchorLon = Number(cityLoc.lon);
  if (!Number.isFinite(anchorLat) || !Number.isFinite(anchorLon)) return [];

  const cityPos = latLonToVector3(anchorLat, anchorLon, GLOBE_RADIUS);
  const upN = cityPos.clone().normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  let east = new THREE.Vector3().crossVectors(worldUp, upN);
  if (east.lengthSq() < 1e-5) east.set(1, 0, 0);
  east.normalize();
  const north = new THREE.Vector3().crossVectors(upN, east).normalize();

  // Preset angles (avoiding +90deg directly above city beacon where the City Pill sits)
  const PRESET_ANGLES = {
    1: [25],
    2: [152, 28],
    3: [155, 25, -90],
    4: [152, 28, -152, -28],
    5: [155, 25, -162, -18, -90]
  };

  const placedAnchors = [];
  const total = companies.length;
  const minSep = Math.max(0.055, baseAngularRadius * 0.52);

  return companies.map((company, idx) => {
    const rawLat = company.latitude ?? company.lat;
    const rawLon = company.longitude ?? company.lon;
    let spherePos = null;

    if (hasValidCoordinates(rawLat, rawLon)) {
      const candidate = latLonToVector3(Number(rawLat), Number(rawLon), GLOBE_RADIUS);
      const nearCity = candidate.distanceTo(cityPos) < minSep;
      const nearSibling = placedAnchors.some((p) => candidate.distanceTo(p) < minSep);
      if (!nearCity && !nearSibling) {
        spherePos = candidate;
      }
    }

    if (!spherePos) {
      let angleDeg;
      let angularRadius = baseAngularRadius;

      if (PRESET_ANGLES[total]) {
        angleDeg = PRESET_ANGLES[total][idx];
        if (total === 5 && idx === 4) angularRadius = baseAngularRadius + 0.02;
      } else {
        const spanDeg = 290;
        const startDeg = 135;
        const step = spanDeg / Math.max(1, total - 1);
        angleDeg = startDeg + idx * step;
        const ringIdx = Math.floor(idx / 6);
        angularRadius = baseAngularRadius + ringIdx * 0.075 + (idx % 2 === 1 ? 0.02 : 0);
      }

      const angleRad = (angleDeg * Math.PI) / 180;
      const tangentDir = east
        .clone()
        .multiplyScalar(Math.cos(angleRad))
        .addScaledVector(north, Math.sin(angleRad))
        .normalize();

      spherePos = upN
        .clone()
        .multiplyScalar(Math.cos(angularRadius))
        .addScaledVector(tangentDir, Math.sin(angularRadius))
        .normalize()
        .multiplyScalar(GLOBE_RADIUS);
    }

    placedAnchors.push(spherePos);

    return {
      ...company,
      id: String(company._id || company.id || `comp-${idx}`),
      name: company.brandName || company.companyName || company.clientName || company.title || "Partner",
      brandName: company.brandName || company.companyName || company.title || company.clientName || "Partner",
      title: company.title || company.brandName || "",
      brandLogo: company.brandLogo || company.logo || company.companyLogo || "",
      category: company.category || "Collaboration",
      description: company.shortDescription || company.description || "",
      city: company.city || cityLoc.city || cityLoc.name || "",
      country: company.country || cityLoc.country || "",
      spherePos
    };
  });
}

function computeAngularSpreadDeg(points) {
  if (!Array.isArray(points) || points.length < 2) return 0;
  let maxDist = 0;
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const dLat = Number(points[i].lat) - Number(points[j].lat);
      const rawDLon = Math.abs(Number(points[i].lon) - Number(points[j].lon));
      const dLon = Math.min(rawDLon, 360 - rawDLon);
      const approx = Math.hypot(dLat, dLon);
      if (approx > maxDist) maxDist = approx;
    }
  }
  return maxDist;
}

/**
 * Builds an elevated 3D bezier arc curve connecting two points on the sphere surface
 */
function createCurvedArc(p1, p2, radius = GLOBE_RADIUS, liftScale = 0.14, baseLift = 0.16) {
  const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  const distance = p1.distanceTo(p2);
  const elevation = radius + baseLift + distance * liftScale;
  mid.normalize().multiplyScalar(elevation);
  return new THREE.QuadraticBezierCurve3(p1, mid, p2);
}

/**
 * Recursively disposes Three.js children in a group cleanly
 */
function clearGroup(group) {
  while (group.children.length > 0) {
    const obj = group.children[0];
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
    group.remove(obj);
  }
}

export default function Interactive3DGlobe({
  activeLocation,
  locations = GLOBAL_LOCATIONS,
  collaborations = [],
  viewLevel = "global", // "global" | "country" | "city" | "company"
  selectedCountry = null,
  countryCities = [],
  selectedCity = null,
  cityCompanies = [],
  selectedCompany = null,
  onSelectLocation,
  onSelectCity,
  onSelectCompany,
  onUserInteractionChange,
  fillContainer = false
}) {
  const mountRef = useRef(null);
  const labelRef = useRef(null);
  const cityDomRefs = useRef(new Map());
  const companyDomRefs = useRef(new Map());

  const [webglSupported, setWebglSupported] = useState(true);
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [zoomMarkersReady, setZoomMarkersReady] = useState(false);

  // Refs synced every render so RAF loop never closes over stale values
  const viewLevelRef = useRef(viewLevel);
  viewLevelRef.current = viewLevel;
  const activeLocationRef = useRef(activeLocation);
  activeLocationRef.current = activeLocation;
  const locationsRef = useRef(locations);
  locationsRef.current = locations;
  const selectedCountryRef = useRef(selectedCountry);
  selectedCountryRef.current = selectedCountry;
  const selectedCityRef = useRef(selectedCity);
  selectedCityRef.current = selectedCity;
  const selectedCompanyRef = useRef(selectedCompany);
  selectedCompanyRef.current = selectedCompany;
  const onSelectCityRef = useRef(onSelectCity);
  onSelectCityRef.current = onSelectCity;
  const onSelectCompanyRef = useRef(onSelectCompany);
  onSelectCompanyRef.current = onSelectCompany;

  // Cities with valid coordinates for zoomed country view
  const mappableCities = useMemo(() => {
    if (!Array.isArray(countryCities)) return [];
    return countryCities
      .filter((c) => c && hasValidCoordinates(c.lat, c.lon))
      .map((c) => ({
        ...c,
        lat: Number(c.lat),
        lon: Number(c.lon),
        spherePos: latLonToVector3(Number(c.lat), Number(c.lon), GLOBE_RADIUS)
      }));
  }, [countryCities]);

  const mappableCitiesRef = useRef(mappableCities);
  mappableCitiesRef.current = mappableCities;

  // Companies plotted on globe (in city/company view use cityCompanies, in global view keep activeLocation matches)
  const laidOutCompanies = useMemo(() => {
    if (viewLevel === "city" || viewLevel === "company") {
      const anchor = selectedCity && hasValidCoordinates(selectedCity.lat, selectedCity.lon)
        ? selectedCity
        : selectedCountry && hasValidCoordinates(selectedCountry.lat, selectedCountry.lon)
          ? selectedCountry
          : activeLocation;
      const sourceList = Array.isArray(cityCompanies) ? cityCompanies : [];
      return layoutCompaniesOnSphere(anchor, sourceList, 0.085);
    }
    if (viewLevel === "global") {
      const matched = matchCompaniesForLocation(activeLocation, collaborations);
      return layoutCompaniesOnSphere(activeLocation, matched, 0.22);
    }
    return [];
  }, [viewLevel, selectedCity, selectedCountry, activeLocation, cityCompanies, collaborations]);

  const laidOutCompaniesRef = useRef(laidOutCompanies);
  laidOutCompaniesRef.current = laidOutCompanies;

  const rebuildMarkersRef = useRef(null);
  const rebuildArcsRef = useRef(null);
  const rebuildCompanyLinksRef = useRef(null);

  // Camera zoom & focus shader state refs
  const targetCameraZ = useRef(4.2);
  const currentCameraZ = useRef(4.2);
  const highlightTarget = useRef({ dir: new THREE.Vector3(0, 0, 1), strength: 0, cosRadius: 0.9 });
  const highlightCurrent = useRef({ dir: new THREE.Vector3(0, 0, 1), strength: 0, cosRadius: 0.9 });

  // Interaction refs
  const isDragging = useRef(false);
  const pointerStart = useRef({ x: 0, y: 0 });
  const prevPointer = useRef({ x: 0, y: 0 });
  const velocity = useRef({ x: 0, y: 0 });
  const targetRotation = useRef({ x: 0.25, y: -0.96 });
  const currentRotation = useRef({ x: 0.25, y: -0.96 });
  const idleTimer = useRef(null);

  const notifyUserInteraction = useCallback((interacting) => {
    if (onUserInteractionChange) {
      onUserInteractionChange(interacting);
    }
  }, [onUserInteractionChange]);

  // Clear local popover when context switches
  useEffect(() => {
    setSelectedCompanyId(null);
  }, [activeLocation?.id, viewLevel, selectedCity?.id, selectedCountry?.code]);

  // Smooth staggered reveal for city/company markers on entering zoomed views
  useEffect(() => {
    if (viewLevel === "global") {
      setZoomMarkersReady(false);
      return;
    }
    setZoomMarkersReady(false);
    const t = setTimeout(() => setZoomMarkersReady(true), 240);
    return () => clearTimeout(t);
  }, [viewLevel, selectedCountry?.code, selectedCity?.id]);

  // Compute rotation, zoom Z distance, shader highlight & markers when viewLevel / selection changes
  useEffect(() => {
    let focusLat = activeLocation?.lat ?? 20;
    let focusLon = activeLocation?.lon ?? 0;
    let camZ = 4.2;
    let hlStrength = 0.0;
    let hlCosRadius = 0.92;
    let markerSource = locationsRef.current;

    if (viewLevel === "country" && selectedCountry && hasValidCoordinates(selectedCountry.lat, selectedCountry.lon)) {
      focusLat = Number(selectedCountry.lat);
      focusLon = Number(selectedCountry.lon);
      const spreadDeg = computeAngularSpreadDeg(mappableCities);
      const baseZ = spreadDeg > 30 ? 3.12 : spreadDeg > 14 ? 2.86 : 2.66;
      camZ = baseZ;
      hlStrength = 1.0;
      const radiusDeg = Math.max(10, Math.min(24, spreadDeg * 0.65 + 9));
      hlCosRadius = Math.cos((radiusDeg * Math.PI) / 180);
      markerSource = mappableCities.length > 0
        ? mappableCities.map((c) => ({ ...c, isCityMarker: true }))
        : [{ id: selectedCountry.code, lat: focusLat, lon: focusLon, isCountryMarker: true }];
    } else if (viewLevel === "city" && selectedCity && hasValidCoordinates(selectedCity.lat, selectedCity.lon)) {
      focusLat = Number(selectedCity.lat);
      focusLon = Number(selectedCity.lon);
      camZ = 2.28;
      hlStrength = 0.95;
      hlCosRadius = Math.cos((5.5 * Math.PI) / 180);
      markerSource = [{ ...selectedCity, lat: focusLat, lon: focusLon, isCityMarker: true }];
    } else if (viewLevel === "company" && selectedCompany) {
      const cLat = selectedCompany.markerLat ?? selectedCompany.latitude ?? selectedCity?.lat ?? selectedCountry?.lat;
      const cLon = selectedCompany.markerLon ?? selectedCompany.longitude ?? selectedCity?.lon ?? selectedCountry?.lon;
      if (hasValidCoordinates(cLat, cLon)) {
        focusLat = Number(cLat);
        focusLon = Number(cLon);
      }
      camZ = 2.08;
      hlStrength = 0.9;
      hlCosRadius = Math.cos((4.0 * Math.PI) / 180);
      markerSource = selectedCity && hasValidCoordinates(selectedCity.lat, selectedCity.lon)
        ? [{ ...selectedCity, isCityMarker: true }]
        : [];
    } else if (!activeLocation) {
      return;
    }

    const latRad = Number(focusLat) * (Math.PI / 180);
    const lonRad = Number(focusLon) * (Math.PI / 180);
    const rotX = viewLevel === "global"
      ? Math.max(-0.62, Math.min(0.72, latRad * 0.65))
      : Math.max(-1.12, Math.min(1.12, latRad));

    targetRotation.current = { x: rotX, y: -lonRad };
    targetCameraZ.current = camZ;

    highlightTarget.current = {
      dir: latLonToVector3(Number(focusLat), Number(focusLon), 1).normalize(),
      strength: hlStrength,
      cosRadius: hlCosRadius
    };

    if (rebuildMarkersRef.current) {
      rebuildMarkersRef.current(markerSource, viewLevel);
    }
    if (rebuildArcsRef.current) {
      if (viewLevel === "global") {
        rebuildArcsRef.current(activeLocation?.id, locationsRef.current);
      } else if (viewLevel === "country" && mappableCities.length > 1) {
        rebuildArcsRef.current(mappableCities[0].id, mappableCities);
      } else {
        rebuildArcsRef.current(null, []);
      }
    }
  }, [activeLocation, viewLevel, selectedCountry, selectedCity, selectedCompany, mappableCities, locations]);

  // Rebuild city-to-company glowing connections whenever active anchor or companies change
  useEffect(() => {
    const anchor = (viewLevel === "city" || viewLevel === "company")
      ? (selectedCity && hasValidCoordinates(selectedCity.lat, selectedCity.lon)
          ? selectedCity
          : selectedCountry)
      : activeLocation;
    if (rebuildCompanyLinksRef.current) {
      rebuildCompanyLinksRef.current(anchor, laidOutCompanies, viewLevel);
    }
  }, [activeLocation, selectedCity, selectedCountry, laidOutCompanies, viewLevel]);

  // Initialize Three.js WebGL 3D Realistic Earth Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl");
      if (!gl) {
        setWebglSupported(false);
        return;
      }
    } catch {
      setWebglSupported(false);
      return;
    }

    let animationFrameId;
    let width = container.clientWidth || 420;
    let height = container.clientHeight || 390;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(aspect < 1 ? 40 / aspect : 40, aspect, 0.1, 100);
    camera.position.set(0, 0, 4.2);

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // 3. Soft Grounding Drop Shadow on Wall Plane
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext("2d");
    const shadowGrad = sCtx.createRadialGradient(64, 64, 12, 64, 64, 64);
    shadowGrad.addColorStop(0, "rgba(22, 34, 48, 0.30)");
    shadowGrad.addColorStop(0.45, "rgba(30, 45, 55, 0.14)");
    shadowGrad.addColorStop(1, "rgba(30, 45, 55, 0)");
    sCtx.fillStyle = shadowGrad;
    sCtx.fillRect(0, 0, 128, 128);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(2.8, 2.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -1.46;
    scene.add(shadowMesh);

    // 4. Globe Root Group ('XYZ' = Rx * Ry in Three.js, applying Ry(-lon) first then Rx(+lat) to dead-center any lat/lon)
    const globeGroup = new THREE.Group();
    globeGroup.rotation.order = "XYZ";
    scene.add(globeGroup);

    // 5. High-Resolution Local Satellite Earth Textures with cold-load fallback readiness
    const textureLoader = new THREE.TextureLoader();
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    let earthMatRef = null;

    const dayMap = textureLoader.load("/assets/earth_atmos_2048.jpg", () => {
      if (earthMatRef) {
        earthMatRef.uniforms.uMapReady.value = 1.0;
      }
    });
    dayMap.colorSpace = THREE.SRGBColorSpace;
    dayMap.anisotropy = maxAnisotropy;

    const lightsMap = textureLoader.load("/assets/earth_lights_2048.png");
    lightsMap.colorSpace = THREE.SRGBColorSpace;
    lightsMap.anisotropy = maxAnisotropy;

    const normalMap = textureLoader.load("/assets/earth_normal_2048.jpg");
    normalMap.anisotropy = maxAnisotropy;

    const specularMap = textureLoader.load("/assets/earth_specular_2048.jpg");
    specularMap.anisotropy = maxAnisotropy;

    const cloudMap = textureLoader.load("/assets/earth_clouds_1024.png");
    cloudMap.anisotropy = maxAnisotropy;

    // 6. Realistic Planetary Earth Surface Shader
    const sunDirection = new THREE.Vector3(-0.46, 0.38, 0.80).normalize();
    const sphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);
    const earthMat = new THREE.ShaderMaterial({
      uniforms: {
        uDayMap: { value: dayMap },
        uLightsMap: { value: lightsMap },
        uNormalMap: { value: normalMap },
        uSpecularMap: { value: specularMap },
        uCloudMap: { value: cloudMap },
        uSunDir: { value: sunDirection },
        uMapReady: { value: dayMap.image && dayMap.image.complete ? 1.0 : 0.0 },
        uHighlightDir: { value: new THREE.Vector3(0, 0, 1) },
        uHighlightStrength: { value: 0.0 },
        uHighlightCosRadius: { value: 0.92 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vPositionView;
        varying vec3 vSmoothNormalView;
        varying vec3 vTangentView;
        varying vec3 vBitangentView;
        varying vec3 vGlobePos;

        void main() {
          vUv = uv;
          vec3 p = normalize(normal);
          // Maps mesh space (pre -PI/2 Y rotation) cleanly into globeGroup geographic XYZ
          vGlobePos = normalize(vec3(-position.z, position.y, position.x));
          float xzLen = length(vec2(p.x, p.z));
          vec3 T = xzLen > 0.001 ? normalize(vec3(p.z, 0.0, -p.x)) : vec3(1.0, 0.0, 0.0);
          vec3 B = normalize(cross(p, T));

          vSmoothNormalView = normalize(normalMatrix * p);
          vTangentView = normalize(normalMatrix * T);
          vBitangentView = normalize(normalMatrix * B);

          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vPositionView = mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uDayMap;
        uniform sampler2D uLightsMap;
        uniform sampler2D uNormalMap;
        uniform sampler2D uSpecularMap;
        uniform sampler2D uCloudMap;
        uniform vec3 uSunDir;
        uniform float uMapReady;
        uniform vec3 uHighlightDir;
        uniform float uHighlightStrength;
        uniform float uHighlightCosRadius;

        varying vec2 vUv;
        varying vec3 vPositionView;
        varying vec3 vSmoothNormalView;
        varying vec3 vTangentView;
        varying vec3 vBitangentView;
        varying vec3 vGlobePos;

        void main() {
          vec3 dayTex = texture2D(uDayMap, vUv).rgb;
          vec3 fallbackOcean = vec3(0.06, 0.25, 0.56);
          vec3 dayRaw = mix(fallbackOcean, dayTex, uMapReady);
          vec3 nightRaw = texture2D(uLightsMap, vUv).rgb;
          vec3 mapN = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
          mapN.xy *= 1.15;

          vec3 N = normalize(
            normalize(vTangentView) * mapN.x +
            normalize(vBitangentView) * mapN.y +
            normalize(vSmoothNormalView) * mapN.z
          );
          vec3 smoothN = normalize(vSmoothNormalView);
          vec3 viewDir = normalize(-vPositionView);

          float oceanMask = smoothstep(0.25, 0.75, texture2D(uSpecularMap, vUv).r);
          float cloudDensity = texture2D(uCloudMap, vUv).a;

          // Deep sapphire oceans vs rich balanced continental terrain (no blown-out deserts)
          vec3 oceanAlbedo = mix(dayRaw, dayRaw * vec3(0.68, 1.00, 1.52) + vec3(0.006, 0.026, 0.088), 0.78);
          vec3 landAlbedo = pow(max(dayRaw, vec3(0.001)), vec3(1.04)) * 1.06;
          vec3 albedo = mix(landAlbedo, oceanAlbedo, oceanMask);

          float NdotL = dot(N, uSunDir);
          float diffuse = max(NdotL, 0.0);

          // Natural orbital illumination + subtle cloud shadow attenuation
          vec3 litColor = albedo * (0.24 + 1.08 * pow(diffuse, 0.88));
          litColor *= (1.0 - cloudDensity * 0.14 * (1.0 - uHighlightStrength * 0.65));

          // Subtle crisp sunlight glint across oceans
          vec3 halfVec = normalize(uSunDir + viewDir);
          float spec = pow(max(dot(N, halfVec), 0.0), 46.0) * oceanMask * 0.28;
          litColor += vec3(0.84, 0.93, 1.0) * spec;

          // Warm golden city lights glowing subtly in dusk & metropolitan corridors
          float twilightWeight = smoothstep(0.55, -0.10, NdotL);
          vec3 cityLights = nightRaw * vec3(1.25, 0.86, 0.42) * (0.14 + 1.25 * twilightWeight);
          litColor += cityLights;

          // Focused geographic highlight: brighten selected country & add delicate perimeter halo
          if (uHighlightStrength > 0.001) {
            float regionDot = dot(normalize(vGlobePos), normalize(uHighlightDir));
            float insideMask = smoothstep(uHighlightCosRadius - 0.025, uHighlightCosRadius + 0.015, regionDot);
            float haloBand = exp(-pow((regionDot - uHighlightCosRadius) / 0.018, 2.0));
            // Subtle dim outside selected region + gentle warmth/clarity inside
            litColor *= mix(1.0, 0.82 + 0.34 * insideMask, uHighlightStrength * 0.55);
            litColor += vec3(0.95, 0.82, 0.46) * haloBand * 0.22 * uHighlightStrength;
          }

          // Delicate Rayleigh atmospheric blue limb scatter on Earth horizon
          float rim = 1.0 - max(dot(smoothN, viewDir), 0.0);
          float atmoRim = pow(rim, 3.4) * 0.72;
          vec3 skyScatter = mix(vec3(0.16, 0.46, 0.92), vec3(0.45, 0.78, 1.0), pow(rim, 2.0));
          litColor = mix(litColor, skyScatter, clamp(atmoRim, 0.0, 0.72));

          gl_FragColor = vec4(litColor, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    earthMatRef = earthMat;
    if (dayMap.image && dayMap.image.complete) {
      earthMat.uniforms.uMapReady.value = 1.0;
    }
    const earthMesh = new THREE.Mesh(sphereGeo, earthMat);
    // Align texture Prime Meridian (lon 0) with mathematical coordinate Z+
    earthMesh.rotation.y = -Math.PI / 2;
    globeGroup.add(earthMesh);

    // 7. Soft Feathered Swirling Cloud Layer hovering above continents (fades smoothly during close-up zoom)
    const cloudGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.012, 64, 64);
    const cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        uCloudMap: { value: cloudMap },
        uSunDir: { value: sunDirection },
        uCloudOpacityScale: { value: 1.0 }
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vPositionView;
        void main() {
          vUv = uv;
          vNormalView = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vPositionView = mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uCloudMap;
        uniform vec3 uSunDir;
        uniform float uCloudOpacityScale;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vPositionView;
        void main() {
          // earth_clouds_1024.png encodes cloud density smoothly in its alpha channel
          float c = texture2D(uCloudMap, vUv).a;
          float alpha = pow(clamp(c, 0.0, 1.0), 1.15) * 0.74 * uCloudOpacityScale;
          float nDotL = dot(normalize(vNormalView), uSunDir);
          float cloudLight = clamp(nDotL * 0.55 + 0.55, 0.45, 1.0);
          vec3 cloudCol = mix(vec3(0.74, 0.84, 0.96), vec3(1.0, 1.0, 1.0), cloudLight);
          gl_FragColor = vec4(cloudCol, alpha);
        }
      `
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    cloudMesh.rotation.y = -Math.PI / 2;
    globeGroup.add(cloudMesh);

    // 8. Thin Feathered Sapphire Atmospheric Limb Glow
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.042, 64, 64);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: `
        varying vec3 vNormalView;
        varying vec3 vPositionView;
        void main() {
          vNormalView = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vPositionView = mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormalView;
        varying vec3 vPositionView;
        void main() {
          vec3 viewDir = normalize(-vPositionView);
          float dotVal = dot(normalize(vNormalView), -viewDir);
          float rimStrength = smoothstep(0.01, 0.285, dotVal);
          float alpha = pow(clamp(rimStrength, 0.0, 1.0), 3.2) * 0.50;
          vec3 haloColor = mix(vec3(0.16, 0.46, 0.90), vec3(0.46, 0.78, 1.0), rimStrength);
          gl_FragColor = vec4(haloColor, alpha);
        }
      `
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // 9. City Hub Markers, Inter-Hub Arcs & Dynamic City-to-Company Network
    const markerGroup = new THREE.Group();
    const arcGroup = new THREE.Group();
    const companyGroup = new THREE.Group();
    globeGroup.add(markerGroup);
    globeGroup.add(arcGroup);
    globeGroup.add(companyGroup);

    const pulseRings = [];
    const arcParticles = [];
    const companyParticles = [];

    function rebuildMarkers(currentLocations, mode = viewLevelRef.current) {
      clearGroup(markerGroup);
      pulseRings.length = 0;

      const locs = Array.isArray(currentLocations) ? currentLocations : [];
      const isZoomed = mode !== "global";
      const dotRadius = mode === "city" || mode === "company" ? 0.015 : isZoomed ? 0.022 : 0.028;
      const ringInner = mode === "city" || mode === "company" ? 0.021 : isZoomed ? 0.030 : 0.038;
      const ringOuter = mode === "city" || mode === "company" ? 0.031 : isZoomed ? 0.044 : 0.056;

      locs.forEach((loc) => {
        if (!hasValidCoordinates(loc?.lat, loc?.lon)) return;
        const pos = latLonToVector3(Number(loc.lat), Number(loc.lon), GLOBE_RADIUS);

        const dotGeo = new THREE.SphereGeometry(dotRadius, 16, 16);
        const dotMat = new THREE.MeshBasicMaterial({
          color: loc.isCityMarker ? 0xffdf7a : 0xf7d872
        });
        const dotMesh = new THREE.Mesh(dotGeo, dotMat);
        dotMesh.position.copy(pos);
        dotMesh.userData = {
          locationId: loc.id,
          cityId: loc.isCityMarker ? loc.id : null
        };
        markerGroup.add(dotMesh);

        const ringGeo = new THREE.RingGeometry(ringInner, ringOuter, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xf7dc88,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.copy(pos.clone().multiplyScalar(1.006));
        ringMesh.lookAt(pos.clone().multiplyScalar(2));
        ringMesh.userData = {
          locationId: loc.id,
          cityId: loc.isCityMarker ? loc.id : null
        };
        markerGroup.add(ringMesh);

        pulseRings.push({ mesh: ringMesh, locId: loc.id });
      });
    }

    function rebuildArcs(currentActiveId, currentLocations) {
      clearGroup(arcGroup);
      arcParticles.length = 0;

      const locs = Array.isArray(currentLocations) ? currentLocations : [];
      if (locs.length < 2) return;
      const activeLoc = locs.find((l) => l.id === currentActiveId) || locs[0];
      if (!activeLoc || !hasValidCoordinates(activeLoc.lat, activeLoc.lon)) return;
      const pActive = latLonToVector3(Number(activeLoc.lat), Number(activeLoc.lon), GLOBE_RADIUS);

      locs.forEach((destLoc) => {
        if (destLoc.id === activeLoc.id || !hasValidCoordinates(destLoc.lat, destLoc.lon)) return;
        const pDest = latLonToVector3(Number(destLoc.lat), Number(destLoc.lon), GLOBE_RADIUS);
        const isLocalCityArc = Boolean(destLoc.isConfiguredCity || destLoc.cityKey || destLoc.key);
        const curve = createCurvedArc(
          pActive,
          pDest,
          GLOBE_RADIUS,
          isLocalCityArc ? 0.08 : 0.14,
          isLocalCityArc ? 0.035 : 0.16
        );
        const points = curve.getPoints(48);

        const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
        const lineMat = new THREE.LineBasicMaterial({
          color: 0xf2cf72,
          transparent: true,
          opacity: isLocalCityArc ? 0.52 : 0.42
        });
        const lineMesh = new THREE.Line(lineGeo, lineMat);
        arcGroup.add(lineMesh);

        const particleGeo = new THREE.SphereGeometry(isLocalCityArc ? 0.011 : 0.018, 10, 10);
        const particleMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
        const particleMesh = new THREE.Mesh(particleGeo, particleMat);
        arcGroup.add(particleMesh);

        arcParticles.push({
          mesh: particleMesh,
          curve,
          progress: Math.random()
        });
      });
    }

    function rebuildCompanyLinks(cityLoc, companyList, mode = viewLevelRef.current) {
      clearGroup(companyGroup);
      companyParticles.length = 0;

      if (!cityLoc || !hasValidCoordinates(cityLoc.lat, cityLoc.lon) || !Array.isArray(companyList) || companyList.length === 0) return;
      const pCity = latLonToVector3(Number(cityLoc.lat), Number(cityLoc.lon), GLOBE_RADIUS);
      const isCloseZoom = mode === "city" || mode === "company";

      companyList.forEach((comp, idx) => {
        const pComp = comp.spherePos;
        if (!pComp) return;

        const curve = createCurvedArc(
          pCity,
          pComp,
          GLOBE_RADIUS,
          isCloseZoom ? 0.10 : 0.18,
          isCloseZoom ? 0.025 : 0.06
        );
        const points = curve.getPoints(36);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
        const lineMat = new THREE.LineBasicMaterial({
          color: 0xffdf85,
          transparent: true,
          opacity: 0.88
        });
        companyGroup.add(new THREE.Line(lineGeo, lineMat));

        const endDotGeo = new THREE.SphereGeometry(isCloseZoom ? 0.015 : 0.022, 12, 12);
        const endDotMat = new THREE.MeshBasicMaterial({ color: 0xffe89e });
        const endDot = new THREE.Mesh(endDotGeo, endDotMat);
        endDot.position.copy(pComp);
        endDot.userData = { companyId: comp.id };
        companyGroup.add(endDot);

        const endHaloGeo = new THREE.RingGeometry(
          isCloseZoom ? 0.020 : 0.028,
          isCloseZoom ? 0.030 : 0.042,
          24
        );
        const endHaloMat = new THREE.MeshBasicMaterial({
          color: 0xf7d872,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78
        });
        const endHalo = new THREE.Mesh(endHaloGeo, endHaloMat);
        endHalo.position.copy(pComp.clone().multiplyScalar(1.005));
        endHalo.lookAt(pComp.clone().multiplyScalar(2));
        endHalo.userData = { companyId: comp.id };
        companyGroup.add(endHalo);

        const pulseGeo = new THREE.SphereGeometry(isCloseZoom ? 0.010 : 0.016, 10, 10);
        const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
        companyGroup.add(pulseMesh);

        companyParticles.push({
          mesh: pulseMesh,
          curve,
          progress: (idx * 0.23) % 1
        });
      });
    }

    rebuildMarkersRef.current = rebuildMarkers;
    rebuildArcsRef.current = rebuildArcs;
    rebuildCompanyLinksRef.current = rebuildCompanyLinks;

    rebuildMarkers(locationsRef.current);
    rebuildArcs(activeLocationRef.current?.id, locationsRef.current);
    rebuildCompanyLinks(activeLocationRef.current, laidOutCompaniesRef.current);

    // 10. Pointer Drag & Click Handling (Mouse & Touch)
    const canvasElem = renderer.domElement;

    const onPointerDown = (e) => {
      isDragging.current = true;
      velocity.current = { x: 0, y: 0 };
      pointerStart.current = { x: e.clientX, y: e.clientY };
      prevPointer.current = { x: e.clientX, y: e.clientY };
      notifyUserInteraction(true);
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };

    const onPointerMove = (e) => {
      if (!isDragging.current) return;
      const deltaX = e.clientX - prevPointer.current.x;
      const deltaY = e.clientY - prevPointer.current.y;
      prevPointer.current = { x: e.clientX, y: e.clientY };

      const rotSpeed = 0.0055 * Math.min(1, currentCameraZ.current / 4.2);
      targetRotation.current.y += deltaX * rotSpeed;
      targetRotation.current.x += deltaY * rotSpeed;
      targetRotation.current.x = Math.max(-1.12, Math.min(1.12, targetRotation.current.x));

      velocity.current = { x: deltaY * rotSpeed, y: deltaX * rotSpeed };
    };

    const onPointerUp = (e) => {
      if (!isDragging.current) return;
      isDragging.current = false;

      const dragDist = Math.hypot(e.clientX - pointerStart.current.x, e.clientY - pointerStart.current.y);
      if (dragDist < 6) {
        const rect = canvasElem.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);

        const mode = viewLevelRef.current;
        if (mode === "city" || mode === "company") {
          const compHits = raycaster.intersectObjects(companyGroup.children);
          const hitCompId = compHits.find((h) => h.object?.userData?.companyId)?.object?.userData?.companyId;
          if (hitCompId && onSelectCompanyRef.current) {
            const found = (laidOutCompaniesRef.current || []).find((c) => c.id === hitCompId);
            if (found) onSelectCompanyRef.current(found);
          }
        } else {
          const intersects = raycaster.intersectObjects(markerGroup.children);
          if (intersects.length > 0) {
            const { locationId, cityId } = intersects[0].object.userData || {};
            if (mode === "country" && cityId && onSelectCityRef.current) {
              const foundCity = (mappableCitiesRef.current || []).find((c) => c.id === cityId);
              if (foundCity) onSelectCityRef.current(foundCity);
            } else if (locationId && onSelectLocation) {
              const locs = locationsRef.current || GLOBAL_LOCATIONS;
              const hitIdx = locs.findIndex((l) => l.id === locationId);
              if (hitIdx !== -1) {
                onSelectLocation(hitIdx, locationId);
              }
            }
          } else {
            setSelectedCompanyId(null);
          }
        }
      }

      if (idleTimer.current) clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => {
        notifyUserInteraction(false);
      }, 8000);
    };

    canvasElem.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    // 11. Resize handling
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect;
        if (cr.width > 0 && cr.height > 0) {
          width = cr.width;
          height = cr.height;
          const currentAspect = width / height;
          camera.aspect = currentAspect;
          camera.fov = currentAspect < 1 ? 40 / currentAspect : 40;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
        }
      }
    });
    resizeObserver.observe(container);

    // 12. 60fps Render & GPU-Accelerated Projection Loop (zero per-frame React re-renders)
    const clock = new THREE.Clock();
    const tmpLocalPos = new THREE.Vector3();
    const tmpWorldPos = new THREE.Vector3();
    const tmpNormal = new THREE.Vector3();
    const camDir = new THREE.Vector3();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const rawDelta = clock.getDelta();
      const delta = Math.min(rawDelta, 0.1);
      const time = clock.getElapsedTime();

      const rotEase = isDragging.current
        ? 1 - Math.exp(-delta * 18.0)
        : 1 - Math.exp(-delta * 4.8);

      if (!isDragging.current && Math.abs(velocity.current.y) > 0.0001) {
        targetRotation.current.y += velocity.current.y * (delta * 60);
        velocity.current.y *= Math.pow(0.94, delta * 60);
      }

      // Shortest angular arc along longitude so globe never spins > 180 deg the long way
      let diffY = (targetRotation.current.y - currentRotation.current.y) % (Math.PI * 2);
      if (diffY > Math.PI) diffY -= Math.PI * 2;
      if (diffY < -Math.PI) diffY += Math.PI * 2;
      currentRotation.current.x += (targetRotation.current.x - currentRotation.current.x) * rotEase;
      currentRotation.current.y += diffY * rotEase;

      // Smooth zoom camera transition
      const mode = viewLevelRef.current;
      const zoomEase = 1 - Math.exp(-delta * 4.4);
      const isPortraitAspect = width / Math.max(1, height) < 0.95;
      const zoomOffset = isPortraitAspect && mode !== "global" ? 0.24 : 0;
      const desiredZ = targetCameraZ.current + zoomOffset;
      currentCameraZ.current += (desiredZ - currentCameraZ.current) * zoomEase;
      camera.position.z = currentCameraZ.current;

      // Smooth shader region highlight + soft cloud thinning during zoom
      const hlEase = 1 - Math.exp(-delta * 5.0);
      highlightCurrent.current.dir.lerp(highlightTarget.current.dir, hlEase).normalize();
      highlightCurrent.current.strength += (highlightTarget.current.strength - highlightCurrent.current.strength) * hlEase;
      highlightCurrent.current.cosRadius += (highlightTarget.current.cosRadius - highlightCurrent.current.cosRadius) * hlEase;
      earthMat.uniforms.uHighlightDir.value.copy(highlightCurrent.current.dir);
      earthMat.uniforms.uHighlightStrength.value = highlightCurrent.current.strength;
      earthMat.uniforms.uHighlightCosRadius.value = highlightCurrent.current.cosRadius;
      cloudMat.uniforms.uCloudOpacityScale.value = 1.0 - highlightCurrent.current.strength * 0.62;

      globeGroup.rotation.x = currentRotation.current.x;
      globeGroup.rotation.y = currentRotation.current.y;
      cloudMesh.rotation.y += delta * 0.011;
      globeGroup.updateMatrixWorld();

      const curActiveLoc = activeLocationRef.current;
      const curActiveCity = selectedCityRef.current;

      // Pulse location beacon rings
      pulseRings.forEach((p) => {
        const isActive = mode === "country"
          ? true
          : p.locId === (curActiveCity?.id || curActiveLoc?.id);
        const speed = isActive ? 2.5 : 1.5;
        const wave = (time * speed) % 1;
        const scale = isActive ? 1.0 + wave * 1.45 : 1.0 + wave * 0.75;
        p.mesh.scale.set(scale, scale, 1);
        p.mesh.material.opacity = isActive ? (1 - wave) * 0.92 : (1 - wave) * 0.40;
      });

      // Animate traveling particles along inter-hub arcs & company links
      arcParticles.forEach((p) => {
        p.progress = (p.progress + delta * 0.38) % 1;
        p.mesh.position.copy(p.curve.getPoint(p.progress));
      });
      companyParticles.forEach((p) => {
        p.progress = (p.progress + delta * 0.55) % 1;
        p.mesh.position.copy(p.curve.getPoint(p.progress));
      });

      camDir.copy(camera.position).normalize();

      // Update floating Anchor Pill (active hub in global mode, or active city anchor in city/company zoom)
      let cityScreenX = width * 0.5;
      let cityScreenY = height * 0.5;
      let cityVisible = false;
      const pillTarget = (mode === "city" || mode === "company")
        ? (curActiveCity && hasValidCoordinates(curActiveCity.lat, curActiveCity.lon) ? curActiveCity : curActiveLoc)
        : mode === "global"
          ? curActiveLoc
          : null;

      if (labelRef.current && pillTarget && hasValidCoordinates(pillTarget.lat, pillTarget.lon)) {
        tmpLocalPos.copy(latLonToVector3(Number(pillTarget.lat), Number(pillTarget.lon), GLOBE_RADIUS));
        tmpWorldPos.copy(tmpLocalPos).applyMatrix4(globeGroup.matrixWorld);
        tmpNormal.copy(tmpWorldPos).normalize();
        const dot = tmpNormal.dot(camDir);

        if (dot > 0.14) {
          cityVisible = true;
          const projected = tmpWorldPos.project(camera);
          const rawX = (projected.x * 0.5 + 0.5) * width;
          const rawY = (-(projected.y * 0.5) + 0.5) * height;
          cityScreenX = Math.max(70, Math.min(width - 70, rawX));
          cityScreenY = Math.max(36, Math.min(height - 20, rawY));
          const fade = Math.min(1, (dot - 0.14) / 0.18);

          labelRef.current.style.transform = `translate3d(${cityScreenX.toFixed(1)}px, ${cityScreenY.toFixed(1)}px, 0) translate(-50%, -140%)`;
          labelRef.current.style.opacity = String(fade.toFixed(3));
        } else {
          labelRef.current.style.opacity = "0";
        }
      } else if (labelRef.current) {
        labelRef.current.style.opacity = "0";
      }

      const placedScreenBoxes = cityVisible ? [{ x: cityScreenX, y: cityScreenY - 22, w: 136, h: 32 }] : [];

      // Project City Markers when zoomed into a Country
      const citiesToProject = mode === "country" ? (mappableCitiesRef.current || []) : [];
      for (let i = 0; i < citiesToProject.length; i += 1) {
        const city = citiesToProject[i];
        const el = cityDomRefs.current.get(city.id);
        if (!el || !city.spherePos) continue;

        tmpWorldPos.copy(city.spherePos).applyMatrix4(globeGroup.matrixWorld);
        tmpNormal.copy(tmpWorldPos).normalize();
        const dot = tmpNormal.dot(camDir);

        if (dot > 0.14) {
          const projected = tmpWorldPos.project(camera);
          let sx = (projected.x * 0.5 + 0.5) * width;
          let sy = (-(projected.y * 0.5) + 0.5) * height;

          const padX = width < 380 ? 48 : 62;
          const padY = 24;
          sx = Math.max(padX, Math.min(width - padX, sx));
          sy = Math.max(padY, Math.min(height - padY, sy));

          const boxW = width < 380 ? 94 : 114;
          const boxH = 26;
          for (let attempt = 0; attempt < 3; attempt += 1) {
            const hit = placedScreenBoxes.find(
              (b) => Math.abs(sx - b.x) < (boxW + b.w) * 0.45 && Math.abs(sy - b.y) < (boxH + b.h) * 0.52
            );
            if (!hit) break;
            sy += sy >= hit.y ? 26 : -26;
            sy = Math.max(padY, Math.min(height - padY, sy));
          }
          placedScreenBoxes.push({ x: sx, y: sy, w: boxW, h: boxH });

          const fade = Math.min(1, (dot - 0.14) / 0.18);
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -120%)`;
          el.style.opacity = String(fade.toFixed(3));
          el.style.pointerEvents = fade > 0.32 ? "auto" : "none";
        } else {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
        }
      }

      // Project Company Markers in global or city/company zoom
      const companies = laidOutCompaniesRef.current || [];
      for (let i = 0; i < companies.length; i += 1) {
        const comp = companies[i];
        const el = companyDomRefs.current.get(comp.id);
        if (!el || !comp.spherePos) continue;

        tmpWorldPos.copy(comp.spherePos).applyMatrix4(globeGroup.matrixWorld);
        tmpNormal.copy(tmpWorldPos).normalize();
        const dot = tmpNormal.dot(camDir);

        if (dot > 0.14) {
          const projected = tmpWorldPos.project(camera);
          let sx = (projected.x * 0.5 + 0.5) * width;
          let sy = (-(projected.y * 0.5) + 0.5) * height;

          const padX = width < 380 ? 52 : 66;
          const padY = 20;
          sx = Math.max(padX, Math.min(width - padX, sx));
          sy = Math.max(padY, Math.min(height - padY, sy));

          const boxW = width < 380 ? 96 : 118;
          const boxH = 26;
          for (let attempt = 0; attempt < 3; attempt += 1) {
            const hit = placedScreenBoxes.find(
              (b) => Math.abs(sx - b.x) < (boxW + b.w) * 0.45 && Math.abs(sy - b.y) < (boxH + b.h) * 0.52
            );
            if (!hit) break;
            sy += sy >= hit.y ? 26 : -26;
            sy = Math.max(padY, Math.min(height - padY, sy));
          }
          placedScreenBoxes.push({ x: sx, y: sy, w: boxW, h: boxH });

          const fade = Math.min(1, (dot - 0.14) / 0.18);
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
          el.style.opacity = String(fade.toFixed(3));
          el.style.pointerEvents = fade > 0.32 ? "auto" : "none";
        } else {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      rebuildMarkersRef.current = null;
      rebuildArcsRef.current = null;
      rebuildCompanyLinksRef.current = null;
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (idleTimer.current) clearTimeout(idleTimer.current);

      canvasElem.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);

      dayMap.dispose();
      lightsMap.dispose();
      normalMap.dispose();
      specularMap.dispose();
      cloudMap.dispose();
      shadowTex.dispose();
      sphereGeo.dispose();
      earthMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      clearGroup(markerGroup);
      clearGroup(arcGroup);
      clearGroup(companyGroup);

      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [notifyUserInteraction, onSelectLocation]);

  const handleMarkerClick = (e, company) => {
    e.stopPropagation();
    notifyUserInteraction(true);
    if (onSelectCompany) {
      onSelectCompany(company);
    } else {
      setSelectedCompanyId((prev) => (prev === company.id ? null : company.id));
    }
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      notifyUserInteraction(false);
    }, 8000);
  };

  const handleCityMarkerClick = (e, city) => {
    e.stopPropagation();
    notifyUserInteraction(true);
    if (onSelectCity) {
      onSelectCity(city);
    }
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      notifyUserInteraction(false);
    }, 8000);
  };

  const handleMarkerHoverLeave = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      notifyUserInteraction(false);
    }, 8000);
  };

  const activeAnchorLabel = (viewLevel === "city" || viewLevel === "company")
    ? selectedCity
      ? `${selectedCity.name}, ${selectedCity.country || selectedCountry?.name || ""}`.replace(/,\s*$/, "")
      : selectedCountry?.name
    : activeLocation?.label;

  return (
    <div
      className={
        fillContainer
          ? "relative w-full h-full flex items-center justify-center select-none touch-none"
          : "relative w-full max-w-[420px] mx-auto h-[230px] sm:h-[260px] md:h-[300px] lg:h-[340px] xl:h-[390px] flex items-center justify-center select-none touch-none"
      }
    >
      {/* 3D WebGL Canvas Mount Container (circular lens clip prevents square edge cropping when zoomed) */}
      <div
        ref={mountRef}
        className={`w-full h-full overflow-hidden cursor-grab active:cursor-grabbing touch-none flex items-center justify-center transition-[border-radius,box-shadow] duration-500 ${
          viewLevel !== "global"
            ? "rounded-full shadow-[0_18px_48px_rgba(16,32,24,0.16)] ring-1 ring-[#1D2B1F]/12"
            : ""
        }`}
      />

      {/* Floating Anchor Pin Pill (Global hub or selected City when drilled in) */}
      {webglSupported && activeAnchorLabel && (
        <div
          ref={labelRef}
          style={{ left: 0, top: 0, opacity: 0 }}
          className="pointer-events-none absolute z-20 flex items-center gap-1 sm:gap-1.5 rounded-full border border-[#E6C578]/55 bg-[#0F1814]/90 px-2 py-[2px] sm:px-3 sm:py-1 shadow-[0_6px_22px_rgba(12,20,16,0.45)] backdrop-blur-md transition-opacity duration-200"
        >
          <span className="flex h-2.5 w-2.5 sm:h-4 sm:w-4 items-center justify-center rounded-full bg-[#E6C578]/20 text-[#F5D36E]">
            <MapPin className="h-2 w-2 sm:h-2.5 sm:w-2.5 stroke-[2.5]" />
          </span>
          <span className="font-heading text-[8px] sm:text-[13px] font-medium text-[#FAF7EE] whitespace-nowrap">
            {activeAnchorLabel}
          </span>
        </div>
      )}

      {/* Animated Clickable City Markers when zoomed into a Country */}
      {webglSupported && viewLevel === "country" && mappableCities.map((city, idx) => (
        <div
          key={city.id}
          ref={(el) => {
            if (el) cityDomRefs.current.set(city.id, el);
            else cityDomRefs.current.delete(city.id);
          }}
          style={{ left: 0, top: 0, opacity: 0, pointerEvents: "none" }}
          className="absolute z-30"
        >
          <button
            type="button"
            onClick={(e) => handleCityMarkerClick(e, city)}
            data-globe-city-marker={city.name}
            style={{
              transitionDelay: zoomMarkersReady ? `${Math.min(idx * 55, 280)}ms` : "0ms"
            }}
            className={`group flex items-center gap-1.5 rounded-full border border-[#F5D36E]/75 bg-[#0F1814]/90 px-2.5 py-1 text-[#FAF7EE] shadow-[0_6px_20px_rgba(10,18,14,0.45)] backdrop-blur-md transition-all duration-300 cursor-pointer hover:border-[#F5D36E] hover:bg-[#17281F] hover:scale-105 ${
              zoomMarkersReady ? "scale-100" : "scale-75"
            }`}
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F5D36E] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F5D36E]" />
            </span>
            <span className="text-[10px] sm:text-xs font-medium tracking-wide whitespace-nowrap">
              {city.name}
            </span>
            {city.clientCount > 0 && (
              <span className="text-[9px] sm:text-[10px] text-[#E6C578] font-semibold">
                {city.clientCount}
              </span>
            )}
          </button>
        </div>
      ))}

      {/* Dynamic Company Logo / Name Markers Positioned on the Globe Sphere */}
      {webglSupported && (viewLevel === "city" || viewLevel === "company" || viewLevel === "global") && laidOutCompanies.map((company) => {
        const isSelected = viewLevel === "company"
          ? selectedCompany?.id === company.id
          : selectedCompanyId === company.id;
        return (
          <div
            key={company.id}
            ref={(el) => {
              if (el) companyDomRefs.current.set(company.id, el);
              else companyDomRefs.current.delete(company.id);
            }}
            style={{ left: 0, top: 0, opacity: 0, pointerEvents: "none" }}
            className="absolute z-30"
          >
            <button
              type="button"
              data-globe-company-marker={company.brandName}
              onClick={(e) => handleMarkerClick(e, company)}
              onMouseEnter={() => {
                if (idleTimer.current) clearTimeout(idleTimer.current);
                notifyUserInteraction(true);
              }}
              onMouseLeave={handleMarkerHoverLeave}
              title={`${company.brandName}${company.title && company.title !== company.brandName ? ` — ${company.title}` : ""}`}
              className={`group flex items-center gap-1 sm:gap-1.5 rounded-full border px-1.5 py-[1px] sm:px-2.5 sm:py-1 backdrop-blur-md transition-colors duration-200 cursor-pointer shadow-[0_6px_18px_rgba(10,18,14,0.42)] ${
                isSelected
                  ? "bg-[#16261E]/95 border-[#F5D36E] ring-1 ring-[#F5D36E]/45 scale-105"
                  : "bg-[#0F1814]/85 border-[#E6C578]/45 hover:bg-[#16261E]/95 hover:border-[#F5D36E]"
              }`}
            >
              {company.brandLogo ? (
                <span className="flex h-3 w-3 sm:h-5 sm:w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/95 p-[1.5px] sm:p-[2px]">
                  <img
                    src={mediaUrl(company.brandLogo)}
                    alt={company.brandName}
                    loading="lazy"
                    className="h-full w-full object-contain"
                    onError={(err) => {
                      err.currentTarget.parentElement.style.display = "none";
                    }}
                  />
                </span>
              ) : null}

              <span className="text-[7px] sm:text-[11px] font-medium tracking-tight text-[#FAF7EE] whitespace-nowrap max-w-[82px] sm:max-w-[152px] truncate">
                {company.brandName}
              </span>
            </button>

            {/* Compact inline details popover only when legacy unmanaged mode is active */}
            {!onSelectCompany && isSelected && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute left-1/2 bottom-full mb-1.5 -translate-x-1/2 w-48 sm:w-56 rounded-2xl border border-[#E6C578]/55 bg-[#0F1814]/95 p-2.5 text-left text-[#FAF7EE] shadow-2xl backdrop-blur-lg z-40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-heading text-xs font-semibold text-[#F5D36E] truncate">
                      {company.brandName}
                    </p>
                    {company.category && (
                      <p className="text-[9px] uppercase tracking-wider text-[#C8D8BE]">
                        {company.category}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCompanyId(null)}
                    className="text-[#C8D8BE] hover:text-white p-0.5 cursor-pointer"
                    aria-label="Close collaboration details"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                {company.title && company.title !== company.brandName && (
                  <p className="mt-1 text-[10px] font-medium text-white leading-snug">
                    {company.title}
                  </p>
                )}
                {company.description && (
                  <p className="mt-1 text-[10px] text-[#DCE6D8]/85 leading-relaxed line-clamp-3">
                    {company.description}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Graceful Fallback if WebGL is disabled/unavailable */}
      {!webglSupported && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F2F7F0]/60 rounded-3xl border border-sage-border">
          <div className="h-16 w-16 rounded-full border border-sage-border bg-white flex items-center justify-center text-site mb-3 shadow-xs">
            <MapPin className="h-7 w-7" />
          </div>
          <h3 className="font-heading text-xl font-normal text-forest">
            {viewLevel === "country" && selectedCountry
              ? selectedCountry.name
              : viewLevel === "city" && selectedCity
                ? `${selectedCity.name}, ${selectedCountry?.name || ""}`
                : activeLocation?.label || "Global Reach"}
          </h3>
          {viewLevel === "country" && countryCities.length > 0 && (
            <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
              {countryCities.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onSelectCity && onSelectCity(city)}
                  className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-forest border border-sage-border hover:border-forest cursor-pointer"
                >
                  {city.name} ({city.clientCount})
                </button>
              ))}
            </div>
          )}
          {laidOutCompanies.length > 0 && viewLevel !== "country" && (
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {laidOutCompanies.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCompany && onSelectCompany(c)}
                  className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-forest border border-sage-border hover:border-forest cursor-pointer"
                >
                  {c.brandName}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

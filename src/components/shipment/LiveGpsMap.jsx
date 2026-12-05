import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Crosshair,
  MapPin,
  Navigation,
  RefreshCw,
  Truck,
} from 'lucide-react';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tCity, tPriority, tRoute} from '../../i18n/domainLabels.js';

const PAKISTAN_DEFAULT_CENTER = {lat: 30.3753, lng: 69.3451};
const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function isQuotaError(err) {
  const text = String(err?.message || err?.code || err || '').toUpperCase();
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('QUOTA') ||
    text.includes('429')
  );
}

function InteractivePinMarker({
  position,
  title,
  pinBackground,
  pinBorder,
  pinGlyphColor,
  glyphText,
  infoTitle,
  infoSubtitle,
  infoMeta,
  zIndex = 10,
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  if (!position || typeof position.lat !== 'number' || typeof position.lng !== 'number') {
    return null;
  }

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={title}
        zIndex={zIndex}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Pin
          background={pinBackground}
          borderColor={pinBorder}
          glyphColor={pinGlyphColor}
          glyphText={glyphText}
        />
      </AdvancedMarker>
      {open && marker ? (
        <InfoWindow anchor={marker} maxWidth={250} onCloseClick={() => setOpen(false)}>
          <div className="text-xs text-[#0B192C] space-y-1 p-0.5">
            <p className="font-bold text-sm leading-snug">{infoTitle}</p>
            {infoSubtitle ? <p className="text-[#475569]">{infoSubtitle}</p> : null}
            {infoMeta ? (
              <p className="font-mono text-[11px] text-[#64748B] tabular-nums">{infoMeta}</p>
            ) : null}
          </div>
        </InfoWindow>
      ) : null}
    </>
  );
}

function LiveTruckMarker({
  position,
  shipmentId,
  vehiclePlate,
  driverName,
  speedKmh,
  checkpoint,
  gpsSource,
  updatedAt,
  isLiveGps,
}) {
  const {pick} = useLanguage();
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  if (!position || typeof position.lat !== 'number' || typeof position.lng !== 'number') {
    return null;
  }

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={`${vehiclePlate} · ${checkpoint}`}
        zIndex={50}
        onClick={() => setOpen((prev) => !prev)}
      >
        <div
          dir="ltr"
          className={[
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 shadow-md cursor-pointer select-none transition-transform duration-150 hover:scale-105',
            isLiveGps
              ? 'bg-[#0B192C] border-[#E0A82E] text-white'
              : 'bg-[#1E293B] border-white text-white',
          ].join(' ')}
        >
          <Truck className="h-3.5 w-3.5 text-[#E0A82E] shrink-0" aria-hidden="true" />
          <span className="font-mono text-[11px] font-bold tracking-tight whitespace-nowrap">
            {vehiclePlate || shipmentId}
          </span>
        </div>
      </AdvancedMarker>

      {open && marker ? (
        <InfoWindow anchor={marker} maxWidth={270} onCloseClick={() => setOpen(false)}>
          <div className="text-xs text-[#0B192C] space-y-1.5 p-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-sm ltr-isolate">{vehiclePlate}</span>
              <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-[#FEF9EC] text-[#92400E] border border-[#E0A82E] ltr-isolate">
                {speedKmh > 0 ? `${speedKmh} km/h` : pick('Stationary', 'رُکا ہوا')}
              </span>
            </div>
            <p className="text-[#334155] font-medium">
              {pick('Driver:', 'ڈرائیور:')} {driverName} · {checkpoint}
            </p>
            <p className="font-mono text-[11px] text-[#64748B] tabular-nums ltr-isolate">
              {position.lat.toFixed(5)}, {position.lng.toFixed(5)}
            </p>
            <p className="text-[11px] text-[#64748B]">
              {pick('Source:', 'ذریعہ:')} {gpsSource}
              {updatedAt ? <span className="ltr-isolate"> · {updatedAt}</span> : ''}
            </p>
          </div>
        </InfoWindow>
      ) : null}
    </>
  );
}

function CorridorRouteController({
  shipmentId,
  pickupCity,
  destinationCity,
  gpsTrail,
  recalcNonce,
  onRouteResolved,
  onRouteStatusChange,
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const routePolylinesRef = useRef([]);
  const trailPolylineRef = useRef(null);
  const computedKeyRef = useRef('');

  useEffect(() => {
    if (!map || !routesLib || !pickupCity || !destinationCity) return;

    const requestKey = `${shipmentId}|${pickupCity}|${destinationCity}|${recalcNonce}`;
    if (computedKeyRef.current === requestKey) return;
    computedKeyRef.current = requestKey;

    let cancelled = false;

    routePolylinesRef.current.forEach((p) => p.setMap(null));
    routePolylinesRef.current = [];

    onRouteStatusChange({loading: true, error: ''});

    const request = {
      origin: `${pickupCity}, Pakistan`,
      destination: `${destinationCity}, Pakistan`,
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
    };

    routesLib.Route.computeRoutes(request)
      .then((response) => {
        if (cancelled) return;
        const primaryRoute = response?.routes?.[0];
        if (!primaryRoute) {
          onRouteStatusChange({
            loading: false,
            error: 'No highway route found between these cities.',
          });
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#0B192C',
            strokeOpacity: 0.85,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        routePolylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, {top: 44, right: 44, bottom: 44, left: 44});
        }

        const rawPath = Array.isArray(primaryRoute.path) ? primaryRoute.path : [];
        const pathPoints = rawPath
          .map((pt) => ({
            lat: typeof pt.lat === 'function' ? pt.lat() : pt.lat,
            lng: typeof pt.lng === 'function' ? pt.lng() : pt.lng,
          }))
          .filter((pt) => typeof pt.lat === 'number' && typeof pt.lng === 'number');

        const originPos = pathPoints[0] || null;
        const destPos = pathPoints[pathPoints.length - 1] || null;
        const distanceKm = primaryRoute.distanceMeters
          ? Math.round((primaryRoute.distanceMeters / 1000) * 10) / 10
          : null;
        const durationMin = primaryRoute.durationMillis
          ? Math.round(primaryRoute.durationMillis / 60000)
          : null;

        onRouteResolved({
          originPos,
          destPos,
          distanceKm,
          durationMin,
          pathPoints,
        });
        onRouteStatusChange({loading: false, error: ''});
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Error computing Google Maps route:', err);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteStatusChange({
          loading: false,
          error: 'Unable to load route data. Please check your network or API quota.',
        });
      });

    return () => {
      cancelled = true;
      routePolylinesRef.current.forEach((p) => p.setMap(null));
      routePolylinesRef.current = [];
    };
  }, [
    map,
    routesLib,
    shipmentId,
    pickupCity,
    destinationCity,
    recalcNonce,
    onRouteResolved,
    onRouteStatusChange,
  ]);

  useEffect(() => {
    if (!map) return undefined;
    if (trailPolylineRef.current) {
      trailPolylineRef.current.setMap(null);
      trailPolylineRef.current = null;
    }

    if (Array.isArray(gpsTrail) && gpsTrail.length >= 2 && window.google?.maps?.Polyline) {
      const path = gpsTrail
        .filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number')
        .map((p) => ({lat: p.lat, lng: p.lng}));

      if (path.length >= 2) {
        const trail = new window.google.maps.Polyline({
          path,
          geodesic: true,
          strokeColor: '#E0A82E',
          strokeOpacity: 0.95,
          strokeWeight: 4,
          map,
          zIndex: 20,
        });
        trailPolylineRef.current = trail;
      }
    }

    return () => {
      if (trailPolylineRef.current) {
        trailPolylineRef.current.setMap(null);
        trailPolylineRef.current = null;
      }
    };
  }, [map, gpsTrail]);

  return null;
}

function MapSurface({
  shipment,
  routeState,
  recalcNonce,
  onRouteResolved,
  onRouteStatusChange,
}) {
  const {language, pick} = useLanguage();
  const loadingStatus = useApiLoadingStatus();

  const originPos = useMemo(() => {
    if (routeState.originPos) return routeState.originPos;
    if (
      typeof shipment.gps?.originLat === 'number' &&
      typeof shipment.gps?.originLng === 'number'
    ) {
      return {lat: shipment.gps.originLat, lng: shipment.gps.originLng};
    }
    return null;
  }, [routeState.originPos, shipment.gps?.originLat, shipment.gps?.originLng]);

  const destPos = useMemo(() => {
    if (routeState.destPos) return routeState.destPos;
    if (
      typeof shipment.gps?.destLat === 'number' &&
      typeof shipment.gps?.destLng === 'number'
    ) {
      return {lat: shipment.gps.destLat, lng: shipment.gps.destLng};
    }
    return null;
  }, [routeState.destPos, shipment.gps?.destLat, shipment.gps?.destLng]);

  const isDelivered = shipment.currentStep >= 5 || shipment.status === 'Delivered';

  const truckDisplayPos = useMemo(() => {
    if (
      typeof shipment.gps?.currentLat === 'number' &&
      typeof shipment.gps?.currentLng === 'number'
    ) {
      return {pos: {lat: shipment.gps.currentLat, lng: shipment.gps.currentLng}, isLiveGps: true};
    }
    if (isDelivered && destPos) {
      return {pos: destPos, isLiveGps: false};
    }
    const pts = routeState.pathPoints || [];
    if (pts.length > 0) {
      const ratio = Math.max(0.05, Math.min(0.95, (shipment.progressPercent || 30) / 100));
      const idx = Math.min(pts.length - 1, Math.floor(ratio * (pts.length - 1)));
      return {pos: pts[idx], isLiveGps: false};
    }
    return {pos: originPos, isLiveGps: false};
  }, [
    shipment.gps?.currentLat,
    shipment.gps?.currentLng,
    shipment.progressPercent,
    isDelivered,
    destPos,
    originPos,
    routeState.pathPoints,
  ]);

  const activeAlerts = useMemo(
    () => (shipment.disruptions || []).filter((d) => d.status === 'Active'),
    [shipment.disruptions]
  );

  if (
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="h-[380px] sm:h-[420px] bg-[#0B192C] text-white flex flex-col items-center justify-center p-6 text-center">
        <AlertTriangle className="h-8 w-8 text-[#E0A82E] mb-2" aria-hidden="true" />
        <p className="font-display text-sm font-bold">
          {pick('Unable to load interactive Google Map', 'انٹرایکٹو گوگل میپ لوڈ نہیں ہو سکا')}
        </p>
        <p className="mt-1 text-xs text-[#CBD5E1] max-w-md">
          {pick(
            'Please check your network connection or API key quota. Live GPS telemetry and route alerts below remain active.',
            'براہ کرم اپنا انٹرنیٹ کنکشن یا API کوٹہ چیک کریں۔ نیچے موجود لائیو GPS ٹیلی میٹری اور روٹ الرٹس فعال ہیں۔'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[380px] sm:h-[420px] bg-[#E2E8F0]">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={PAKISTAN_DEFAULT_CENTER}
        defaultZoom={5}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{width: '100%', height: '100%'}}
      >
        <CorridorRouteController
          shipmentId={shipment.id}
          pickupCity={shipment.pickupLocation.city}
          destinationCity={shipment.destination.city}
          gpsTrail={shipment.gps?.trail || []}
          recalcNonce={recalcNonce}
          onRouteResolved={onRouteResolved}
          onRouteStatusChange={onRouteStatusChange}
        />

        {originPos ? (
          <InteractivePinMarker
            position={originPos}
            title={`${pick('Pickup:', 'پک اپ:')} ${tCity(shipment.pickupLocation.city, language)}`}
            pinBackground="#0B192C"
            pinBorder="#FFFFFF"
            pinGlyphColor="#E0A82E"
            glyphText="A"
            infoTitle={`${pick('Origin', 'آغاز')} · ${tCity(shipment.pickupLocation.city, language)}`}
            infoSubtitle={shipment.pickupLocation.address}
            infoMeta={`${originPos.lat.toFixed(4)}, ${originPos.lng.toFixed(4)}`}
            zIndex={20}
          />
        ) : null}

        {destPos ? (
          <InteractivePinMarker
            position={destPos}
            title={`${pick('Destination:', 'منزل:')} ${tCity(shipment.destination.city, language)}`}
            pinBackground="#0F766E"
            pinBorder="#FFFFFF"
            pinGlyphColor="#FFFFFF"
            glyphText="B"
            infoTitle={`${pick('Drop-off', 'ڈراپ آف')} · ${tCity(shipment.destination.city, language)}`}
            infoSubtitle={shipment.destination.address}
            infoMeta={`${destPos.lat.toFixed(4)}, ${destPos.lng.toFixed(4)}`}
            zIndex={20}
          />
        ) : null}

        {truckDisplayPos.pos ? (
          <LiveTruckMarker
            position={truckDisplayPos.pos}
            shipmentId={shipment.id}
            vehiclePlate={shipment.vehicle?.plate}
            driverName={shipment.driver?.name}
            speedKmh={shipment.gps?.speedKmh || 0}
            checkpoint={shipment.currentCheckpoint}
            gpsSource={
              truckDisplayPos.isLiveGps
                ? shipment.gps?.source || pick('Live GPS', 'لائیو GPS')
                : pick('Route Estimate', 'روٹ اندازہ')
            }
            updatedAt={shipment.gps?.updatedAt || ''}
            isLiveGps={truckDisplayPos.isLiveGps}
          />
        ) : null}

        {activeAlerts.map((alert) => {
          const pos =
            typeof alert.lat === 'number' && typeof alert.lng === 'number'
              ? {lat: alert.lat, lng: alert.lng}
              : truckDisplayPos.pos;
          if (!pos) return null;
          return (
            <InteractivePinMarker
              key={alert.id}
              position={pos}
              title={`${tPriority(alert.severity, language)} ${pick('Alert:', 'الرٹ:')} ${alert.title}`}
              pinBackground={
                alert.severity === 'Critical' || alert.severity === 'High'
                  ? '#B91C1C'
                  : '#D97706'
              }
              pinBorder="#FFFFFF"
              pinGlyphColor="#FFFFFF"
              glyphText="!"
              infoTitle={`${tPriority(alert.severity, language)} · ${alert.title}`}
              infoSubtitle={`${alert.locationLabel} — ${alert.description}`}
              infoMeta={`${pick('Delay Impact:', 'تاخیر کا اثر:')} +${alert.delayMinutes} ${pick('min', 'منٹ')} · ${alert.createdAt}`}
              zIndex={40}
            />
          );
        })}
      </GoogleMap>
    </div>
  );
}

export function LiveGpsMap({shipment, onRouteSynced}) {
  const {language, pick} = useLanguage();
  const [routeState, setRouteState] = useState({
    originPos: null,
    destPos: null,
    distanceKm: null,
    durationMin: null,
    pathPoints: [],
  });
  const [routeStatus, setRouteStatus] = useState({loading: false, error: ''});
  const [recalcNonce, setRecalcNonce] = useState(0);
  const syncedKeyRef = useRef('');

  useEffect(() => {
    setRouteState({
      originPos: null,
      destPos: null,
      distanceKm: null,
      durationMin: null,
      pathPoints: [],
    });
    syncedKeyRef.current = '';
  }, [shipment.id]);

  const handleRouteResolved = useCallback(
    (resolved) => {
      setRouteState(resolved);
      const syncKey = `${shipment.id}|${resolved.distanceKm}|${resolved.durationMin}`;
      if (
        typeof onRouteSynced === 'function' &&
        resolved.distanceKm &&
        resolved.durationMin &&
        syncedKeyRef.current !== syncKey
      ) {
        syncedKeyRef.current = syncKey;
        onRouteSynced(resolved);
      }
    },
    [shipment.id, onRouteSynced]
  );

  const handleRouteStatusChange = useCallback((nextStatus) => {
    setRouteStatus(nextStatus);
  }, []);

  const hasLiveGps =
    typeof shipment.gps?.currentLat === 'number' &&
    typeof shipment.gps?.currentLng === 'number';

  return (
    <div className="rounded-xl border border-[#D8E0E8] bg-white overflow-hidden shadow-[0_1px_2px_rgba(11,25,44,0.04)]">
      {/* Header Bar */}
      <div className="px-4 py-3 bg-[#F4F6F8] border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0B192C]">
          <Navigation className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
          <span>{tRoute(shipment.corridor, language)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {routeState.distanceKm ? (
            <span className="font-mono text-[11px] font-semibold text-[#0B192C] tabular-nums">
              <span className="ltr-isolate">{routeState.distanceKm} km</span>{' '}
              {pick('highway route', 'ہائی وے روٹ')}
            </span>
          ) : null}

          <span
            className={[
              'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border',
              hasLiveGps
                ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                : 'bg-[#FEF9EC] text-[#92400E] border-[#E0A82E]',
            ].join(' ')}
          >
            <Crosshair className="h-3 w-3" aria-hidden="true" />
            <span>
              {hasLiveGps
                ? pick('Live GPS Active', 'لائیو GPS فعال')
                : pick('Route Corridor View', 'روٹ کوریڈور منظر')}
            </span>
          </span>

          {MAPS_API_KEY ? (
            <button
              type="button"
              onClick={() => setRecalcNonce((n) => n + 1)}
              disabled={routeStatus.loading}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3 w-3 ${routeStatus.loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{pick('Recalculate', 'دوبارہ حساب لگائیں')}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Map Body */}
      {MAPS_API_KEY ? (
        <APIProvider
          apiKey={MAPS_API_KEY}
          libraries={['marker', 'routes']}
          language="en"
          region="PK"
        >
          <MapSurface
            shipment={shipment}
            routeState={routeState}
            recalcNonce={recalcNonce}
            onRouteResolved={handleRouteResolved}
            onRouteStatusChange={handleRouteStatusChange}
          />
        </APIProvider>
      ) : (
        <div className="h-[340px] bg-[#0B192C] text-white flex flex-col items-center justify-center p-6 text-center">
          <MapPin className="h-8 w-8 text-[#E0A82E] mb-2" aria-hidden="true" />
          <p className="font-display text-sm font-bold">
            {pick('Google Maps API key not configured', 'گوگل میپس API کلید سیٹ نہیں ہے')}
          </p>
          <p className="mt-1 text-xs text-[#CBD5E1] max-w-md">
            {pick(
              'Set VITE_GOOGLE_MAPS_API_KEY to render the live corridor map. GPS coordinates and disruption alerts continue syncing below.',
              'لائیو کوریڈور نقشہ دکھانے کے لیے VITE_GOOGLE_MAPS_API_KEY سیٹ کریں۔ GPS کوآرڈینیٹس اور روٹ الرٹس نیچے جاری ہیں۔'
            )}
          </p>
        </div>
      )}

      {/* Status & Compliance Strip */}
      <div className="px-4 py-3 bg-[#0B192C] text-[#CBD5E1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#E0A82E] shrink-0" aria-hidden="true" />
            <span>
              {pick('Checkpoint:', 'چیک پوائنٹ:')}{' '}
              <strong className="text-white">{shipment.currentCheckpoint}</strong>
            </span>
          </span>
          {hasLiveGps ? (
            <span className="font-mono text-[11px] text-[#E0A82E] tabular-nums ltr-isolate">
              GPS: {shipment.gps.currentLat.toFixed(4)}, {shipment.gps.currentLng.toFixed(4)} ·{' '}
              {shipment.gps.speedKmh} km/h
            </span>
          ) : null}
        </div>

        <span className="text-[11px] text-[#94A3B8]">
          {routeStatus.error
            ? routeStatus.error
            : pick(
                'Powered by Google Maps Platform · Subject to Google Maps Terms',
                'گوگل میپس پلیٹ فارم سے منسلک · گوگل میپس کی شرائط کے تابع'
              )}
        </span>
      </div>
    </div>
  );
}

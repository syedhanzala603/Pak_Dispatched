import {useCallback, useEffect, useRef, useState} from 'react';
import {Link, useOutletContext, useParams} from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  FileCheck2,
  LocateFixed,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Radio,
  RefreshCw,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';
import {LiveGpsMap} from '../components/shipment/LiveGpsMap.jsx';
import {
  Button,
  Card,
  CardGridSkeleton,
  Input,
  Select,
  ShipmentStatus,
  Textarea,
} from '../components/ui/index.js';
import {useAuth} from '../context/AuthContext.jsx';
import {apiFetch} from '../lib/api.ts';

const DISRUPTION_CATEGORIES = [
  'Highway Closure',
  'Traffic Congestion',
  'Fog / Weather Hold',
  'Mechanical Inspection',
  'Toll / Customs Hold',
  'Security / Checkpost Delay',
];

const DISRUPTION_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

function matchesShipmentRef(item, ref) {
  if (!item || !ref) return false;
  const normalized = ref.replace(/^BK-/, 'LD-');
  return item.id === ref || item.loadRef === ref || item.loadRef === normalized;
}

function haversineKmClient(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function getSeverityTone(severity) {
  if (severity === 'Critical') {
    return 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]';
  }
  if (severity === 'High') {
    return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
  }
  if (severity === 'Medium') {
    return 'bg-[#FEF9EC] text-[#92400E] border-[#FDE68A]';
  }
  return 'bg-[#F4F6F8] text-[#334155] border-[#CBD5E1]';
}

export function ShipmentDetailsPage({
  backTo = '/',
  backLabel = 'Back',
  standalone = false,
}) {
  const {shipmentId} = useParams();
  const {user} = useAuth();
  const outlet = useOutletContext() || {};
  const refreshWorkspace = outlet?.refreshWorkspace;

  const [shipments, setShipments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [advancing, setAdvancing] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  // Resolved Google Maps route geometry & metrics
  const [resolvedRoute, setResolvedRoute] = useState(null);
  const syncedRouteKeysRef = useRef({});

  // Live GPS Sharing & Ping state (Explicit & Revocable User Consent)
  const [gpsSharingActive, setGpsSharingActive] = useState(false);
  const [gpsSending, setGpsSending] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const watchIdRef = useRef(null);
  const lastWatchPingRef = useRef(0);
  const simStepRef = useRef(0);

  // Disruption Alert Modal state
  const [disruptionOpen, setDisruptionOpen] = useState(false);
  const [disruptionSubmitting, setDisruptionSubmitting] = useState(false);
  const [resolvingAlertId, setResolvingAlertId] = useState('');
  const [disruptionForm, setDisruptionForm] = useState({
    category: 'Traffic Congestion',
    severity: 'Medium',
    title: '',
    locationLabel: '',
    delayMinutes: '30',
    description: '',
    attachLiveCoords: true,
  });

  // Contact Carrier modal state
  const [contactOpen, setContactOpen] = useState(false);
  const [carrierMessage, setCarrierMessage] = useState('');
  const [messageSent, setMessageSent] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState('');

  const updateShipmentInList = useCallback((updatedShipment) => {
    if (!updatedShipment) return;
    setShipments((prev) =>
      prev.map((item) => (item.id === updatedShipment.id ? updatedShipment : item))
    );
  }, []);

  useEffect(() => {
    let active = true;

    async function loadShipments() {
      setLoading(true);
      setFetchError('');
      setActionError('');
      try {
        const listRes = await apiFetch('/api/shipments');
        let list = Array.isArray(listRes?.shipments) ? listRes.shipments : [];

        let matched = shipmentId
          ? list.find((item) => matchesShipmentRef(item, shipmentId))
          : list[0];

        if (shipmentId && !matched) {
          const singleRes = await apiFetch(
            `/api/shipments/${encodeURIComponent(shipmentId)}`
          );
          if (singleRes?.shipment) {
            matched = singleRes.shipment;
            list = [matched, ...list.filter((item) => item.id !== matched.id)];
          }
        }

        if (!active) return;
        setShipments(list);
        setSelectedId(matched?.id || list[0]?.id || '');
      } catch (err) {
        if (!active) return;
        setFetchError(err.message || 'Unable to load shipment details.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadShipments();
    return () => {
      active = false;
    };
  }, [shipmentId]);

  const shipment =
    shipments.find((s) => s.id === selectedId) || shipments[0] || null;
  const isDelivered = Boolean(
    shipment && (shipment.currentStep >= 5 || shipment.status === 'Delivered')
  );

  // Stop active device GPS watch cleanly on unmount or shipment switch
  const stopDeviceGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsSharingActive(false);
  }, []);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    stopDeviceGpsWatch();
    setResolvedRoute(null);
    simStepRef.current = 0;
  }, [selectedId, stopDeviceGpsWatch]);

  // Auto-poll live GPS & disruption alerts every 12 seconds for active shipments
  const refreshCurrentShipment = useCallback(
    async (silent = false) => {
      if (!shipment?.id) return;
      if (!silent) setRefreshing(true);
      try {
        const res = await apiFetch(
          `/api/shipments/${encodeURIComponent(shipment.id)}`
        );
        if (res?.shipment) {
          updateShipmentInList(res.shipment);
        }
      } catch {
        // Keep current view during transient background polls
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [shipment?.id, updateShipmentInList]
  );

  useEffect(() => {
    if (!shipment?.id || isDelivered) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshCurrentShipment(true);
      }
    }, 12000);
    return () => window.clearInterval(timer);
  }, [shipment?.id, isDelivered, refreshCurrentShipment]);

  useEffect(() => {
    if (!contactOpen && !disruptionOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setContactOpen(false);
        setDisruptionOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contactOpen, disruptionOpen]);

  const handleRouteSynced = useCallback(
    async (resolved) => {
      setResolvedRoute(resolved);
      if (!shipment?.id || !resolved?.distanceKm || !resolved?.durationMin) return;

      const syncKey = `${shipment.id}|${resolved.distanceKm}|${resolved.durationMin}`;
      if (syncedRouteKeysRef.current[syncKey]) return;
      syncedRouteKeysRef.current[syncKey] = true;

      try {
        const res = await apiFetch(
          `/api/shipments/${encodeURIComponent(shipment.id)}/route-telemetry`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              originLat: resolved.originPos?.lat,
              originLng: resolved.originPos?.lng,
              destLat: resolved.destPos?.lat,
              destLng: resolved.destPos?.lng,
              routeDistanceKm: resolved.distanceKm,
              routeDurationMin: resolved.durationMin,
            }),
          }
        );
        if (res?.shipment) {
          updateShipmentInList(res.shipment);
        }
      } catch {
        // Non-blocking sync; client map still displays route
      }
    },
    [shipment?.id, updateShipmentInList]
  );

  function handleSelectShipment(id) {
    setSelectedId(id);
    setMessageSent(false);
    setActionError('');
    setActionNotice('');
    setGpsError('');
  }

  async function pushGpsPing(coordsPayload) {
    if (!shipment) return;
    setGpsSending(true);
    setGpsError('');
    try {
      const destLat = resolvedRoute?.destPos?.lat ?? shipment.gps?.destLat;
      const destLng = resolvedRoute?.destPos?.lng ?? shipment.gps?.destLng;
      const remainingDistanceKm =
        typeof destLat === 'number' && typeof destLng === 'number'
          ? haversineKmClient(coordsPayload.lat, coordsPayload.lng, destLat, destLng)
          : undefined;

      const res = await apiFetch(
        `/api/shipments/${encodeURIComponent(shipment.id)}/gps`,
        {
          method: 'POST',
          body: JSON.stringify({
            ...coordsPayload,
            remainingDistanceKm,
            routeDistanceKm: resolvedRoute?.distanceKm ?? shipment.gps?.routeDistanceKm,
            routeDurationMin: resolvedRoute?.durationMin ?? shipment.gps?.routeDurationMin,
          }),
        }
      );
      if (res?.shipment) {
        updateShipmentInList(res.shipment);
        setActionNotice(
          `GPS location updated (${coordsPayload.lat.toFixed(4)}, ${coordsPayload.lng.toFixed(
            4
          )}) · ETA recalculated.`
        );
      }
    } catch (err) {
      setGpsError(err.message || 'Unable to transmit GPS ping.');
    } finally {
      setGpsSending(false);
    }
  }

  function handleToggleDeviceGps() {
    if (gpsSharingActive) {
      stopDeviceGpsWatch();
      setActionNotice('Live device GPS sharing stopped.');
      return;
    }

    if (!navigator.geolocation) {
      setGpsError('Browser geolocation is not supported on this device.');
      return;
    }

    setGpsError('');
    setGpsSharingActive(true);
    lastWatchPingRef.current = 0;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const now = Date.now();
        if (now - lastWatchPingRef.current < 8000) return;
        lastWatchPingRef.current = now;

        const speedMetersPerSec = position.coords.speed;
        const speedKmh =
          typeof speedMetersPerSec === 'number' && speedMetersPerSec >= 0
            ? Math.round(speedMetersPerSec * 3.6)
            : 58;
        const headingDeg =
          typeof position.coords.heading === 'number' && !Number.isNaN(position.coords.heading)
            ? Math.round(position.coords.heading)
            : 0;

        pushGpsPing({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          speedKmh,
          headingDeg,
          checkpoint: shipment?.currentCheckpoint || 'Live Mobile GPS Fix',
          source: 'Carrier Device GPS',
        });
      },
      (geoErr) => {
        setGpsError(
          geoErr.code === 1
            ? 'Location permission denied. Enable browser location access or use Corridor GPS Ping.'
            : 'Unable to acquire device GPS signal right now.'
        );
        stopDeviceGpsWatch();
      },
      {enableHighAccuracy: true, maximumAge: 5000, timeout: 12000}
    );

    watchIdRef.current = watchId;
  }

  async function handleCorridorGpsPing() {
    if (!shipment) return;
    const pts = resolvedRoute?.pathPoints || [];
    if (pts.length < 2) {
      setGpsError('Waiting for Google Maps highway route geometry to finish loading.');
      return;
    }

    simStepRef.current = Math.min(4, simStepRef.current + 1);
    const ratios = [0.22, 0.38, 0.54, 0.72, 0.88];
    const targetRatio = ratios[simStepRef.current] || 0.72;
    const idx = Math.min(pts.length - 1, Math.floor(targetRatio * (pts.length - 1)));
    const point = pts[idx];

    const checkpointLabels = [
      `Departed ${shipment.pickupLocation.city} Toll Gate`,
      `Motorway Sector · ${Math.round(targetRatio * 100)}% Transit`,
      `Approaching Midpoint Hub`,
      `Final Corridor Stretch to ${shipment.destination.city}`,
      `${shipment.destination.city} Outer Ring Approach`,
    ];

    await pushGpsPing({
      lat: point.lat,
      lng: point.lng,
      speedKmh: 62 + ((simStepRef.current * 5) % 14),
      headingDeg: 18,
      checkpoint: checkpointLabels[simStepRef.current] || shipment.currentCheckpoint,
      source: 'Highway Corridor Telemetry',
    });
  }

  async function handleAdvanceStatus() {
    if (!shipment || shipment.currentStep >= 5 || !shipment.canAdvance) return;

    setAdvancing(true);
    setActionError('');
    try {
      const res = await apiFetch(
        `/api/shipments/${encodeURIComponent(shipment.id)}/advance`,
        {method: 'POST'}
      );
      if (res?.shipment) {
        updateShipmentInList(res.shipment);
      }
      if (typeof refreshWorkspace === 'function') {
        refreshWorkspace().catch(() => {});
      }
    } catch (err) {
      setActionError(err.message || 'Unable to update shipment milestone right now.');
    } finally {
      setAdvancing(false);
    }
  }

  async function handleReportDisruption(event) {
    event.preventDefault();
    if (!shipment) return;

    setDisruptionSubmitting(true);
    setActionError('');
    try {
      const fallbackPts = resolvedRoute?.pathPoints || [];
      const estimatedPt =
        fallbackPts.length > 0
          ? fallbackPts[
              Math.min(
                fallbackPts.length - 1,
                Math.floor(((shipment.progressPercent || 50) / 100) * (fallbackPts.length - 1))
              )
            ]
          : null;

      const lat = disruptionForm.attachLiveCoords
        ? shipment.gps?.currentLat ?? estimatedPt?.lat ?? null
        : null;
      const lng = disruptionForm.attachLiveCoords
        ? shipment.gps?.currentLng ?? estimatedPt?.lng ?? null
        : null;

      const res = await apiFetch(
        `/api/shipments/${encodeURIComponent(shipment.id)}/disruptions`,
        {
          method: 'POST',
          body: JSON.stringify({
            category: disruptionForm.category,
            severity: disruptionForm.severity,
            title: disruptionForm.title.trim(),
            locationLabel:
              disruptionForm.locationLabel.trim() || shipment.currentCheckpoint,
            delayMinutes: Number(disruptionForm.delayMinutes || 0),
            description: disruptionForm.description.trim(),
            lat,
            lng,
          }),
        }
      );

      if (res?.shipment) {
        updateShipmentInList(res.shipment);
      }
      setDisruptionOpen(false);
      setDisruptionForm({
        category: 'Traffic Congestion',
        severity: 'Medium',
        title: '',
        locationLabel: '',
        delayMinutes: '30',
        description: '',
        attachLiveCoords: true,
      });
      setActionNotice('Disruption alert logged and shipment ETA updated.');
    } catch (err) {
      setActionError(err.message || 'Failed to log route disruption.');
    } finally {
      setDisruptionSubmitting(false);
    }
  }

  async function handleResolveDisruption(alertCode) {
    if (!shipment) return;
    setResolvingAlertId(alertCode);
    setActionError('');
    try {
      const res = await apiFetch(
        `/api/shipments/${encodeURIComponent(shipment.id)}/disruptions/${encodeURIComponent(
          alertCode
        )}/resolve`,
        {method: 'PATCH'}
      );
      if (res?.shipment) {
        updateShipmentInList(res.shipment);
      }
      setActionNotice('Disruption cleared and route ETA recalculated.');
    } catch (err) {
      setActionError(err.message || 'Unable to resolve disruption alert.');
    } finally {
      setResolvingAlertId('');
    }
  }

  function handleCopyPhone(phone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(phone).catch(() => {});
    }
    setCopiedPhone(phone);
    window.setTimeout(() => setCopiedPhone(''), 1800);
  }

  function handleSendCarrierMessage(event) {
    event.preventDefault();
    if (!carrierMessage.trim()) return;
    setMessageSent(true);
    setCarrierMessage('');
  }

  const wrapperClass = standalone
    ? 'bg-[#F4F6F8] min-h-[calc(100vh-4rem)] py-8'
    : '';
  const containerClass = standalone
    ? 'max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6'
    : 'space-y-6';

  if (loading) {
    return (
      <div className={wrapperClass}>
        <div className={containerClass}>
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#0B192C] hover:text-[#B47B14] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
          <CardGridSkeleton count={2} />
        </div>
      </div>
    );
  }

  if (fetchError || !shipment) {
    return (
      <div className={wrapperClass}>
        <div className={containerClass}>
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#0B192C] hover:text-[#B47B14] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>

          <Card padding="lg" surface="white" className="text-center py-12">
            <div className="mx-auto h-11 w-11 rounded-[4px] bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] flex items-center justify-center mb-3.5">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display text-lg font-bold text-[#0B192C]">
              Shipment Record Unavailable
            </h1>
            <p className="mt-1.5 text-sm text-[#475569] max-w-md mx-auto">
              {fetchError || 'No matching shipment was found for your account.'}
            </p>
            <div className="mt-5">
              <Link to={backTo}>
                <Button variant="accent" size="sm">
                  {backLabel}
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const isSeededDemo = shipment.loadRef === 'LD-9405' || shipment.loadRef === 'LD-9390';
  const canBroadcastGps = Boolean(
    !isDelivered &&
      (user?.isAdmin ||
        (user?.dbId && shipment.ownerCarrierId === user.dbId) ||
        isSeededDemo)
  );
  const activeDisruptions = (shipment.disruptions || []).filter(
    (d) => d.status === 'Active'
  );
  const totalDelayMin = shipment.gps?.etaDelayMinutes || 0;
  const routeDist = resolvedRoute?.distanceKm ?? shipment.gps?.routeDistanceKm;
  const remDist = shipment.gps?.remainingDistanceKm;

  return (
    <div className={wrapperClass}>
      <div className={containerClass}>
        {/* Top Bar: Back Link + Consignment Switcher + Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to={backTo}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#0B192C] hover:text-[#B47B14] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{backLabel}</span>
            </Link>

            {shipments.length > 1 ? (
              <>
                <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
                  |
                </span>

                <div
                  role="group"
                  aria-label="Switch shipment"
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[4px] bg-white border border-[#D8E0E8]"
                >
                  {shipments.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectShipment(item.id)}
                      className={[
                        'min-h-[32px] px-2.5 rounded-[3px] font-mono text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums',
                        selectedId === item.id
                          ? 'bg-[#0B192C] text-[#E0A82E]'
                          : 'text-[#475569] hover:text-[#0B192C] hover:bg-[#F4F6F8]',
                      ].join(' ')}
                    >
                      {item.id}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={RefreshCw}
              disabled={refreshing}
              onClick={() => refreshCurrentShipment(false)}
            >
              {refreshing ? 'Syncing...' : 'Refresh Telemetry'}
            </Button>

            {!isDelivered && shipment.canAdvance ? (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={CheckCircle2}
                disabled={advancing}
                onClick={handleAdvanceStatus}
              >
                {advancing ? 'Updating...' : 'Advance Milestone'}
              </Button>
            ) : null}

            <Button
              variant="accent"
              size="md"
              leftIcon={Phone}
              onClick={() => {
                setMessageSent(false);
                setContactOpen(true);
              }}
            >
              Contact Carrier
            </Button>
          </div>
        </div>

        {actionError ? (
          <div
            role="alert"
            className="rounded-[4px] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#B91C1C]"
          >
            {actionError}
          </div>
        ) : null}

        {actionNotice ? (
          <div
            role="status"
            className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3 text-xs font-semibold text-[#0F766E] flex items-center justify-between gap-3"
          >
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice('')}
              className="text-[#0F766E] hover:text-[#0B192C] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {/* Main Summary Header Panel */}
        <Card padding="lg" surface="white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-[#E2E8F0]">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                  {shipment.id}
                </span>
                <span className="text-xs text-[#64748B] font-mono">
                  Load Ref: {shipment.loadRef}
                </span>
                <ShipmentStatus status={shipment.status} />
                {activeDisruptions.length > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#FEF2F2] border border-[#FECACA] text-[11px] font-bold text-[#B91C1C]">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {activeDisruptions.length} Active Disruption
                      {activeDisruptions.length > 1 ? 's' : ''}
                    </span>
                  </span>
                ) : null}
              </div>

              <h1 className="mt-2 font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#0B192C]">
                {shipment.pickupLocation.city} → {shipment.destination.city}
              </h1>
              <p className="mt-1 text-sm text-[#475569]">{shipment.corridor}</p>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-6 lg:text-right shrink-0">
              <div>
                <dt className="text-xs text-[#64748B]">Booking Amount</dt>
                <dd className="mt-1 font-mono text-lg font-bold text-[#0B192C] tabular-nums">
                  PKR {shipment.bookingAmountPkr.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Pickup Date</dt>
                <dd className="mt-1 font-mono text-sm font-bold text-[#0F1E33] tabular-nums">
                  {shipment.pickupDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Expected Delivery</dt>
                <dd className="mt-1 font-mono text-sm font-bold text-[#0F1E33] tabular-nums">
                  {shipment.expectedDeliveryDate}
                </dd>
              </div>
            </dl>
          </div>

          {/* Live GPS Telemetry & Dynamic Route ETA Strip */}
          <dl className="mt-5 pb-5 border-b border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] px-3.5 py-2.5">
              <dt className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                <span>Dynamic Route ETA</span>
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                {shipment.eta || 'Calculating...'}
              </dd>
            </div>

            <div className="rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] px-3.5 py-2.5">
              <dt className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>Route Distance</span>
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                {typeof remDist === 'number' && typeof routeDist === 'number'
                  ? `${remDist} km left / ${routeDist} km`
                  : typeof routeDist === 'number'
                  ? `${routeDist} km corridor`
                  : 'Computing via Google Routes'}
              </dd>
            </div>

            <div className="rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] px-3.5 py-2.5">
              <dt className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-[#0B192C]" aria-hidden="true" />
                <span>GPS Speed &amp; Signal</span>
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                {shipment.gps?.currentLat
                  ? `${shipment.gps.speedKmh || 0} km/h · ${shipment.gps.source}`
                  : shipment.gps?.source || 'Awaiting GPS Ping'}
              </dd>
            </div>

            <div className="rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] px-3.5 py-2.5">
              <dt className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                <ShieldAlert
                  className={`h-3.5 w-3.5 ${
                    activeDisruptions.length > 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'
                  }`}
                  aria-hidden="true"
                />
                <span>Disruption Impact</span>
              </dt>
              <dd
                className={`mt-1 font-mono text-sm font-bold tabular-nums ${
                  activeDisruptions.length > 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'
                }`}
              >
                {activeDisruptions.length > 0
                  ? `${activeDisruptions.length} Active (+${totalDelayMin} min)`
                  : 'Corridor Clear'}
              </dd>
            </div>
          </dl>

          {/* Route & Cargo Snapshot Grid */}
          <dl className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <dt className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                <span>Pickup Location</span>
              </dt>
              <dd className="font-bold text-[#0B192C] mt-1">
                {shipment.pickupLocation.city}
              </dd>
              <dd className="text-xs text-[#475569] mt-0.5">
                {shipment.pickupLocation.address}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>Destination</span>
              </dt>
              <dd className="font-bold text-[#0B192C] mt-1">
                {shipment.destination.city}
              </dd>
              <dd className="text-xs text-[#475569] mt-0.5">
                {shipment.destination.address}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-[#64748B]">Cargo Information</dt>
              <dd className="font-bold text-[#0B192C] mt-1">
                {shipment.cargo.category} ·{' '}
                <span className="font-mono tabular-nums">
                  {shipment.cargo.weightTons} Tons
                </span>
              </dd>
              <dd className="text-xs text-[#475569] mt-0.5">{shipment.cargo.packaging}</dd>
            </div>
          </dl>
        </Card>

        {/* 5-Step Shipment Progress Timeline */}
        <Card padding="lg" surface="white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-[#E2E8F0]">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B192C]">
                Shipment Progress Timeline
              </h2>
              <p className="text-xs text-[#64748B]">
                Milestones from booking confirmation to warehouse delivery
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-[#0B192C] tabular-nums">
              Stage {shipment.currentStep} of 5 · {shipment.progressPercent || 0}% Complete
            </span>
          </div>

          <ol className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {shipment.timeline.map((item) => {
              const isCompleted = item.step < shipment.currentStep || isDelivered;
              const isCurrent = item.step === shipment.currentStep && !isDelivered;

              return (
                <li
                  key={item.step}
                  className={[
                    'rounded-[4px] border p-3.5 flex flex-col justify-between transition-colors',
                    isCompleted
                      ? 'bg-[#F0FDFA] border-[#99F6E4]'
                      : isCurrent
                      ? 'bg-[#FEF9EC] border-[#E0A82E]'
                      : 'bg-[#F4F6F8] border-[#D8E0E8]',
                  ].join(' ')}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B192C] tabular-nums">
                        0{item.step}
                      </span>
                      {isCompleted ? (
                        <CheckCircle2
                          className="h-4 w-4 text-[#0F766E] shrink-0"
                          aria-hidden="true"
                        />
                      ) : isCurrent ? (
                        <Truck
                          className="h-4 w-4 text-[#B45309] shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          className="h-2 w-2 rounded-full bg-[#CBD5E1]"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <h3 className="mt-2.5 font-display text-sm font-bold text-[#0B192C]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>

                  <p className="mt-3 pt-2.5 border-t border-[#E2E8F0] font-mono text-[11px] text-[#64748B] tabular-nums">
                    {item.timestamp}
                  </p>
                </li>
              );
            })}
          </ol>
        </Card>

        {/* Main 12-Col Grid: Live GPS Map + Disruptions + Activity vs Fleet + POD */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* Live Google Maps Corridor Tracker */}
            <LiveGpsMap shipment={shipment} onRouteSynced={handleRouteSynced} />

            {/* Carrier GPS Controls & Corridor Alert Trigger */}
            {!isDelivered ? (
              <Card padding="md" surface="white" className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0B192C]">
                      Live GPS Telemetry &amp; Route Controls
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {gpsSharingActive
                        ? 'Live device GPS broadcasting active. You can stop sharing anytime.'
                        : 'Transmit live truck GPS coordinates or log a corridor disruption alert.'}
                    </p>
                  </div>
                  {shipment.gps?.updatedAt ? (
                    <span className="font-mono text-[11px] text-[#64748B] tabular-nums shrink-0">
                      Last ping: {shipment.gps.updatedAt}
                    </span>
                  ) : null}
                </div>

                {gpsError ? (
                  <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                    {gpsError}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {canBroadcastGps ? (
                    <>
                      <Button
                        variant={gpsSharingActive ? 'primary' : 'secondary'}
                        size="sm"
                        leftIcon={Radio}
                        onClick={handleToggleDeviceGps}
                      >
                        {gpsSharingActive ? 'Stop Device GPS Sharing' : 'Share Live Device GPS'}
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={LocateFixed}
                        disabled={gpsSending}
                        onClick={handleCorridorGpsPing}
                      >
                        {gpsSending ? 'Sending Ping...' : 'Send Corridor GPS Ping'}
                      </Button>
                    </>
                  ) : null}

                  <Button
                    variant="accent"
                    size="sm"
                    leftIcon={AlertTriangle}
                    onClick={() => {
                      setDisruptionForm((prev) => ({
                        ...prev,
                        locationLabel: prev.locationLabel || shipment.currentCheckpoint,
                      }));
                      setDisruptionOpen(true);
                    }}
                  >
                    Report Disruption Alert
                  </Button>
                </div>
              </Card>
            ) : null}

            {/* Route Disruption Alerts Feed */}
            <Card padding="none" surface="white" className="overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F4F6F8] flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B192C]">
                    Highway &amp; Corridor Disruption Alerts
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Live delays, fog/weather advisories, and checkpoint closures affecting ETA
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#0B192C] tabular-nums">
                  {activeDisruptions.length} Active
                </span>
              </div>

              {(shipment.disruptions || []).length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <CheckCircle2
                    className="h-6 w-6 text-[#0F766E] mx-auto mb-2"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-bold text-[#0B192C]">
                    No Route Disruptions Reported
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Corridor {shipment.corridor} is operating on schedule with zero active delays.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {shipment.disruptions.map((alert) => {
                    const isActive = alert.status === 'Active';
                    return (
                      <div key={alert.id} className="px-5 py-4 space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={[
                                'px-2 py-0.5 rounded-[3px] border text-[11px] font-bold',
                                getSeverityTone(alert.severity),
                              ].join(' ')}
                            >
                              {alert.severity}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-[#475569]">
                              {alert.category}
                            </span>
                            <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                              +{alert.delayMinutes} min ETA impact
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={[
                                'px-2 py-0.5 rounded-[3px] border text-[11px] font-bold',
                                isActive
                                  ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                                  : 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
                              ].join(' ')}
                            >
                              {alert.status}
                            </span>

                            {isActive && !isDelivered ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={resolvingAlertId === alert.id}
                                onClick={() => handleResolveDisruption(alert.id)}
                              >
                                {resolvingAlertId === alert.id ? 'Clearing...' : 'Mark Resolved'}
                              </Button>
                            ) : null}
                          </div>
                        </div>

                        <div>
                          <p className="text-sm font-bold text-[#0B192C]">{alert.title}</p>
                          <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                            {alert.description}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] pt-1">
                          <span>
                            Checkpoint: <strong className="text-[#0B192C]">{alert.locationLabel}</strong>{' '}
                            · Reported by {alert.reportedByName}
                          </span>
                          <span className="font-mono tabular-nums">
                            {isActive
                              ? alert.createdAt
                              : `Cleared ${alert.resolvedAt || alert.createdAt}`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Shipment Activity History */}
            <Card padding="none" surface="white" className="overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F4F6F8] flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B192C]">
                    Shipment Activity History
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Chronological dispatch logs, GPS pings &amp; toll plaza updates
                  </p>
                </div>
                <Calendar className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {shipment.activityHistory.map((event) => (
                  <div
                    key={event.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0B192C]">{event.title}</p>
                      <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                        {event.description}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#64748B] whitespace-nowrap shrink-0 tabular-nums">
                      {event.time}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Right 5 Columns: Carrier, Driver, Vehicle + Delivery Proof */}
          <div className="lg:col-span-5 space-y-6">
            <Card padding="lg" surface="white" className="space-y-4">
              <div className="pb-4 border-b border-[#E2E8F0]">
                <h2 className="font-display text-base font-bold text-[#0B192C]">
                  Carrier &amp; Fleet Assignment
                </h2>
                <p className="text-xs text-[#64748B]">Assigned dispatch record</p>
              </div>

              <dl className="space-y-3.5 text-sm">
                <div>
                  <dt className="text-xs text-[#64748B]">Assigned Carrier</dt>
                  <dd className="font-bold text-[#0B192C] mt-0.5">
                    {shipment.carrier.companyName}
                  </dd>
                  <dd className="text-xs text-[#475569] mt-0.5">
                    {shipment.carrier.city} Hub · {shipment.carrier.rating}★ Corridor Rating
                  </dd>
                </div>

                <div className="pt-3.5 border-t border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Assigned Driver</dt>
                  <dd className="font-bold text-[#0B192C] mt-0.5">
                    {shipment.driver.name}
                  </dd>
                  <dd className="font-mono text-xs text-[#475569] mt-0.5 tabular-nums">
                    {shipment.driver.phone} · {shipment.driver.license}
                  </dd>
                </div>

                <div className="pt-3.5 border-t border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Assigned Vehicle</dt>
                  <dd className="font-mono font-bold text-[#0B192C] mt-0.5">
                    {shipment.vehicle.plate}
                  </dd>
                  <dd className="text-xs text-[#475569] mt-0.5">{shipment.vehicle.type}</dd>
                </div>

                <div className="pt-3.5 border-t border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Cargo Dispatch Notes</dt>
                  <dd className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    {shipment.cargo.notes}
                  </dd>
                </div>
              </dl>

              <div className="pt-3.5 border-t border-[#E2E8F0]">
                <Button
                  variant="primary"
                  fullWidth
                  leftIcon={Phone}
                  onClick={() => {
                    setMessageSent(false);
                    setContactOpen(true);
                  }}
                >
                  Contact Carrier
                </Button>
              </div>
            </Card>

            {/* Recent GPS Trail Breadcrumbs */}
            {(shipment.gps?.trail || []).length > 0 ? (
              <Card padding="lg" surface="white">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0B192C]">
                      Recent GPS Breadcrumbs
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Last {Math.min(5, shipment.gps.trail.length)} telemetry fixes
                    </p>
                  </div>
                  <LocateFixed className="h-4 w-4 text-[#B47B14]" aria-hidden="true" />
                </div>

                <ul className="mt-3 divide-y divide-[#E2E8F0] text-xs">
                  {[...shipment.gps.trail]
                    .reverse()
                    .slice(0, 5)
                    .map((pt, idx) => (
                      <li key={`${pt.timestamp}-${idx}`} className="py-2.5 flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-[#0B192C]">{pt.checkpoint}</p>
                          <p className="font-mono text-[11px] text-[#475569] tabular-nums">
                            {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)} · {pt.speedKmh} km/h
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-[#64748B] shrink-0 tabular-nums">
                          {pt.timestamp}
                        </span>
                      </li>
                    ))}
                </ul>
              </Card>
            ) : null}

            {/* Delivery Proof */}
            <Card padding="lg" surface="white">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B192C]">
                    Delivery Proof (POD)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Digital bilty &amp; warehouse gate receipt
                  </p>
                </div>
                <FileCheck2
                  className={`h-5 w-5 shrink-0 ${
                    isDelivered ? 'text-[#0F766E]' : 'text-[#64748B]'
                  }`}
                  aria-hidden="true"
                />
              </div>

              {isDelivered && shipment.deliveryProof ? (
                <div className="mt-4 space-y-3 text-xs">
                  <div className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 text-[#0F766E] flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Signed Proof of Delivery Logged</span>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <dt className="text-[#64748B]">Bilty Reference</dt>
                      <dd className="font-mono font-bold text-[#0B192C] mt-0.5">
                        {shipment.deliveryProof.biltyRef}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Signed At</dt>
                      <dd className="font-mono font-bold text-[#0B192C] mt-0.5 tabular-nums">
                        {shipment.deliveryProof.signedAt}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#64748B]">Received By</dt>
                      <dd className="font-bold text-[#0B192C] mt-0.5">
                        {shipment.deliveryProof.receivedBy}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#64748B]">Inspection Note</dt>
                      <dd className="text-[#475569] mt-0.5">{shipment.deliveryProof.condition}</dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="mt-4 rounded-[4px] border border-dashed border-[#CBD5E1] bg-[#F4F6F8] p-5 text-center">
                  <FileCheck2
                    className="h-7 w-7 text-[#64748B] mx-auto mb-2"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-bold text-[#0B192C]">
                    Awaiting Destination Sign-Off
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                    Signed digital bilty and receiver stamp will appear here once the truck reaches{' '}
                    {shipment.destination.city}.
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>

        {/* Report Disruption Alert Modal */}
        {disruptionOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-disruption-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071220]/70 animate-pd-enter"
          >
            <div className="w-full max-w-lg rounded-[4px] bg-white border border-[#D8E0E8] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h2
                    id="report-disruption-title"
                    className="font-display text-lg font-bold text-[#0B192C]"
                  >
                    Report Route Disruption Alert
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {shipment.id} · {shipment.pickupLocation.city} → {shipment.destination.city}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDisruptionOpen(false)}
                  aria-label="Close disruption report modal"
                  className="min-h-[34px] min-w-[34px] rounded-[4px] inline-flex items-center justify-center text-[#64748B] hover:bg-[#F4F6F8] hover:text-[#0B192C] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleReportDisruption} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    id="disruption-category"
                    label="Disruption Type"
                    value={disruptionForm.category}
                    onChange={(e) =>
                      setDisruptionForm((prev) => ({...prev, category: e.target.value}))
                    }
                  >
                    {DISRUPTION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Select>

                  <Select
                    id="disruption-severity"
                    label="Severity Level"
                    value={disruptionForm.severity}
                    onChange={(e) =>
                      setDisruptionForm((prev) => ({...prev, severity: e.target.value}))
                    }
                  >
                    {DISRUPTION_SEVERITIES.map((sev) => (
                      <option key={sev} value={sev}>
                        {sev}
                      </option>
                    ))}
                  </Select>
                </div>

                <Input
                  id="disruption-title"
                  label="Alert Headline"
                  required
                  minLength={4}
                  maxLength={120}
                  placeholder="e.g., Dense fog convoy near Kallar Kahar M-2"
                  value={disruptionForm.title}
                  onChange={(e) =>
                    setDisruptionForm((prev) => ({...prev, title: e.target.value}))
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    id="disruption-location"
                    label="Checkpoint / Highway Km"
                    required
                    minLength={3}
                    maxLength={140}
                    placeholder="e.g., M-2 Toll Plaza Km 215"
                    value={disruptionForm.locationLabel}
                    onChange={(e) =>
                      setDisruptionForm((prev) => ({
                        ...prev,
                        locationLabel: e.target.value,
                      }))
                    }
                  />

                  <Input
                    id="disruption-delay"
                    label="Estimated Delay (Minutes)"
                    type="number"
                    min={0}
                    max={1440}
                    required
                    value={disruptionForm.delayMinutes}
                    onChange={(e) =>
                      setDisruptionForm((prev) => ({
                        ...prev,
                        delayMinutes: e.target.value,
                      }))
                    }
                  />
                </div>

                <Textarea
                  id="disruption-description"
                  label="Operational Details"
                  rows={3}
                  required
                  minLength={8}
                  maxLength={500}
                  placeholder="Describe lane closure, motorway advisory, weigh-station inspection, or alternate detour..."
                  value={disruptionForm.description}
                  onChange={(e) =>
                    setDisruptionForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                />

                <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={disruptionForm.attachLiveCoords}
                    onChange={(e) =>
                      setDisruptionForm((prev) => ({
                        ...prev,
                        attachLiveCoords: e.target.checked,
                      }))
                    }
                    className="rounded border-[#CBD5E1] text-[#0B192C]"
                  />
                  <span>Pin this disruption alert at the truck&apos;s active route location</span>
                </label>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2E8F0]">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDisruptionOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="accent"
                    leftIcon={AlertTriangle}
                    disabled={disruptionSubmitting}
                  >
                    {disruptionSubmitting ? 'Logging Alert...' : 'Publish Disruption Alert'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {/* Contact Carrier Modal */}
        {contactOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-carrier-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071220]/70 animate-pd-enter"
          >
            <div className="w-full max-w-md rounded-[4px] bg-white border border-[#D8E0E8] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h2
                    id="contact-carrier-title"
                    className="font-display text-lg font-bold text-[#0B192C]"
                  >
                    Contact {shipment.carrier.companyName}
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Consignment {shipment.id} · {shipment.pickupLocation.city} →{' '}
                    {shipment.destination.city}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  aria-label="Close contact carrier dialog"
                  className="min-h-[34px] min-w-[34px] rounded-[4px] inline-flex items-center justify-center text-[#64748B] hover:bg-[#F4F6F8] hover:text-[#0B192C] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                <div className="rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#64748B]">Carrier Dispatch Desk</p>
                    <p className="font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                      {shipment.carrier.dispatchPhone}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={copiedPhone === shipment.carrier.dispatchPhone ? Check : Copy}
                    onClick={() => handleCopyPhone(shipment.carrier.dispatchPhone)}
                  >
                    {copiedPhone === shipment.carrier.dispatchPhone ? 'Copied' : 'Copy'}
                  </Button>
                </div>

                <div className="rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#64748B]">
                      Driver ({shipment.driver.name})
                    </p>
                    <p className="font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                      {shipment.driver.phone}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={copiedPhone === shipment.driver.phone ? Check : Copy}
                    onClick={() => handleCopyPhone(shipment.driver.phone)}
                  >
                    {copiedPhone === shipment.driver.phone ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </div>

              <form onSubmit={handleSendCarrierMessage} className="mt-4 space-y-4">
                <Textarea
                  id="carrier-dispatch-note"
                  label="Quick Dispatch Note"
                  rows={3}
                  placeholder="Share gate entry code, warehouse supervisor phone, or unloading slot..."
                  value={carrierMessage}
                  onChange={(e) => {
                    setCarrierMessage(e.target.value);
                    if (messageSent) setMessageSent(false);
                  }}
                />

                {messageSent ? (
                  <div
                    role="status"
                    className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] p-3 text-xs font-medium text-[#0F766E] flex items-center gap-2"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Dispatch note queued for {shipment.carrier.companyName}.</span>
                  </div>
                ) : null}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <Button type="button" variant="ghost" onClick={() => setContactOpen(false)}>
                    Close
                  </Button>
                  <Button type="submit" variant="accent" leftIcon={MessageSquare}>
                    Send Note
                  </Button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

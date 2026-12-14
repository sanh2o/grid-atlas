import type {
  CommsChannelSpec,
  CommsRaceChannelScore,
  CommsRaceEvent,
  CommsRaceResult,
} from '../types/grid';

export const COMMS_CHANNELS: CommsChannelSpec[] = [
  {
    id: 'local_relay',
    name: 'Local Autonomous Protection Relay (CT/PT)',
    shortName: 'Local Relay',
    category: 'grid_native',
    propagationSpeedFactorC: 0.95,
    baseProcessingMs: 0.35,
    jitterP99Ms: 0.08,
    batteryBackupHours: 72,
    reliesOnExternalGrid: false,
    notes:
      'Samples local CT/PT waveforms at 4–10 kHz and trips breaker coils from 110V DC station batteries with zero external network.',
  },
  {
    id: 'opgw_fiber',
    name: 'Utility OPGW Fiber (Shield Wire Optical Core)',
    shortName: 'OPGW Fiber',
    category: 'grid_native',
    propagationSpeedFactorC: 0.68,
    baseProcessingMs: 1.1,
    jitterP99Ms: 0.25,
    batteryBackupHours: 48,
    reliesOnExternalGrid: false,
    notes:
      'Optical fibers embedded inside the 500 kV tower shield wire; hardened against EMI and backed by 48-hour substation DC plants.',
  },
  {
    id: 'six_g_urllc',
    name: '6G URLLC (Dedicated Network Slice)',
    shortName: '6G URLLC',
    category: 'telecom',
    propagationSpeedFactorC: 0.68,
    baseProcessingMs: 1.8,
    jitterP99Ms: 1.4,
    batteryBackupHours: 4.0,
    reliesOnExternalGrid: true,
    notes:
      'Sub-millisecond air interface, but long-distance hops still traverse fiber backhaul and gNodeB towers lose power after ~4h blackout.',
  },
  {
    id: 'five_g_sa',
    name: '5G Standalone (Commercial Telecom)',
    shortName: '5G SA',
    category: 'telecom',
    propagationSpeedFactorC: 0.65,
    baseProcessingMs: 6.5,
    jitterP99Ms: 8.5,
    batteryBackupHours: 3.5,
    reliesOnExternalGrid: true,
    notes:
      'Good for 150 ms FFR when towers have power, but too slow/jittery for 15 ms differential protection and dies in ~3.5h grid outage.',
  },
  {
    id: 'public_internet',
    name: 'Public Fiber Internet + Cloud DERMS',
    shortName: 'Public Cloud',
    category: 'public_cloud',
    propagationSpeedFactorC: 0.5,
    baseProcessingMs: 18.0,
    jitterP99Ms: 42.0,
    batteryBackupHours: 2.0,
    reliesOnExternalGrid: true,
    notes:
      'BGP detours, TLS handshakes, and residential ONT routers fail within 2 hours of a distribution blackout.',
  },
  {
    id: 'starlink_leo',
    name: 'Starlink / LEO Satellite Constellation',
    shortName: 'Starlink LEO',
    category: 'telecom',
    propagationSpeedFactorC: 0.99,
    baseProcessingMs: 22.0,
    jitterP99Ms: 30.0,
    batteryBackupHours: 1.5,
    reliesOnExternalGrid: true,
    notes:
      '550 km slant-range round-trip alone adds >3.7 ms physics floor plus gateway routing; Dishy terminal needs local UPS.',
  },
  {
    id: 'lorawan_plc',
    name: 'LoRaWAN / Narrowband AMI Mesh',
    shortName: 'LoRaWAN / PLC',
    category: 'telecom',
    propagationSpeedFactorC: 0.6,
    baseProcessingMs: 180.0,
    jitterP99Ms: 320.0,
    batteryBackupHours: 6.0,
    reliesOnExternalGrid: true,
    notes:
      'Long-range low-power telemetry designed for 15-minute metering intervals, never real-time frequency or fault control.',
  },
];

export const GRID_EVENTS: CommsRaceEvent[] = [
  {
    id: 'traveling_wave',
    name: 'Traveling-Wave Fault Detection',
    requiredWindowMs: 1.0,
    description: 'Capture electromagnetic surge wavefront racing along 500 kV conductors at ~290,000 km/s.',
    physicsExplanation:
      'Fault transients propagate at ~0.97c; only local relays or microsecond-synced OPGW optical relays can resolve sub-millisecond timing.',
  },
  {
    id: 'fault_clearing',
    name: '500 kV Breaker Fault Clearing',
    requiredWindowMs: 15.0,
    description: 'Detect short-circuit current and issue trip command before arc energy destroys transformers.',
    physicsExplanation:
      'Total fault clearing (1–3 cycles = 20–60 ms) leaves <15 ms for relay logic + comms; telecom jitter risks missed protection coordination.',
  },
  {
    id: 'ffr_response',
    name: 'Fast Frequency Response (BESS / V2G)',
    requiredWindowMs: 150.0,
    description: 'Inject synthetic inertia / power within 150 ms of a 3 GW unit trip before ROCOF drags frequency to 47.5 Hz.',
    physicsExplanation:
      'Local frequency droop (0 ms comms!) or 5G/6G/OPGW <150 ms meets the deadline, unless cell-tower batteries died earlier.',
  },
  {
    id: 'agc_dispatch',
    name: 'Automatic Generation Control (AGC)',
    requiredWindowMs: 4000.0,
    description: 'Centralized secondary frequency control rebalancing tie-line Area Control Error every 4 seconds.',
    physicsExplanation:
      'Operates on 2–4 s cycles; OPGW and telecom channels easily pass unless an extended blackout drains base-station batteries.',
  },
  {
    id: 'v2g_market_dispatch',
    name: '15-Min V2G Price & Schedule Dispatch',
    requiredWindowMs: 900000.0,
    description: 'Broadcast day-ahead / 15-minute LMP schedules and fleet state-of-charge updates.',
    physicsExplanation:
      'Internet, Starlink, and LoRaWAN excel here—just keep safety-critical protection local and autonomous.',
  },
];

export function evaluateCommsRace(
  distanceKm: number,
  blackoutHours: number,
  jitterStress: number
): CommsRaceResult[] {
  const safeDist = Math.max(0, distanceKm);
  const safeBlackout = Math.max(0, blackoutHours);
  const safeStress = Math.max(0.2, jitterStress);
  const speedOfLightKmPerMs = 299.792;

  return GRID_EVENTS.map((event) => {
    const scores: CommsRaceChannelScore[] = COMMS_CHANNELS.map((ch) => {
      const survivedBlackout =
        !ch.reliesOnExternalGrid || safeBlackout <= ch.batteryBackupHours;

      // Local relay measures CT/PT at the bus (0 km telecom transit)
      const effectiveDist = ch.id === 'local_relay' ? 0 : safeDist;
      const propSpeedKmPerMs = speedOfLightKmPerMs * ch.propagationSpeedFactorC;
      const propagationMs = effectiveDist / propSpeedKmPerMs;

      // Public internet traverses ~1.8x detour path to cloud region
      const pathMultiplier = ch.id === 'public_internet' ? 1.8 : 1.0;

      const oneWayLatencyMs =
        ch.baseProcessingMs + propagationMs * pathMultiplier;
      const p99LatencyMs =
        oneWayLatencyMs + ch.jitterP99Ms * safeStress;

      const passesLatency = p99LatencyMs <= event.requiredWindowMs;
      const passesWindow = survivedBlackout && passesLatency;
      const marginMs = event.requiredWindowMs - p99LatencyMs;

      let failureReason: string | null = null;
      if (!survivedBlackout) {
        failureReason = `Tower/ISP batteries exhausted (${safeBlackout.toFixed(1)}h > ${ch.batteryBackupHours}h backup)`;
      } else if (!passesLatency) {
        failureReason = `P99 latency ${p99LatencyMs.toFixed(1)} ms exceeds ${event.requiredWindowMs} ms window`;
      }

      return {
        channelId: ch.id,
        channelName: ch.shortName,
        oneWayLatencyMs: Math.round(oneWayLatencyMs * 100) / 100,
        p99LatencyMs: Math.round(p99LatencyMs * 100) / 100,
        survivedBlackout,
        passesWindow,
        marginMs: Math.round(marginMs * 100) / 100,
        failureReason,
      };
    });

    return {
      event,
      distanceKm: safeDist,
      blackoutHours: safeBlackout,
      jitterStress: safeStress,
      scores,
    };
  });
}

/**
 * Astronomical solar position calculator for Jaipur, India (26.92° N, 75.82° E).
 * Uses NOAA / Meeus equations accurate to ~0.01° (< 1 minute of time).
 *
 * Right-handed world coordinate frame:
 *   +X = East
 *   +Y = Up
 *   +Z = South
 *   -Z = North
 */

export const JAIPUR_LAT_DEG = 26.92;
export const JAIPUR_LON_DEG = 75.82;
export const JAIPUR_UTC_OFFSET_MIN = 330; // IST = UTC+05:30

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SunState {
  direction: Vec3;
  altitudeDeg: number;
  azimuthDeg: number; // 0 = North, 90 = East, 180 = South, 270 = West
  declinationDeg: number;
  equationOfTimeMin: number;
  trueSolarMinutes: number;
  hourAngleDeg: number; // -180..+180 (0 at solar noon, <0 morning, >0 afternoon)
  isDaylight: boolean;
  sunOnDial: boolean;
  istMinutes: number;
}

function norm360(deg: number): number {
  let v = deg % 360;
  if (v < 0) v += 360;
  return v;
}

function norm1440(min: number): number {
  let v = min % 1440;
  if (v < 0) v += 1440;
  return v;
}

/** North Celestial Pole unit vector at latitude latDeg (+X East, +Y Up, +Z South). */
export function getNorthCelestialPole(latDeg = JAIPUR_LAT_DEG): Vec3 {
  const phi = latDeg * DEG2RAD;
  return { x: 0, y: Math.sin(phi), z: -Math.cos(phi) };
}

/** Equatorial meridian vector Q = (0, cos φ, sin φ), orthogonal to P and E. */
export function getEquatorialQ(latDeg = JAIPUR_LAT_DEG): Vec3 {
  const phi = latDeg * DEG2RAD;
  return { x: 0, y: Math.cos(phi), z: Math.sin(phi) };
}

/**
 * Unit vector pointing toward the Sun from hour angle H (deg) and declination δ (deg).
 * s = cos(δ) * (-sin(H) * E + cos(H) * Q) + sin(δ) * P
 */
export function sunDirectionFromHourAngle(
  hourAngleDeg: number,
  declinationDeg: number,
  latDeg = JAIPUR_LAT_DEG
): Vec3 {
  const H = hourAngleDeg * DEG2RAD;
  const dec = declinationDeg * DEG2RAD;
  const phi = latDeg * DEG2RAD;

  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);
  const sinDec = Math.sin(dec);
  const cosDec = Math.cos(dec);
  const sinH = Math.sin(H);
  const cosH = Math.cos(H);

  // s = (-cosDec * sinH, cosDec*cosH*cosPhi + sinDec*sinPhi, cosDec*cosH*sinPhi - sinDec*cosPhi)
  const x = -cosDec * sinH;
  const y = cosDec * cosH * cosPhi + sinDec * sinPhi;
  const z = cosDec * cosH * sinPhi - sinDec * cosPhi;
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

/** Compute exact solar position over Jaipur for a given instant. */
export function computeJaipurSun(
  date: Date = new Date(),
  latDeg = JAIPUR_LAT_DEG,
  lonDeg = JAIPUR_LON_DEG
): SunState {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const t = (jd - 2451545.0) / 36525.0;

  const l0 = norm360(280.46646 + t * (36000.76983 + 0.0003032 * t));
  const m = norm360(357.52911 + t * (35999.05029 - 0.0001537 * t));
  const mRad = m * DEG2RAD;
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);

  const c =
    Math.sin(mRad) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * mRad) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * mRad) * 0.000289;

  const sunTrueLong = l0 + c;
  const omega = 125.04 - 1934.136 * t;
  const lambdaApp = sunTrueLong - 0.00569 - 0.00478 * Math.sin(omega * DEG2RAD);

  const eps0 =
    23 +
    (26 +
      (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) /
      60;
  const eps = eps0 + 0.00256 * Math.cos(omega * DEG2RAD);
  const epsRad = eps * DEG2RAD;

  const declinationDeg =
    Math.asin(Math.sin(epsRad) * Math.sin(lambdaApp * DEG2RAD)) * RAD2DEG;

  const y = Math.pow(Math.tan(epsRad / 2), 2);
  const l0Rad = l0 * DEG2RAD;
  const eotRad =
    y * Math.sin(2 * l0Rad) -
    2 * e * Math.sin(mRad) +
    4 * e * y * Math.sin(mRad) * Math.cos(2 * l0Rad) -
    0.5 * y * y * Math.sin(4 * l0Rad) -
    1.25 * e * e * Math.sin(2 * mRad);
  const equationOfTimeMin = 4 * eotRad * RAD2DEG;

  const utcMinutes =
    date.getUTCHours() * 60 +
    date.getUTCMinutes() +
    date.getUTCSeconds() / 60 +
    date.getUTCMilliseconds() / 60000;

  const istMinutes = norm1440(utcMinutes + JAIPUR_UTC_OFFSET_MIN);
  const trueSolarMinutes = norm1440(
    utcMinutes + equationOfTimeMin + 4 * lonDeg
  );
  const hourAngleDeg = trueSolarMinutes / 4 - 180;

  const direction = sunDirectionFromHourAngle(
    hourAngleDeg,
    declinationDeg,
    latDeg
  );
  const altitudeDeg = Math.asin(Math.max(-1, Math.min(1, direction.y))) * RAD2DEG;

  // Azimuth clockwise from North (-Z): atan2(East, North)
  const azimuthDeg = norm360(Math.atan2(direction.x, -direction.z) * RAD2DEG);

  const isDaylight = altitudeDeg > 0.5;
  const sunOnDial = altitudeDeg > 1.5 && Math.abs(hourAngleDeg) < 88;

  return {
    direction,
    altitudeDeg,
    azimuthDeg,
    declinationDeg,
    equationOfTimeMin,
    trueSolarMinutes,
    hourAngleDeg,
    isDaylight,
    sunOnDial,
    istMinutes,
  };
}

/** Build a Date object for a given Jaipur IST local date/time. */
export function jaipurISTDate(
  year: number,
  month1to12: number,
  day: number,
  hour: number,
  minute: number
): Date {
  const utcMs =
    Date.UTC(year, month1to12 - 1, day, hour, minute, 0, 0) -
    JAIPUR_UTC_OFFSET_MIN * 60_000;
  return new Date(utcMs);
}

/** Format clock time in IST (e.g. "3:42 pm"). */
export function formatISTTime(date: Date): string {
  const utcMin = date.getUTCHours() * 60 + date.getUTCMinutes();
  const istMin = Math.floor(norm1440(utcMin + JAIPUR_UTC_OFFSET_MIN));
  return formatMinutes12h(istMin);
}

/** Format true solar time (e.g. "3:18 pm"). */
export function formatSolarTime(trueSolarMinutes: number): string {
  return formatMinutes12h(Math.round(norm1440(trueSolarMinutes)));
}

function formatMinutes12h(totalMinutes: number): string {
  const m = norm1440(totalMinutes);
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const suffix = h24 >= 12 ? 'pm' : 'am';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

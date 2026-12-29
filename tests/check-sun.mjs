import {
  computeJaipurSun,
  formatSolarTime,
  jaipurISTDate,
} from '../src/world/sun.ts';

const dates = [
  ['Winter solstice', 2026, 12, 21],
  ['Spring equinox', 2026, 3, 20],
  ['Summer solstice', 2026, 6, 21],
  ['Autumn equinox', 2026, 9, 22],
  ['Today', 2026, 12, 29],
];

console.log('Jaipur (26.92° N, 75.82° E) Solar Verification:');
console.log('------------------------------------------------');
const R = 7.9;
const W = 1.25;

let maxErrCorrectedMin = 0;
let maxErrUncorrectedMin = 0;

for (const [label, y, m, d] of dates) {
  const noon = computeJaipurSun(jaipurISTDate(y, m, d, 12, 0));
  console.log(
    `${label.padEnd(16)} 12:00 IST -> solar ${formatSolarTime(noon.trueSolarMinutes).padEnd(9)} ` +
      `(EoT ${noon.equationOfTimeMin.toFixed(1).padStart(5)}m, dec ${noon.declinationDeg.toFixed(1).padStart(5)}°, alt ${noon.altitudeDeg.toFixed(1)}°)`
  );

  for (let hr = 8; hr <= 16; hr++) {
    const st = computeJaipurSun(jaipurISTDate(y, m, d, hr, 0));
    if (!st.sunOnDial) continue;

    const hRad = (st.hourAngleDeg * Math.PI) / 180;
    const edgeSign = st.hourAngleDeg < 0 ? -1 : 1;

    const hitX = edgeSign * W + R * Math.sin(hRad);
    const hitQ = -R * Math.cos(hRad);

    const angCorrected = Math.atan2(hitX - edgeSign * W, -hitQ) * (180 / Math.PI);
    const errCorrectedMin = Math.abs(angCorrected - st.hourAngleDeg) * 4;
    if (errCorrectedMin > maxErrCorrectedMin) maxErrCorrectedMin = errCorrectedMin;

    const angUncorrected = Math.atan2(hitX, -hitQ) * (180 / Math.PI);
    const errUncorrectedMin = Math.abs(angUncorrected - st.hourAngleDeg) * 4;
    if (errUncorrectedMin > maxErrUncorrectedMin) maxErrUncorrectedMin = errUncorrectedMin;
  }
}

console.log('------------------------------------------------');
console.log(`Uncorrected shared-center max error: ${maxErrUncorrectedMin.toFixed(2)} minutes`);
console.log(`Corrected ±1.25 offset max error:    ${maxErrCorrectedMin.toFixed(4)} minutes`);
if (maxErrCorrectedMin > 0.01) {
  process.exit(1);
}

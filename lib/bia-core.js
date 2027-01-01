// Exact Bia 4-KT geometry & scoring inherited from HUIT-AIMS-v4-LOCKED
// Reference plane: 420 x 420 mm equivalent at 100 m (112 x 112 mm on A4)

export const BIA_CONFIG = {
  targetId: 'ES-BIA-04-KT',
  widthMm: 420.0,
  heightMm: 420.0,
  // Extended ROI for catching 0-point misses outside the 420x420mm target face
  missRoiMinMm: -210.0,
  missRoiMaxMm: 630.0,
  imgW: 1350,
  imgH: 1348,
  centerPx: { x: 675.3, y: 679.5 },
  centerMm: { x: 210.09333333333333, y: 211.71364985163206 },
  boundaries: [
    { score: 10, rMm: 50.0 },
    { score: 9, rMm: 100.0 },
    { score: 8, rMm: 150.0 },
    { score: 7, rMm: 200.0 },
    { score: 6, rMm: 250.0 },
  ],
  exclusionsPx: [
    [
      [0, 0], [405, 0], [380, 95], [350, 190], [310, 330], [306, 350], [0, 350],
    ],
    [
      [945, 0], [1350, 0], [1350, 350], [1018, 350], [1022, 330], [1000, 190], [970, 95],
    ],
  ],
};

export function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function mmToArtworkPx(xMm, yMm) {
  return {
    x: (xMm / BIA_CONFIG.widthMm) * BIA_CONFIG.imgW,
    y: (yMm / BIA_CONFIG.heightMm) * BIA_CONFIG.imgH,
  };
}

export function scoreFromMm(xMm, yMm) {
  const radiusMm = Math.hypot(xMm - BIA_CONFIG.centerMm.x, yMm - BIA_CONFIG.centerMm.y);
  if (xMm < 0 || xMm > BIA_CONFIG.widthMm || yMm < 0 || yMm > BIA_CONFIG.heightMm) {
    return { score: 0, radiusMm, excluded: false, outside: true };
  }
  const px = mmToArtworkPx(xMm, yMm);
  for (const poly of BIA_CONFIG.exclusionsPx) {
    if (pointInPolygon(px.x, px.y, poly)) {
      return { score: 0, radiusMm, excluded: true, outside: false };
    }
  }
  let score = 5;
  for (const b of BIA_CONFIG.boundaries) {
    if (radiusMm <= b.rMm + 1e-9) {
      score = b.score;
      break;
    }
  }
  return { score, radiusMm, excluded: false, outside: false };
}

export function fmtCm(mm, digits = 1) {
  return (Number(mm) / 10).toFixed(digits).replace('.', ',') + ' cm';
}

export function fmtSignedCm(mm, digits = 1) {
  const cm = Number(mm) / 10;
  return (cm > 0 ? '+' : '') + cm.toFixed(digits).replace('.', ',') + ' cm';
}

export function directionLabel(dxMm, dyMm) {
  const parts = [];
  if (Math.abs(dyMm) >= 8) parts.push(dyMm < 0 ? 'cao' : 'thấp');
  if (Math.abs(dxMm) >= 8) parts.push(dxMm < 0 ? 'trái' : 'phải');
  return parts.length ? parts.join(' ') : 'trúng tâm';
}

export function gradeFromBest3(total) {
  if (total >= 25) return 'Giỏi';
  if (total >= 20) return 'Khá';
  if (total >= 15) return 'Đạt';
  return 'Chưa đạt';
}

export function computeMEC(shots) {
  if (!shots.length) return null;
  if (shots.length === 1) return { x: shots[0].x_mm, y: shots[0].y_mm, r: 0 };
  let cx = 0, cy = 0;
  for (const s of shots) { cx += s.x_mm; cy += s.y_mm; }
  cx /= shots.length; cy /= shots.length;
  let maxD = 0;
  for (let iter = 0; iter < 80; iter++) {
    let far = shots[0];
    maxD = -1;
    for (const s of shots) {
      const d = Math.hypot(s.x_mm - cx, s.y_mm - cy);
      if (d > maxD) { maxD = d; far = s; }
    }
    const step = Math.max(0.005, 1 / (iter + 2));
    cx += (far.x_mm - cx) * step;
    cy += (far.y_mm - cy) * step;
  }
  return { x: cx, y: cy, r: Math.max(0, maxD) };
}

// best3 tie-breaker: score DESC, radius_mm ASC, idx ASC
export function selectBest3Indices(shots) {
  const indexed = shots.map((s, idx) => ({
    idx,
    score: Number(s.score) || 0,
    radiusMm: Number.isFinite(s.radius_mm) ? s.radius_mm : Math.hypot(s.x_mm - BIA_CONFIG.centerMm.x, s.y_mm - BIA_CONFIG.centerMm.y),
  }));
  indexed.sort((a, b) => (b.score - a.score) || (a.radiusMm - b.radiusMm) || (a.idx - b.idx));
  return new Set(indexed.slice(0, 3).map((x) => x.idx));
}

export function analyzeGroup(shots) {
  if (!shots.length) return null;
  let sumX = 0, sumY = 0;
  let hits = 0, misses = 0;
  for (const s of shots) {
    sumX += s.x_mm; sumY += s.y_mm;
    if ((Number(s.score) || 0) > 0) hits++;
    else misses++;
  }
  const meanX = sumX / shots.length;
  const meanY = sumY / shots.length;
  const offsetMm = Math.hypot(meanX - BIA_CONFIG.centerMm.x, meanY - BIA_CONFIG.centerMm.y);
  const mec = computeMEC(shots);

  let maxSpreadMm = 0;
  let farPair = null;
  for (let i = 0; i < shots.length; i++) {
    for (let j = i + 1; j < shots.length; j++) {
      const d = Math.hypot(shots[i].x_mm - shots[j].x_mm, shots[i].y_mm - shots[j].y_mm);
      if (d > maxSpreadMm) { maxSpreadMm = d; farPair = [shots[i], shots[j]]; }
    }
  }

  const best3Idx = selectBest3Indices(shots);
  const best3Sum = shots.reduce((acc, s, i) => acc + (best3Idx.has(i) ? (Number(s.score) || 0) : 0), 0);

  return {
    count: shots.length,
    hits, misses,
    meanX, meanY,
    offsetMm,
    offsetDx: meanX - BIA_CONFIG.centerMm.x,
    offsetDy: meanY - BIA_CONFIG.centerMm.y,
    mec,
    maxSpreadMm,
    farPair,
    best3Idx,
    best3Sum,
  };
}

export function buildVietnameseFeedback(group) {
  if (!group) return 'Chưa có dữ liệu phát bắn.';
  const lines = [];
  if (group.misses > 0) {
    lines.push(`Có <strong>${group.misses} phát trượt bia (0 điểm)</strong> — kiểm tra lại đường ngắm cơ bản (đầu ngắm cân giữa khe thước ngắm) trước khi bóp cò.`);
  }
  if (group.count >= 2) {
    const mecDiamCm = (group.mec.r * 2) / 10;
    if (mecDiamCm <= 12) lines.push(`Độ chụm rất tốt (<strong>MEC ${fmtCm(group.mec.r * 2)}</strong>): giữ nhịp thở và siết cò ổn định.`);
    else if (mecDiamCm <= 22) lines.push(`Độ chụm khá (<strong>MEC ${fmtCm(group.mec.r * 2)}</strong>): chú ý nín thở ổn định hơn trước khi bóp cò.`);
    else lines.push(`Độ tản mát còn rộng (<strong>MEC ${fmtCm(group.mec.r * 2)}</strong>): kiểm tra lại tư thế tì vai, giữ súng và động tác bóp cò êm.`);
  }
  if (group.offsetMm >= 60) {
    const dir = directionLabel(group.offsetDx, group.offsetDy);
    lines.push(`Điểm chạm trung bình lệch <strong>${dir} ${fmtCm(group.offsetMm)}</strong> — cần điều chỉnh điểm ngắm ngược hướng hoặc kiểm tra quy không súng.`);
  } else {
    lines.push(`Điểm chạm trung bình bám tốt quanh tâm bia (lệch <strong>${fmtCm(group.offsetMm)}</strong>).`);
  }
  return lines.join('<br/>');
}

export function computeHomography(srcPts, dstPts) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const sx = srcPts[i].x, sy = srcPts[i].y;
    const dx = dstPts[i].x, dy = dstPts[i].y;
    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }
  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row;
    }
    [A[col], A[pivot]] = [A[pivot], A[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    const div = A[col][col];
    if (Math.abs(div) < 1e-12) return null;
    for (let j = col; j < n; j++) A[col][j] /= div;
    b[col] /= div;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = A[row][col];
      for (let j = col; j < n; j++) A[row][j] -= factor * A[col][j];
      b[row] -= factor * b[col];
    }
  }
  return [b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], 1];
}

export function applyHomography(H, x, y) {
  const denom = H[6] * x + H[7] * y + H[8];
  if (Math.abs(denom) < 1e-9) return null;
  return {
    x: (H[0] * x + H[1] * y + H[2]) / denom,
    y: (H[3] * x + H[4] * y + H[5]) / denom,
  };
}

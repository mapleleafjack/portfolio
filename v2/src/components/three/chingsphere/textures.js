// Canvas-generated textures for node glyphs, halos, labels and line badges.
// Browser-only (uses <canvas>).
// Kept in sync with chingsphere/src/view/textures.js — the standalone app keeps
// its own copy so it can bundle independently of the portfolio.

import * as THREE from 'three';

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function finishTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Hexagram token: dark disk with a level-coloured rim and six readable lines. */
export function makeGlyphTexture(lines, levelColorCss) {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  ctx.save();
  ctx.shadowColor = levelColorCss;
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(c, c, 104, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7, 10, 17, 0.93)';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(c, c, 104, 0, Math.PI * 2);
  ctx.lineWidth = 7;
  ctx.strokeStyle = levelColorCss;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(c, c, 95, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.stroke();

  const barW = 122;
  const barH = 15;
  const gap = 11;
  const total = 6 * barH + 5 * gap;
  let y = c - total / 2;
  ctx.fillStyle = '#f5f2e8';
  for (let row = 0; row < 6; row += 1) {
    const lineIndex = 5 - row; // canvas top = line 6
    if (lines[lineIndex]) {
      roundRectPath(ctx, c - barW / 2, y, barW, barH, 4);
      ctx.fill();
    } else {
      const segW = barW / 2 - 8;
      roundRectPath(ctx, c - barW / 2, y, segW, barH, 4);
      ctx.fill();
      roundRectPath(ctx, c + barW / 2 - segW, y, segW, barH, 4);
      ctx.fill();
    }
    y += barH + gap;
  }

  return finishTexture(canvas);
}

/** Soft glowing ring, tinted per role with material.color. */
export function makeHaloTexture() {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const glow = ctx.createRadialGradient(c, c, 60, c, c, 124);
  glow.addColorStop(0, 'rgba(255,255,255,0)');
  glow.addColorStop(0.62, 'rgba(255,255,255,0.10)');
  glow.addColorStop(0.8, 'rgba(255,255,255,0.85)');
  glow.addColorStop(0.88, 'rgba(255,255,255,0.25)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(c, c, 100, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.stroke();

  return finishTexture(canvas);
}

/** Rounded pill label ("#41 Decrease") with a role-coloured border. */
export function makeLabelTexture(text, colorCss) {
  const canvasHeight = 72;
  const font = '600 32px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
  const measureCanvas = createCanvas(1, 1);
  const measureCtx = measureCanvas.getContext('2d');
  measureCtx.font = font;
  const textWidth = Math.ceil(measureCtx.measureText(text).width);
  const padX = 24;
  const canvasWidth = Math.max(canvasHeight, textWidth + padX * 2);

  const canvas = createCanvas(canvasWidth, canvasHeight);
  const ctx = canvas.getContext('2d');
  roundRectPath(ctx, 3, 3, canvasWidth - 6, canvasHeight - 6, 30);
  ctx.fillStyle = 'rgba(6, 9, 16, 0.82)';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = colorCss;
  ctx.stroke();

  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eef2f8';
  ctx.fillText(text, canvasWidth / 2, canvasHeight / 2 + 2);

  const texture = finishTexture(canvas);
  return { texture, aspect: canvasWidth / canvasHeight };
}

/** Small pill badge for line numbers ("1"…"6") and path step labels ("L2"). */
export function makeBadgeTexture(text, colorCss) {
  const canvasHeight = 80;
  const font = '700 42px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
  const measureCanvas = createCanvas(1, 1);
  const measureCtx = measureCanvas.getContext('2d');
  measureCtx.font = font;
  const textWidth = Math.ceil(measureCtx.measureText(text).width);
  const canvasWidth = Math.max(canvasHeight, textWidth + 36);

  const canvas = createCanvas(canvasWidth, canvasHeight);
  const ctx = canvas.getContext('2d');
  roundRectPath(ctx, 4, 4, canvasWidth - 8, canvasHeight - 8, 36);
  ctx.fillStyle = 'rgba(5, 8, 14, 0.9)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = colorCss;
  ctx.stroke();

  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colorCss;
  ctx.fillText(text, canvasWidth / 2, canvasHeight / 2 + 2);

  const texture = finishTexture(canvas);
  return { texture, aspect: canvasWidth / canvasHeight };
}

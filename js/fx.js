// Small moving things on top of everything: flying peas, hearts, sparkles, messages.
// Only transform and opacity are animated, so it stays cheap on a slow tablet.
import { spr, ico } from './sprites.js';

const layer = () => document.getElementById('fx');
const stage = () => document.getElementById('stage');

// centre of any element on screen, in stage coordinates
export function stagePos(el) {
  const s = stage().getBoundingClientRect(), b = el.getBoundingClientRect();
  const k = s.width / 1280;
  return [(b.left + b.width / 2 - s.left) / k, (b.top + b.height / 2 - s.top) / k];
}
// a pointer event in stage coordinates
export function eventPos(ev) {
  const s = stage().getBoundingClientRect();
  const k = s.width / 1280;
  return [(ev.clientX - s.left) / k, (ev.clientY - s.top) / k];
}

function run(el, frames, opts, parent) {
  (parent || layer()).append(el);
  const a = el.animate(frames, { fill: 'forwards', easing: 'ease-in-out', ...opts });
  return new Promise((res) => { a.onfinish = () => { el.remove(); res(); }; a.oncancel = () => { el.remove(); res(); }; });
}

// a sprite flies from one point to another in a little arc
export function fly(id, from, to, o = {}) {
  const { scale = 1, endScale = scale, dur = 700, delay = 0, arc = 70, spin = 0, parent = null, fade = false } = o;
  const el = spr(id, from[0], from[1], scale);
  const dx = to[0] - from[0], dy = to[1] - from[1], e = endScale / scale;
  return run(el, [
    { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - arc}px) scale(${(1 + e) / 2}) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${e}) rotate(${spin}deg)`, opacity: fade ? 0 : 1 },
  ], { duration: dur, delay, fill: 'both' }, parent);
}

// a few sprites scatter from a point and fade
export function burst(id, x, y, n = 5, o = {}) {
  const { spread = 60, scale = 0.6, dur = 900, up = 30, parent = null } = o;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.8, d = spread * (0.5 + Math.random() * 0.6);
    const el = spr(id, x, y, scale * (0.7 + Math.random() * 0.5));
    run(el, [
      { transform: 'translate(0,0) scale(.4)', opacity: 0 },
      { transform: `translate(${Math.cos(a) * d * 0.6}px, ${Math.sin(a) * d * 0.6 - up * 0.6}px) scale(1)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - up}px) scale(.8)`, opacity: 0 },
    ], { duration: dur * (0.8 + Math.random() * 0.4), easing: 'ease-out' }, parent);
  }
}

// one sprite pops up at a point, hangs a moment, fades (poof, splash, ring)
export function puff(id, x, y, o = {}) {
  const { scale = 1, dur = 700, rise = 0, parent = null, from = 0.6, to = 1.15 } = o;
  const el = spr(id, x, y, scale);
  return run(el, [
    { transform: `translateY(0) scale(${from})`, opacity: 0 },
    { transform: `translateY(${-rise * 0.4}px) scale(1)`, opacity: 0.95, offset: 0.3 },
    { transform: `translateY(${-rise}px) scale(${to})`, opacity: 0 },
  ], { duration: dur, easing: 'ease-out' }, parent);
}

// text (with an optional picture) that rises from a point and fades: "+5"
export function floatText(text, x, y, iconId = null, o = {}) {
  const el = document.createElement('div');
  el.className = 'float';
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  if (iconId) el.append(ico(iconId));
  el.append(text);
  return run(el, [
    { transform: 'translate(-50%, -50%) scale(.7)', opacity: 0 },
    { transform: 'translate(-50%, -90%) scale(1)', opacity: 1, offset: 0.2 },
    { transform: 'translate(-50%, -190%) scale(1)', opacity: 0 },
  ], { duration: o.dur || 1500, delay: o.delay || 0, fill: 'both', easing: 'ease-out' }, o.parent);
}

// a message at the top of the screen that goes away by itself
let lastToast = '', lastToastAt = 0;
export function toast(text, iconId = null) {
  const now = Date.now();
  if (text === lastToast && now - lastToastAt < 2500) return;
  lastToast = text; lastToastAt = now;
  const box = document.getElementById('toasts');
  while (box.children.length > 2) box.firstChild.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  if (iconId) el.append(ico(iconId));
  el.append(text);
  box.append(el);
  setTimeout(() => el.remove(), 3700);
}

// the pointing hand of the first steps: shown at a stage position, or hidden with null
let hand = null;
export function pointAt(pos) {
  if (!pos) { if (hand) { hand.remove(); hand = null; } return; }
  if (!hand) { hand = document.createElement('div'); hand.className = 'pointer'; }
  if (!hand.isConnected) document.getElementById('hud').append(hand);
  // the fingertip is near the top left corner of the picture
  hand.style.left = pos[0] - 2 + 'px';
  hand.style.top = pos[1] - 4 + 'px';
}

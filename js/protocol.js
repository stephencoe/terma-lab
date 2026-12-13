// Protocol facts: https://github.com/kumalg/terma-blue-line-hass
export const uuid = prefix => prefix + '-d19e-11e2-9e96-0800200c9a66';
export const ROOM = uuid('d97352b1');
export const ELEMENT = uuid('d97352b2');
export const MODE = uuid('d97352b3');
export const TIMER = uuid('d97352b6');
export const SERVICES = ['d97352b0','d97302c1'].map(uuid).concat('d973f2e0-b19e-11e2-9e96-0800200c9a66','1d14d6ee-fd63-4fa1-bfa4-8f47b42119f0','device_information');
export const hex = bytes => Array.from(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength), b => b.toString(16).padStart(2,'0')).join(' ').toUpperCase();
export function pair(value) {
  if (value.byteLength < 4) throw new Error('Expected four bytes');
  return [value.getUint16(0,true),value.getUint16(2,true)];
}
export function target(value, kind) {
  const [min,max] = kind === 'room' ? [15,30] : [30,60];
  if (!Number.isFinite(value) || value < min || value > max) throw new Error('Target out of range');
  const n = Math.round(value*10);
  return Uint8Array.of(0,0,n&255,n>>8);
}
export function mode(n) { return Uint8Array.of(n,0,0,0); }
export function timer(minutes) {
  if (!Number.isInteger(minutes) || minutes<15 || minutes>180) throw new Error('Timer must be 15–180 minutes');
  const n=minutes*60;
  return Uint8Array.of(n&255,n>>8,n&255,n>>8);
}
export const modes = {0:'Physical off',32:'Remote off',33:'Element manual',17:'Room manual',3:'Room timer',5:'Element timer',9:'Physical timer',1:'On'};

// The parts Tracer can sort complaints into, with the names people see.
export const PARTS = {
  brake_booster: 'Brake booster',
  charging: 'Charging',
  exhaust: 'Exhaust',
  door_seal: 'Door seal',
  infotainment: 'Infotainment',
  suspension: 'Suspension',
  climate: 'Climate',
  battery_12v: '12 V battery',
  steering: 'Steering',
  paint_trim: 'Paint and trim',
};
export const partName = (key) => PARTS[key] || key;
export const partKey = (name) =>
  Object.keys(PARTS).find((k) => PARTS[k].toLowerCase() === String(name || '').trim().toLowerCase()) || 'other';

export type MissionCat = 'school' | 'city' | 'parking' | 'delivery';
export const MISSION_CATS: Record<MissionCat, { name: string; line: string; color: string }> = {
  school: { name: 'Driving School', line: 'Go, stop, steer and park. Ten minutes well spent.', color: '#25c2b0' },
  city: { name: 'City Missions', line: 'Find your way across Suryanagar on time.', color: '#f5a623' },
  parking: { name: 'Parking', line: 'Small spaces, other people\'s paintwork.', color: '#34c3e0' },
  delivery: { name: 'Delivery', line: 'Get it there. In one piece.', color: '#f0318c' },
};
/** Positions are metres along the base road, then metres to the right of its centre. Turns are degrees, left positive. */
export type Spot = [along: number, right: number, turn?: number];
export type Step =
  | { kind: 'speed'; kmh: number; by: number; text: string }
  | { kind: 'stop'; at: Spot; long: number; text: string }
  | { kind: 'gate'; at: Spot; wide: number; text: string }
  | { kind: 'park'; at: Spot; wide: number; long: number; text: string }
  | { kind: 'visit'; node: string; text: string }
  | { kind: 'arrive'; text: string };
export interface Mission {
  id: string; cat: MissionCat; name: string; about: string; goal: string; rules: string; pay: number; xp: number;
  base: [string, string]; start: Spot; steps: Step[]; cones?: Spot[]; cars?: Spot[];
  /** Roads to follow, for missions that cross the map. Times are then worked out from the route. */
  route?: string[]; stars?: [three: number, two: number]; limit?: number; traffic?: boolean;
  /** Cargo ruined at this much damage, out of 100. */
  fragile?: number; weather?: 'clear' | 'downpour' | 'drizzle' | 'mist'; hour?: number;
}
const LOT: [string, string] = ['X1', 'X2'], cone = (a: number, b: number): Spot => [a, b], bayCones = (s: number, o: number): Spot[] => [cone(s - 1.9, o - 2.9), cone(s + 1.9, o - 2.9), cone(s - 1.9, o + 2.9), cone(s + 1.9, o + 2.9)];
const slalom = [70, 96, 122, 148, 174, 200].map((s, i): Step => ({ kind: 'gate', at: [s, i % 2 ? 2.6 : -2.6], wide: 4.4, text: `Through gate ${i + 1} of 6` }));
const RUN = 'Ends when time runs out. Traffic is live.', TOUCH = 'Every touch adds 5 seconds.';

/** A short list on purpose. Each category opens in order; nothing here is needed for free roam. */
export const MISSIONS: Mission[] = [
  { id: 's_go', cat: 'school', name: 'Pulling away', about: 'An empty runway and a patient instructor.', goal: 'Reach 60 km/h, then stop in the marked box.', rules: 'Reach the speed before the first line.', pay: 800, xp: 120, base: LOT, start: [40, -5], steps: [{ kind: 'speed', kmh: 60, by: 260, text: 'Hold Go and reach 60 km/h' }, { kind: 'stop', at: [360, -5], long: 22, text: 'Brake and stop in the box' }], stars: [27, 34], limit: 90 },
  { id: 's_stop', cat: 'school', name: 'Stopping on the mark', about: 'Brakes are easy. Brakes at the right moment are not.', goal: 'Reach 90 km/h, then stop inside a short box.', rules: 'Overshoot the box and you start again.', pay: 900, xp: 140, base: LOT, start: [40, -5], steps: [{ kind: 'speed', kmh: 90, by: 380, text: 'Reach 90 km/h' }, { kind: 'stop', at: [480, -5], long: 12, text: 'Stop inside the short box' }], stars: [32, 40], limit: 100 },
  { id: 's_steer', cat: 'school', name: 'Six gates', about: 'Left, right, left, right. Taps, not long presses.', goal: 'Drive through all six gates, then stop in the box.', rules: 'A cone or a missed gate adds 5 seconds.', pay: 1000, xp: 160, base: LOT, start: [30, 0], steps: [...slalom, { kind: 'stop', at: [250, 0], long: 18, text: 'Stop in the box' }], cones: [70, 96, 122, 148, 174, 200].flatMap((s, i): Spot[] => { const o = i % 2 ? 2.6 : -2.6; return [cone(s, o - 2.2), cone(s, o + 2.2)]; }), stars: [32, 45], limit: 120 },
  { id: 's_uturn', cat: 'school', name: 'Turning round', about: 'One street, one lock of the wheel, no reversing.', goal: 'Turn round between the cones and stop in the box facing back.', rules: 'A cone adds 5 seconds. Slow down first, then hold the button.', pay: 1050, xp: 170, base: LOT, start: [285, -5.4], steps: [{ kind: 'park', at: [306, 5, 180], wide: 4.4, long: 9, text: 'Turn round and stop in the box' }], cones: [300, 308, 316, 324].flatMap((s): Spot[] => [cone(s, -8.4), cone(s, 8.4)]), stars: [18, 32], limit: 120 },
  { id: 's_park', cat: 'school', name: 'First bay', about: 'A wide bay and four soft cones.', goal: 'Drive nose first into the marked bay and stop.', rules: TOUCH + ' Stay inside the lines for a second.', pay: 1100, xp: 180, base: LOT, start: [80, 3.5], steps: [{ kind: 'park', at: [115, -7, 90], wide: 3.6, long: 6, text: 'Park nose first in the bay' }], cones: bayCones(115, -7), stars: [22, 40], limit: 150 },
  { id: 's_back', cat: 'school', name: 'Looking over your shoulder', about: 'The same wide bay, backwards.', goal: 'Reverse into the marked bay and stop.', rules: TOUCH + ' The nose must point out.', pay: 1250, xp: 200, base: LOT, start: [155, 3.5], steps: [{ kind: 'park', at: [185, -7, -90], wide: 3.6, long: 6, text: 'Reverse into the bay' }], cones: bayCones(185, -7), stars: [32, 55], limit: 180 },

  { id: 'c_office', cat: 'city', name: 'Late for the office', about: 'Eight blocks, nine minutes of excuses, one parking spot.', goal: 'Drive to the office block and stop at the marker.', rules: RUN, pay: 1800, xp: 260, base: ['g01', 'g11'], start: [30, -3.4], route: ['g01', 'g11', 'g21', 'g22', 'g32', 'g33', 'g43'], steps: [{ kind: 'arrive', text: 'Drive to the office' }], traffic: true, hour: 8.6 },
  { id: 'c_paper', cat: 'city', name: 'Newspaper round', about: 'Four corners before the city wakes up.', goal: 'Pass all four checkpoints in order, then stop at the depot.', rules: RUN, pay: 2300, xp: 320, base: ['g05', 'g15'], start: [30, -3.4], route: ['g05', 'g15', 'g14', 'g24', 'g34', 'g33', 'g32', 'g42', 'g41', 'g40'], steps: [{ kind: 'visit', node: 'g14', text: 'First drop' }, { kind: 'visit', node: 'g34', text: 'Second drop' }, { kind: 'visit', node: 'g32', text: 'Third drop' }, { kind: 'visit', node: 'g41', text: 'Fourth drop' }, { kind: 'arrive', text: 'Finish at the depot' }], traffic: true, hour: 5.9 },
  { id: 'c_rain', cat: 'city', name: 'Monsoon commute', about: 'Everybody forgot how to drive. It rained.', goal: 'Cross the city in a downpour and stop at the station.', rules: RUN + ' Braking takes longer in the wet.', pay: 2900, xp: 400, base: ['g50', 'g51'], start: [30, -3.4], route: ['g50', 'g51', 'g52', 'g42', 'g32', 'g31', 'g21', 'g11', 'g12', 'g02', 'g03'], steps: [{ kind: 'visit', node: 'g42', text: 'Past the clock tower' }, { kind: 'visit', node: 'g21', text: 'Past the old market' }, { kind: 'arrive', text: 'Stop at the station' }], traffic: true, weather: 'downpour', hour: 18.2 },

  { id: 'p_nose', cat: 'parking', name: 'Between two cars', about: 'The neighbours are already in.', goal: 'Park nose first between the two cars.', rules: TOUCH, pay: 1500, xp: 220, base: LOT, start: [560, 3.5], steps: [{ kind: 'park', at: [596, -7, 90], wide: 3.1, long: 5.8, text: 'Park nose first' }], cars: [[592.9, -7, 90], [599.1, -7, 90]], stars: [24, 42], limit: 150 },
  { id: 'p_back', cat: 'parking', name: 'Backing in', about: 'Drive past it, then let the back of the car lead.', goal: 'Reverse into the bay between the two cars.', rules: TOUCH + ' The nose must point out.', pay: 1900, xp: 280, base: LOT, start: [660, 3.5], steps: [{ kind: 'park', at: [690, -7, -90], wide: 3.1, long: 5.8, text: 'Reverse into the bay' }], cars: [[686.9, -7, 90], [693.1, -7, -90]], stars: [32, 55], limit: 180 },
  { id: 'p_cones', cat: 'parking', name: 'Cone garden', about: 'Somebody has been generous with the cones.', goal: 'Thread the three gaps, then park in the bay behind them.', rules: 'A cone or a missed gap adds 5 seconds.', pay: 2100, xp: 310, base: LOT, start: [745, 0], steps: [[765, 2.6], [787, -2.6], [809, 2.6]].map((g, i): Step => ({ kind: 'gate', at: [g[0], g[1]], wide: 3.4, text: `Through gap ${i + 1} of 3` })).concat({ kind: 'park', at: [846, -7, 90], wide: 3.2, long: 5.8, text: 'Park nose first in the bay' }), cones: [...[[765, 2.6], [787, -2.6], [809, 2.6]].flatMap((g): Spot[] => [cone(g[0], g[1] - 1.75), cone(g[0], g[1] + 1.75)]), ...bayCones(846, -7)], stars: [40, 62], limit: 180 },
  { id: 'p_kerb', cat: 'parking', name: 'Kerbside', about: 'A real street, a real gap, a small audience.', goal: 'Reverse into the gap beside the kerb.', rules: TOUCH, pay: 2500, xp: 360, base: ['g11', 'g21'], start: [62, -3.2], steps: [{ kind: 'park', at: [100, -5.6, 0], wide: 2.8, long: 7.6, text: 'Park beside the kerb' }], cars: [[92.6, -5.75, 0], [108.2, -5.75, 0]], stars: [38, 65], limit: 200 },

  { id: 'd_chai', cat: 'delivery', name: 'Forty cups of chai', about: 'Hot, full, and very loosely stacked.', goal: 'Deliver the chai to the office and stop at the marker.', rules: 'Bumps and crashes spill it. ' + RUN, pay: 2400, xp: 340, base: ['g35', 'g34'], start: [30, -3.4], route: ['g35', 'g34', 'g24', 'g14', 'g13', 'g12', 'g11'], steps: [{ kind: 'arrive', text: 'Deliver the chai' }], traffic: true, fragile: 60, hour: 10.5 },
  { id: 'd_glass', cat: 'delivery', name: 'Shop windows', about: 'Six panes of glass for a warehouse in Lohapur.', goal: 'Take the glass to the industrial estate.', rules: 'One bad crash ruins it. ' + RUN, pay: 3600, xp: 480, base: ['g10', 'g20'], start: [30, -3.4], route: ['g10', 'g20', 'I4', 'I5', 'I3'], steps: [{ kind: 'visit', node: 'I4', text: 'North to Lohapur' }, { kind: 'arrive', text: 'Unload at the warehouse' }], traffic: true, fragile: 40, hour: 14 },
  { id: 'd_ghat', cat: 'delivery', name: 'Medicine for the hills', about: 'The clinic in the Ghats is waiting, and so are seven bends.', goal: 'Carry the medicine up to the hill station.', rules: 'Mountain road, no rails in places. ' + RUN, pay: 4800, xp: 620, base: ['J', 'H'], start: [40, -2.3], route: ['J', 'H'], steps: [{ kind: 'arrive', text: 'Reach the hill station' }], traffic: true, fragile: 55, weather: 'mist', hour: 16 },
];
export const mission = (id: string) => MISSIONS.find(m => m.id === id)!;
/** Each category opens one at a time. */
export const missionOpen = (id: string, done: Record<string, number>) => { const m = mission(id), l = MISSIONS.filter(q => q.cat === m.cat), i = l.indexOf(m); return i === 0 || !!done[id] || !!done[l[i - 1].id]; };
/** First pass pays in full, each new star pays a bonus, repeats pay a third. Damaged cargo pays less. */
export function missionReward(m: Mission, stars: number, before: number, damage: number) { const base = before ? 0.33 : 1, bonus = Math.max(0, stars - before) * 0.2, whole = 1 - Math.min(damage, 100) / 200; return { credits: Math.round((m.pay * (base + bonus) * whole) / 50) * 50, xp: Math.round(m.xp * (base + bonus)) }; }

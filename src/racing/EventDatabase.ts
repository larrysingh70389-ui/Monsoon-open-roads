export type EventType = 'street' | 'circuit' | 'drag' | 'drift' | 'offroad' | 'cross' | 'trial' | 'pursuit' | 'meet';
export const EVENT_TYPES: Record<EventType, { name: string; rule: string; color: string }> = {
  street: { name: 'Street race', rule: 'First to the finish.', color: '#f0318c' },
  circuit: { name: 'Circuit', rule: 'Closed roads, set number of laps.', color: '#f5a623' },
  drag: { name: 'Drag race', rule: 'Straight line. Launch and shift.', color: '#ff5a36' },
  drift: { name: 'Drift challenge', rule: 'Score by sliding. Beat the target before the finish.', color: '#b07cff' },
  offroad: { name: 'Off-road race', rule: 'Dirt trails against rivals.', color: '#c98a4b' },
  cross: { name: 'Cross-country', rule: 'No road. Hit every gate before time runs out.', color: '#8bc34a' },
  trial: { name: 'Time trial', rule: 'You against the clock for bronze, silver or gold.', color: '#34c3e0' },
  pursuit: { name: 'Pursuit', rule: 'Reach the safehouse. Get boxed in for three seconds and it is over.', color: '#4f7cff' },
  meet: { name: 'Car meet', rule: 'Park up, look around, swap cars.', color: '#19d3a5' },
};
export interface RaceEvent { id: string; name: string; type: EventType; nodes: string[]; laps: number; rivals: number; level: number; pay: number; target?: number; free?: [number, number][]; about: string }
const E = (id: string, name: string, type: EventType, nodes: string, level: number, pay: number, about: string, o: Partial<RaceEvent> = {}): RaceEvent => ({ id, name, type, nodes: nodes.split(' '), laps: 1, rivals: ['street', 'circuit', 'offroad'].includes(type) ? 5 : type === 'drag' ? 1 : type === 'pursuit' ? 3 : 0, level, pay, about, ...o });
const loop = (s: string) => { const a = s.split(' '); return [...a, a[0]].join(' '); };

export const EVENTS: RaceEvent[] = [
  E('bazaar', 'Bazaar Sprint', 'street', 'g01 g11 g12 g22 g23 g33 g43 g44 g54', 1, 3200, 'Eight blocks of shutters and signals, corner to corner across Suryanagar.'),
  E('rajpath', 'Rajpath Circuit', 'circuit', loop('g10 g20 g30 g40 g41 g42 g32 g22 g21 g11'), 1, 4200, 'Two laps of the closed city centre.', { laps: 2 }),
  E('strip', 'Lohapur Strip', 'drag', 'X1 X2', 1, 2400, 'A straight kilometre of sticky tarmac.'),
  E('sagar', 'Sagar Highway Run', 'trial', 'C2 C3', 1, 2600, 'Flat out beside the sea.'),
  E('teagarden', 'Tea Garden Drift', 'drift', 'H J', 2, 3400, 'Downhill sweepers between the tea terraces.', { target: 5200 }),
  E('forest', 'Forest Trail Rally', 'offroad', 'N1 D2 W', 2, 4200, 'Roots, ruts and a fast finish on the plains.'),
  E('oldghat', 'Old Ghat Hillclimb', 'street', 'C3 H', 3, 5600, 'Seven hairpins from sea level to the hill station.'),
  E('paddy', 'Paddy Field Dash', 'cross', 'J S2', 2, 3400, 'Straight across the fields. Mind the bunds.', { free: [[330, 1010], [560, 1240], [720, 1440], [1010, 1500], [1220, 1420], [1380, 1240], [1660, 1180], [1900, 1230]] }),
  E('expressway', 'Varsha Express', 'street', 'C2 W E', 4, 7200, 'Tunnels under the Ghats, then over the city on the flyover.'),
  E('bullock', 'Bullock Track Raid', 'offroad', loop('S2 D1 S3'), 4, 6400, 'A full loop of the southern dirt.'),
  E('ridge', 'Ridge Road Trial', 'trial', 'H V N1', 4, 5200, 'The whole spine of the mountains against the clock.'),
  E('escape', 'Midnight Courier', 'pursuit', 'g23 g33 g32 g42 g52 g51 E E2 I5 I4', 3, 6000, 'Private security wants the package back. Get to Lohapur.'),
  E('hairpins', 'Hairpin Kings', 'drift', 'H C3', 5, 6200, 'The old ghat, downhill, sideways.', { target: 11000 }),
  E('ring', 'Outer Ring Grand Prix', 'circuit', loop('E S3 S2 g25 g35 g45 g44 g54 g53'), 5, 9000, 'One long lap: ring road, temple road and back through town.'),
  E('monsoonrun', 'Monsoon Run', 'pursuit', 'C4 C3 C2 C1', 6, 9000, 'The length of the coast with three cars on your bumper.'),
  E('dunes', 'Creek to Lighthouse', 'cross', 'C3 C2', 5, 6000, 'Beach, scrub and coconut groves.', { free: [[-2330, 1200], [-2360, 980], [-2420, 760], [-2380, 540], [-2330, 330], [-2420, 120], [-2500, -40]] }),
  E('indiacup', 'The Long Rain', 'street', 'C1 N1 I1 I2 I4 g20 g21 g22 g23 g24 g25 S2 J', 8, 18000, 'Coast to mountains to city to paddy. The one everyone remembers.'),
  E('dragfinal', 'Strip Finals', 'drag', 'X2 X1', 6, 8000, 'Same strip, faster company.'),
  E('meet_v', 'Viewpoint Meet', 'meet', 'V', 1, 800, 'Chai, clouds and somebody else\'s hypercar.'),
  E('meet_f', 'Festival Meet', 'meet', 'W', 1, 800, 'The paddock behind the main stage.'),
];
export const event = (id: string) => EVENTS.find(e => e.id === id)!;

export interface Championship { id: string; name: string; level: number; events: string[]; pay: number; about: string }
export const CHAMPIONSHIPS: Championship[] = [
  { id: 'rookie', name: 'First Rains Cup', level: 1, events: ['bazaar', 'rajpath', 'strip'], pay: 9000, about: 'City roads and one straight line.' },
  { id: 'terrain', name: 'Mitti Trophy', level: 4, events: ['forest', 'oldghat', 'bullock'], pay: 20000, about: 'Mud, hairpins, more mud.' },
  { id: 'grand', name: 'Varsha Grand Championship', level: 7, events: ['expressway', 'ring', 'indiacup'], pay: 60000, about: 'The three longest races in the region.' },
];
export const POINTS = [10, 7, 5, 3, 2, 1];

/** Speed cameras: road, fraction along it, and km/h for one, two and three stars. */
export const TRAPS: { id: string; name: string; a: string; b: string; f: number; s: [number, number, number] }[] = [
  { id: 't_sea', name: 'Sagar Mile', a: 'C2', b: 'C3', f: 0.42, s: [150, 200, 250] }, { id: 't_tunnel', name: 'Tunnel Blast', a: 'C2', b: 'W', f: 0.52, s: [170, 230, 300] }, { id: 't_fly', name: 'Flyover', a: 'W', b: 'E', f: 0.5, s: [160, 220, 290] },
  { id: 't_ring', name: 'Outer Ring', a: 'E', b: 'S3', f: 0.35, s: [160, 220, 280] }, { id: 't_strip', name: 'Strip End', a: 'X1', b: 'X2', f: 0.85, s: [170, 230, 300] }, { id: 't_paddy', name: 'Paddy Road', a: 'J', b: 'S2', f: 0.4, s: [130, 175, 220] }, { id: 't_forest', name: 'Forest Floor', a: 'D2', b: 'W', f: 0.7, s: [90, 120, 150] }, { id: 't_pass', name: 'Southern Pass', a: 'S1', b: 'C4', f: 0.75, s: [140, 185, 230] },
];
export const LANDMARKS: { id: string; name: string; x: number; z: number }[] = [
  { id: 'l_light', name: 'Velora Lighthouse', x: -2510, z: -160 }, { id: 'l_view', name: 'Cloud Point', x: -1180, z: -380 }, { id: 'l_hill', name: 'Meghgaon Hill Station', x: -1120, z: 330 }, { id: 'l_fest', name: 'Festival Ground', x: 1080, z: 130 }, { id: 'l_roundabout', name: 'Sangam Circle', x: 1600, z: 100 }, { id: 'l_strip', name: 'Lohapur Strip', x: 1500, z: -2570 }, { id: 'l_lake', name: 'Neel Talao', x: 850, z: 2090 }, { id: 'l_north', name: 'North Creek Bridge', x: -2300, z: -1750 }, { id: 'l_south', name: 'South Creek Bridge', x: -2330, z: 1650 }, { id: 'l_dhanvari', name: 'Dhanvari Circle', x: 80, z: 900 },
];

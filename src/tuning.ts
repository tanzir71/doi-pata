// Every number Doi Pata uses. Change it here, never in the logic. Balanced with a bot, never played by a person.
// Money is in taka. Prices were set beside real ones from 2025-26, see handover/research/notes.md. Estimates are marked in handover/open-gaps.md.
export const DAY = { hourS: 50, perMonth: 8, dawn: 5, sellFrom: 6, latest: 21, home: 17 };   // one game hour of selling is 50 s. A month is eight days you play, two a week. The night is its own scene with its own clock
export const START = { money: 2400, marks: 3, name: 1.6, elsewhere: 1.0, shoulders: 100, beej: .8 };
// What the month asks: room rent, money home, the chula loan. It climbs fast at first, slowly after, and from month 8 by late more each month, so every run ends.
// After paying, half of what is over homeAbove goes home too. Savings never pile up into a run that cannot end. The milk account comes on top of it, see MILK
export const DUES = { base: 5600, climb: 1.2, knee: 2.6, keep: 800, homeAbove: 9000, homeShare: .5, late: 800, lateFrom: 8, at: (m:number) => Math.round((DUES.base * (1 + DUES.climb * Math.log(1 + m / DUES.knee)) + DUES.late * Math.max(0, m - DUES.lateFrom)) / 100) * 100 };
// Milk on account from the gowala, paid at the month's end with the dues. Three short months and he stops coming: the run is over
export const MILK = { price: 60, supply: [40, 70] as [number,number], step: 10, maxNight: 120, creditCap: 60000, season: { winter: .92, spring: 1, summer: 1.12, monsoon: 1.04 }, ramadan: 1.15, watered: .85 };
export const COST = { sugarKg: 140, sugarPerL: .15, woodPerL: 5, pots: { cup: 8, sora: 14, hari: 30 }, potSwing: [.9, 1.15] as [number,number], beejBuy: 120 };
// Recipes. reduce: share of the milk left when it is taken off the fire, the good window. yieldPerL: sora a litre makes at the middle of that window. price: what a hawker asks for a sora; a hari is HARI times, a cup CUP times
export const KIND = {
  shada: { reduce: [.62, .7], yieldPerL: .78, price: 190, sugar: true, colour: 0 },
  lal:   { reduce: [.55, .63], yieldPerL: .69, price: 220, sugar: true, colour: 1 },
  tok:   { reduce: [.78, .86], yieldPerL: .95, price: 110, sugar: false, colour: 0 },
};
export const SIZE = { cup: { sora: .22, price: .2 }, sora: { sora: 1, price: 1 }, hari: { sora: 1.8, price: 1.7 } };   // how much a pot holds, and its price, against a sora
export const BOARD = [.85, .92, 1, 1.12, 1.25, 1.4];   // the price slate, per kind: chalk marks
export const PRICE = { floor: .9, spread: .45, reasonCap: .45, cheapPull: .5, gougeFrom: 1.2, regularOk: 1.1 };
export const REASON = { rain: .2, festival: .25, travel: .15, lastFew: .1, oldBeej: .12, firm: .1, alone: .15 };   // why people accept a higher price. They add up, to a cap
export const NAME = { max: 5, firm: .014, set: .005, soft: -.02, runny: -.05, sour: -.01, leaked: -.04, walked: -.01, away: .97, pull: (n:number) => .64 + .15 * n };
// Overnight. Temperatures in °C. A pot sets best between ideal[0] and ideal[1]; the beej dies over kill; under slow it barely sets
export const SET = { night: { winter: 14, spring: 22, summer: 29, monsoon: 27 }, room: 8, wrap: [-2, 2, 6, 10], wrapNames: ['Uncovered, window open', 'Bamboo dome', 'Dome and a sack', 'Dome and two sacks'], fog: -3, rain: -1, ideal: [31, 38], hot: 41, beejIdeal: [40, 46], kill: 52, slow: 34, crack: .025, crackCheap: .06 };
// Souring through the day: a pot stays sweet for keepH hours at 25 °C, half as long at 35 °C. Turning sells at turn x the price, sour only as tok
export const SOUR = { keepH: 9, heatHalf: 10, turn: .7, ice: .5, shade: .8, dayTemp: { winter: 21, spring: 28, summer: 34, monsoon: 30 } };
// The karai. Seconds and litres. One karai at a time takes about two and a half minutes for 40 litres
export const KARAI = { litres: [20, 60], perChula: 60, heat: [.55, 1, 1.45], reducePerS: .0055, rise: { every: [9, 16], hold: 1.6, ready: 1.1 }, skin: { every: [14, 24], hold: 2.2 }, catch: { afterS: 16, hold: 1.8 }, boilOver: .03, scorch: .12,
  colour: { perS: .045, hold: 2.4 }, cool: { from: 92, perS: 1.6, fan: 3.0, window: [40, 46] }, pour: { perPotS: .25, topUp: 1.6 }, sugarHold: 3.0 };
// The bhar: two trays on a pole. sway in radians, limit: a pot jumps out. imbalance: extra sway for each sora more on one side
export const BHAR = { setDownS: 4, pickUpS: 3, cap: 24, perSide: 12, kg: .75, mps: 2.8, lean: 3.6, steady: .6, limit: .55, k: 9, damp: 2.2, steadyDamp: 6.6, turn: .35, accel: .06, bump: { pothole: .34, breaker: .42, jostle: .22 }, imbalance: .018, cleanBelow: .18 };
export const MOVE = { rickshaw: { base: 30, per100m: 9, mps: 7.5 }, van: { day: 350, mps: 6, cap: 72 }, transfer: { cng: 220, bus: 120, vanHire: 600 } };
export const SHOULDERS = { hour: 3.5, metre: .05, perKg: .012, cha: 12, chaCost: 10, chaMax: 3, rest: 100, tired: 30 };
export const SERVE = { handS: 1.2, tieS: 3.4, tie: [{ ready: .9, hold: 1.2 }, { ready: .8, hold: 1.1 }, { ready: .7, hold: 1.0 }], tasteShare: .05, tasteLift: .15, patienceS: [22, 50] };
export const TIP = { share: .06, streakStep: .05, streakCap: 3, streakDrop: .5 };
export const UPGRADES = {
  sacks: { cost: 450, does: 'Two more jute sacks. Winter nights stay warm enough to set' }, umbrella: { cost: 600, does: 'A big umbrella. The sun stays off the pots and rain keeps buyers' },
  lactometer: { cost: 350, does: 'A milk float. Watered milk shows before you cook it' }, chula: { cost: 3200, does: 'A second chula. Two karai at once' }, icebox: { cost: 1800, does: 'A tin box with ice. Doi stays sweet twice as long' },
  bell: { cost: 250, does: 'A hawker\'s bell. People hear you a street away' }, potter: { cost: 1500, does: 'A deal with a potter at Mohishaban. Pots a fifth cheaper and they rarely crack' }, van: { cost: 14500, does: 'Your own pedal van. Three bhars\' worth, but roads only' },
  shop: { cost: 22000, does: 'A counter at Nawabbari Road. Your own spot: customers come to you, no carrying' },
};
export const HELPER = { wage: 300, tieFree: true };
export const LIMITS = { perfectS: .34, windowS: .9, patienceS: [20, 60], warnS: 3, rateMax: 30 };   // hard floors, whatever the day brings
export const MEMORY = { types: 2, districts: 3, big: 4 };
export const HEAT = { at: (n:number) => Math.min(4.0, 1 + .68 * Math.log(1 + n / 5)), breatherEvery: 5 };   // n is the day number, from 0
export const SAVE = { key: 'doi-pata', everyS: 20, keepRuns: 50, version: 1 };
// Fifteen districts. crowd: buyers an hour who would stop for a doi seller with a fair name, for 6-9, 9-12, 12-15, 15-18, 18-21.
// taste: shada, lal, tok. size: cup, sora, hari. purse: how high a price they accept. sellers: others selling doi nearby. who: the people you see. travel: share who want it tied for a journey
export const DISTRICT:Record<string,{crowd:number[],taste:number[],size:number[],purse:number,sellers:number,travel:number,who:string[]}> = {
  satmatha:      { crowd: [6, 10, 9, 9, 7], taste: [.35, .5, .15], size: [.25, .6, .15], purse: 1.05, sellers: 3, travel: .2, who: ['office_man', 'student_boy', 'aunty', 'traveler', 'uncle'] },
  nawabbari:     { crowd: [5, 8, 7, 8, 6], taste: [.3, .6, .1], size: [.1, .6, .3], purse: 1.15, sellers: 4, travel: .25, who: ['aunty', 'uncle', 'traveler', 'office_woman', 'grandma'] },
  fatehali:      { crowd: [9, 10, 6, 5, 3], taste: [.4, .4, .2], size: [.15, .55, .3], purse: .95, sellers: 2, travel: 0, who: ['aunty', 'farmer', 'uncle', 'grandma', 'hotel_cook'] },
  rajabazar:     { crowd: [8, 9, 5, 4, 2], taste: [.35, .3, .35], size: [.1, .5, .4], purse: .9, sellers: 2, travel: 0, who: ['farmer', 'hotel_cook', 'puller', 'uncle', 'potter'] },
  station:       { crowd: [7, 6, 7, 8, 8], taste: [.3, .55, .15], size: [.3, .55, .15], purse: 1.0, sellers: 2, travel: .55, who: ['traveler', 'traveler', 'office_man', 'aunty', 'student_girl'] },
  jaleshwaritola:{ crowd: [3, 6, 8, 9, 9], taste: [.35, .55, .1], size: [.3, .55, .15], purse: 1.2, sellers: 2, travel: .1, who: ['office_woman', 'student_girl', 'office_man', 'aunty', 'uncle'] },
  sutrapur:      { crowd: [6, 5, 4, 5, 3], taste: [.4, .4, .2], size: [.2, .55, .25], purse: .95, sellers: 1, travel: 0, who: ['aunty', 'grandma', 'uncle', 'student_boy', 'farmer'] },
  thanthania:    { crowd: [6, 8, 9, 10, 9], taste: [.25, .55, .2], size: [.2, .65, .15], purse: 1.0, sellers: 3, travel: .5, who: ['traveler', 'puller', 'hotel_cook', 'traveler', 'office_man'] },
  charmatha:     { crowd: [7, 8, 8, 9, 10], taste: [.25, .6, .15], size: [.2, .65, .15], purse: 1.0, sellers: 3, travel: .6, who: ['traveler', 'traveler', 'office_man', 'puller', 'aunty'] },
  tinmatha:      { crowd: [5, 8, 8, 8, 6], taste: [.3, .6, .1], size: [.1, .6, .3], purse: 1.05, sellers: 5, travel: .45, who: ['traveler', 'office_man', 'aunty', 'traveler', 'uncle'] },
  college:       { crowd: [3, 10, 11, 5, 1], taste: [.4, .45, .15], size: [.7, .25, .05], purse: .85, sellers: 1, travel: 0, who: ['student_boy', 'student_girl', 'student_boy', 'office_man', 'student_girl'] },
  kalitola:      { crowd: [6, 7, 5, 6, 4], taste: [.4, .45, .15], size: [.2, .55, .25], purse: .95, sellers: 1, travel: 0, who: ['aunty', 'student_girl', 'uncle', 'grandma', 'puller'] },
  uposhohor:     { crowd: [5, 7, 6, 8, 6], taste: [.35, .55, .1], size: [.15, .55, .3], purse: 1.1, sellers: 1, travel: 0, who: ['aunty', 'office_woman', 'uncle', 'student_boy', 'grandma'] },
  chelopara:     { crowd: [6, 6, 4, 4, 3], taste: [.4, .4, .2], size: [.2, .55, .25], purse: .95, sellers: 1, travel: 0, who: ['grandma', 'aunty', 'farmer', 'uncle', 'puller'] },
  malotinagar:   { crowd: [5, 5, 4, 5, 3], taste: [.4, .4, .2], size: [.2, .55, .25], purse: .9, sellers: 0, travel: 0, who: ['aunty', 'farmer', 'grandma', 'uncle', 'student_boy'] },
};
export const DEMAND = 1.45;   // one knob for how many people want doi at all. Bogura eats a lot of it
export const SUBSTITUTE = .6;   // offered another kind of the same size, this share take it
export const BLOCKS = [[6, 9], [9, 12], [12, 15], [15, 18], [18, 21]]; export const blockOf = (h:number) => BLOCKS.findIndex(([a, b]) => h >= a && h < b);
export const SEASON:Record<string,{crowd:number[],taste:number[],sky:Record<string,number>,weddings:number}> = {   // one a month, in this order, starting where the player chose. Ramadan comes as its own month, see RAMADAN
  winter:  { crowd: [1.1, 1.25, 1.2, 1.1, .9], taste: [1, 1.15, .8], sky: { clear: 6, fog: 4 }, weddings: 1.6 },
  spring:  { crowd: [1, 1.1, 1, 1.05, 1], taste: [1, 1.05, 1], sky: { clear: 7, hot: 2, storm: 1 }, weddings: 1.2 },
  summer:  { crowd: [1.15, .95, .7, .9, 1.1], taste: [1, .85, 1.5], sky: { clear: 4, hot: 5, storm: 2 }, weddings: .6 },
  monsoon: { crowd: [1, .95, .9, .95, .85], taste: [1, .95, 1.2], sky: { clear: 3, drizzle: 3, rain: 5 }, weddings: .5 },
};
export const SEASONS:string[] = ['winter', 'spring', 'summer', 'monsoon'];
// Ramadan: a month of its own every twelfth month, a month earlier each game year, as it moves through the real calendar. Days are quiet, afternoons want tok doi for iftar, and it ends with Eid morning
export const RAMADAN = { every: 12, first: 7, crowd: [.5, .45, .6, 2.1, .3], taste: [.7, .6, 3.2] };
export const WALK={stepS:1/60,maxFrameS:.12,responseHz:3.84,turnRadS:4.4,halfM:.8,radiusM:.4,warningM:12,bumpM:.82,stepM:1.65,viewM:16,sellViewM:13,leanM:7,camHz:3.8,shadowM:28,hudS:.1,tagS:1.5}
export const TRADE={approachS:2,readS:1,doubtS:5,leaveS:2,eatS:8,resumeS:3,firstPots:23,queueCap:5}

export const NIGHT={startMin:1210,minutesPerS:2.4,idealC:34,viewM:7.4}
export const STREET={trainS:115,busyTrainS:94,firstTrainS:47,passS:40,closedS:22,bellS:20,gateRadiusM:8,petDelayS:6,dogS:1.8,crowS:4,roundS:10,gustS:55,gustRad:.2,skipS:5}
export const CITY={carsDay:20,carsLate:8,trafficRadiusM:70,spawnM:40,spawnTry:50,slowM:4,turnRadS:1.6,blendH:.5,warningS:3,lightHz:3,walkerRadiusM:38,walkerMps:1.12,peopleMin:70,peopleMax:165,busyPeople:240,viewPhoneM:15}
export const FLEET:[string,number,number][]=[['rickshaw',3.4,1.4],['rickshaw_blue',3.8,1.4],['cng',6.4,1.7],['rickshaw_blue',3.2,1.4],['motorbike',7,1],['rickshaw',3.6,1.4],['bus_green',7.5,4.8],['rickshaw',3.8,1.4],['truck',7.4,4.2],['rickshaw_blue',3.9,1.4],['easy_bike',6.2,1.8],['leguna',7,2.6]]
export const AUDIO={beats:512,beatS:[.48,.35,.275,.42],fadeS:.8}
export const INPUT={deadZone:.18,slowFactor:.65}


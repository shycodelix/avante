// Kanda's traversable block. Metres, +Z toward the entrance. No renderer,
// random stream, asset catalog or wall clock participates in simulation.
export const machine = {x:0, z:-4.6, width:1.54, depth:.92, height:2.18};
export const drinks = ["Yuzu soda", "Roasted tea"];
export const greeting = "Evening! There's a dry spot under the lanterns.";
export const bench = {x:-2.25,z:1.5};
export const street = [
  ["wall-west",-3.6,0,.2,17], ["wall-east",3.6,0,.2,17],
  ["wall-north",0,-8.1,7.4,.2], ["wall-south",0,8.1,7.4,.2],
  ["vending",machine.x,machine.z,machine.width,machine.depth],
  ["bench",bench.x,bench.z,.76,2.4],
  ["counter",2.94,-.8,1.12,3.4],
];

export function available(s) {
  if (s.phase === "held") return ["inspect"];
  if (s.phase === "inspect") return ["open"];
  if (!s.near) return [];
  if (s.phase === "ready") return ["collect"];
  return s.phase === "idle" ? ["yuzu","tea"] : [];
}

export function vendingTick(s, {x,z}, action) {
  s.near = Math.abs(x-machine.x) < 1.05 && z >= machine.z+machine.depth/2 && z < machine.z+2.1;
  // West face at x=2.38, minus the 0.28 m player radius. Stay clear of both ends.
  const atCounter = s.phase === "idle" && x >= 1.38 && x <= 2.100001 && z >= -1.6 && z <= 0;
  if (atCounter && !s.greeted) {
    s.greeted = true;
    s.greetingTicks = 180;
  } else {
    s.greetingTicks = atCounter && s.greetingTicks > 0 ? s.greetingTicks - 1 : 0;
  }
  if (s.phase === "dispense" && --s.wait === 0) s.phase = "ready";
  if (!available(s).includes(action)) return false;
  if (action === "yuzu" || action === "tea") {
    s.drink = drinks[Number(action==="tea")];
    s.phase = "dispense";
    s.wait = 42;
  } else if (action === "collect") {
    s.can = {drink:s.drink, open:false};
    s.phase = "held";
  } else if (action === "inspect") s.phase = "inspect";
  else {
    s.can.open = true;
    s.phase = "opened";
  }
  return true;
}

// Bind to the host's 60 Hz Avante room step, distinct from SDK vehicle physics.
export function createRainBlock({ROOM_STEP, box, createRoom, stepRoom}) {
  if (ROOM_STEP !== 1/60) throw Error("Kanda requires the 60 Hz room step");
  const boxes = street.map(([id,x,z,w,d])=>box([x-w/2,0,z-d/2],[x+w/2,3,z+d/2],id));
  const room = createRoom({boxes});
  room.player.z = 4;
  const state = {phase:"idle", near:false, greeted:false, wait:0, can:null};
  let distance = 0;
  function step({forward=0,right=0,turn=0,look=0,action}={}) {
    const p = room.player;
    const {x,z} = p;
    const scale = 1/Math.max(1,Math.hypot(forward,right));
    stepRoom(room,{move:{x:right*scale,z:forward*scale},turn,look},ROOM_STEP);
    distance += Math.hypot(p.x-x,p.z-z);
    const foot = distance >= .72;
    if (foot) distance -= .72;
    const accepted = vendingTick(state,p,action);
    return {foot, accepted};
  }
  return {room,state,step};
}

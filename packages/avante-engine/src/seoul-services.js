// South arcade, in metres. Service walls extend inward to meet the room
// solver's minimum thickness. The through sidewalk stays clear at z = 210.
import { createFirstBlock } from "./seoul-first-block.js";
import { slotValue } from "./room-session.js";

const ids = ["store", "cafe", "kiosk"];
const prices = { yuzu: 1500, barley: 1200, toast: 3000 };
const hourOK = h => Number.isInteger(h) && h >= 0 && h < 24;
const initial = () => ({ receipts: [], item: null, inspected: false, destination: null });
export function readWallet(value) {
  if (!value || !Array.isArray(value.receipts) || value.receipts.length > 10) return null;
  let balance = 12000;
  const receipts = [];
  for (const r of value.receipts) {
    if (!r || typeof r.item !== "string" || !Object.hasOwn(prices, r.item) ||
        r.id !== receipts.length + 1 || r.cost !== prices[r.item]) return null;
    balance -= r.cost;
    receipts.push({ id: r.id, item: r.item, cost: r.cost });
  }
  const { item, inspected, destination } = value;
  if (balance < 0 || typeof inspected !== "boolean" || (item === null ? inspected : !item || item !== receipts.at(-1)?.item) ||
      ![null,"store","cafe","tower","loop"].includes(destination)) return null;
  return { receipts, item, inspected, destination, balance };
}

export function createNeighborhood(physics, { seed = 0, hour = 20, wallet } = {}) {
  if (!hourOK(hour)) throw Error("Invalid neighborhood hour");
  const { layout } = createFirstBlock(physics, { seed });
  const [cx, edge] = layout.route.at(-1);
  const venues = ids.map((id, i) => ({
    id, x: cx + (i-1)*14, z: edge+1, accent: slotValue(seed, id, "awning"),
  }));
  for (const {id,x,z} of venues) {
    const wall = (name,a,b,c,d,height=3) => layout.solids.push({
      id:"service-"+id+"-"+name, bounds:[x+a,z+b,x+c,z+d], height,
    });
    wall("back",-3,3.4,3,4.01);
    for (const sign of [-1,1]) {
      const left = sign < 0;
      wall(left?"west":"east",left?-3:2.39,0,left?-2.39:3,4);
      wall(left?"left":"right",left?-3:1.2,0,left?-1.2:3,.61);
    }
    wall("counter",-2,2.6,2,3.3,1);
    if (id==="cafe") wall("seat",1.55,1.05,2.25,1.75,.48);
  }
  const block = createFirstBlock(physics,{ seed, layout });
  const {room} = block, p = room.player;
  const cafe = venues[1];
  const gate = physics.box([cx-1.2,0,cafe.z],[cx+1.2,3,cafe.z+.61],"cafe-hours");
  room.boxes.push(gate);
  const service = { ...(readWallet(wallet) || initial()), hour, inside:null, seated:false, pending:null };
  Object.assign(service,readWallet(service));
  function locate() {
    service.inside = venues.find(v => Math.abs(p.x-v.x)<3 && p.z>=v.z && p.z<v.z+4)?.id ?? null;
    gate.solid = (service.hour<7 || service.hour>=23) && service.inside!=="cafe" && !(Math.abs(p.x-cx)<1.48 && p.z>cafe.z-.27999 && p.z<cafe.z+.61);
  }
  function atCounter(){
    return venues.find(v=>v.id===service.inside && Math.abs(p.x-v.x)<1.5 && p.z>=v.z+1.35 && p.z<v.z+2.6);
  }
  function bySeat(){
    return service.inside==="cafe" && Math.hypot(p.x-cafe.x-1.9,p.z-cafe.z-1.4)<1.2;
  }
  function available(){
    if(block.state.place!=="city" || block.state.lift.phase!=="open")return [];
    const ride=block.available();
    if(ride.length)return ride;
    const {item,inspected,seated,pending,balance}=service;
    if(seated)return item==="toast" && inspected?["eat","stand"]:["stand"];
    const id=atCounter()?.id;
    if(pending)return ["buy","cancel"];
    if(id==="kiosk")return ["to-store","to-cafe","to-tower","to-loop"];
    if(item && !inspected)return ["inspect"];
    if(item && item!=="toast")return ["drink"];
    if(item==="toast")return bySeat()?["sit"]:[];
    if(id==="store")return ["yuzu","barley"].filter(k=>balance>=prices[k]);
    if(id==="cafe" && service.hour>=7 && service.hour<23 && balance>=prices.toast)return ["toast"];
    return bySeat()?["sit"]:[];
  }
  function step(input={}){
    const {action,...move}=input;
    const offered=available().includes(action);
    const out=block.step({...move,...(service.seated?{forward:0,right:0}:{}),
      action:block.available().includes(action)?action:undefined});
    locate();
    if(service.pending && (!atCounter() || (service.pending==="toast" && (service.hour<7 || service.hour>=23))))service.pending=null;
    if(out.accepted || !offered || !available().includes(action))return out;
    if(Object.hasOwn(prices,action))service.pending=action;
    else if(action==="cancel")service.pending=null;
    else if(action==="buy"){
      const item=service.pending, cost=prices[item];
      if(!item || cost>service.balance)return out;
      service.receipts.push({id:service.receipts.length+1,item,cost});
      service.balance-=cost;service.item=item;service.pending=null;
    }else if(action==="inspect")service.inspected=true;
    else if(action==="sit" || action==="stand")service.seated=action==="sit";
    else if(action.startsWith("to-"))service.destination=action.slice(3);
    else if(action==="eat" || action==="drink"){service.inspected=false;service.item=null;}
    else return out;
    return {...out,accepted:true};
  }
  function snapshot(){
    return {version:1,block:block.snapshot(),wallet:readWallet(service),hour:service.hour,seated:service.seated};
  }
  function restore(saved){
    const next=readWallet(saved?.wallet);
    if(!next || saved.version!==1 || !hourOK(saved.hour) || typeof saved.seated!=="boolean")return false;
    const prev=block.snapshot();
    if(!block.restore(saved.block))return false;
    const oldHour=service.hour;service.hour=saved.hour;locate();
    if(saved.seated && (!bySeat() || block.state.place!=="city" || block.state.lift.phase!=="open")){
      block.restore(prev);service.hour=oldHour;locate();return false;
    }
    Object.assign(service,next,{pending:null,seated:saved.seated});return true;
  }
  locate();
  return {...block,venues,service,step,available,snapshot,restore,
    setHour(h){if(!hourOK(h))return false;service.hour=h;locate();return true;}};
}

// From the information desk to each entrance via the existing south
// sidewalk and the tower's surveyed crossing. Never lead through a side wall.
export function serviceRoute(block, destination) {
  const {venues, layout} = block;
  const {x,z} = venues.find(v=>v.id==="kiosk");
  const path = [[x,z+1.8],[x,z-1]];
  if(destination==="tower")return [...path,...layout.route.slice(2).reverse()];
  if(destination==="loop"){
    const [kx,kz]=path[1];
    const i=layout.loop.reduce((best,p,at)=>Math.hypot(p[0]-kx,p[1]-kz)<Math.hypot(layout.loop[best][0]-kx,layout.loop[best][1]-kz)?at:best,0);
    return [...path,...layout.loop.slice(i),...layout.loop.slice(0,i),layout.loop[i],path[1],path[0]];
  }
  const target=venues.find(v=>v.id===destination && v.id!=="kiosk");
  return target ? [...path,[target.x,z-1],[target.x,target.z]] : [];
}

import * as p from './protocol.js';
import {BluetoothTransport} from './bluetooth.js';
const $=id=>document.getElementById(id);
let busy=false,poll=null,logs=[],baseline=null,lastRead=0;
function renderLog(){
  $('log').textContent=logs.filter(x=>$('filter').value==='ALL'||x.type===$('filter').value).map(x=>x.time+' '+x.type+' '+x.message).join('\n');
}
function log(type,message){logs.push({time:new Date().toISOString(),type,message});if(logs.length>2000)logs.shift();renderLog();}
const ble=new BluetoothTransport(log,()=>{stop();$('status').textContent='Disconnected · readings stale';controls();});
function controls(){
  document.querySelectorAll('[data-live]').forEach(b=>b.disabled=!ble.connected||busy);
  $('connect').disabled=busy||ble.connected;
  $('reconnect').disabled=busy||ble.connected||!ble.device;
  $('disconnect').disabled=!ble.connected;
  $('poll').disabled=!ble.connected;
}
function stop(){clearInterval(poll);poll=null;$('poll').textContent='Start polling';}
async function run(fn){
  if(busy)return;
  busy=true;controls();
  try{await fn();}
  catch(e){log('ERROR',e.message);$('status').textContent='Operation failed · readings may be stale';stop();}
  finally{busy=false;controls();}
}
function populate(){
  $('characteristic').replaceChildren();
  for(const [id,c] of ble.characteristics){
    $('characteristic').add(new Option(id+' '+(c.properties.read?'R':'')+(c.properties.write?'W':''),id));
  }
}
async function refresh(){
  for(const [id,key] of [['room',p.ROOM],['element',p.ELEMENT]]){
    const [current,target]=p.pair(await ble.read(key));
    $(id).textContent=(current/10).toFixed(1)+' / '+(target/10).toFixed(1);
  }
  const m=await ble.read(p.MODE);
  $('mode').textContent='Mode: '+p.hex(m)+' · '+(p.modes[m.getUint8(0)]??'Unknown');
  const [remaining,total]=p.pair(await ble.read(p.TIMER));
  $('timerState').textContent='Timer: '+Math.floor(remaining/60)+'m '+remaining%60+'s remaining / '+Math.round(total/60)+'m';
  lastRead=Date.now();$('status').textContent='Connected · '+ble.device.name;
}
async function connect(reuse){await ble.connect(reuse);populate();await refresh();}
async function command(id,bytes){
  const value=await ble.write(id,bytes);
  $('raw').textContent=id+'\n'+(value?p.hex(value):'Acknowledged; no readback');
  return value;
}
async function setMode(n){
  const value=await command(p.MODE,p.mode(n));
  if(!value||value.getUint8(0)!==n)throw Error('Mode not confirmed by readback');
}
async function setTarget(kind){
  const id=kind==='room'?p.ROOM:p.ELEMENT;
  const value=Number($(kind+'Target').value);
  const bytes=p.target(value,kind);
  if(!confirm('Experimental target write: '+p.hex(bytes)+'?'))return;
  const result=await command(id,bytes);
  if(!result||p.pair(result)[1]!==Math.round(value*10))throw Error('Target not confirmed');
  await refresh();
}
$('connect').onclick=()=>run(()=>connect(false));
$('reconnect').onclick=()=>run(()=>connect(true));
$('disconnect').onclick=()=>{stop();ble.disconnect();};
$('refresh').onclick=()=>run(refresh);
$('poll').onclick=()=>{if(poll){stop();return;}poll=setInterval(()=>run(refresh),5000);$('poll').textContent='Stop polling';run(refresh);};
$('on').onclick=()=>run(async()=>{if(confirm('Enable element heating?')){await setMode(33);await refresh();}});
$('off').onclick=()=>run(async()=>{await setMode(32);await refresh();});
$('roomMode').onclick=()=>run(async()=>{if(confirm('Experimental room thermostat mode: enable heating?')){await setMode(17);await refresh();}});
$('setRoom').onclick=()=>run(()=>setTarget('room'));
$('setElement').onclick=()=>run(()=>setTarget('element'));
$('setTimer').onclick=()=>run(async()=>{
  const bytes=p.timer(Number($('minutes').value));
  if(!confirm('Experimental timer register write '+p.hex(bytes)+'; does not select timer mode. Continue?'))return;
  await command(p.TIMER,bytes);await refresh();
});
$('discover').onclick=()=>run(async()=>{await ble.discover();populate();});
$('read').onclick=()=>run(async()=>{const id=$('characteristic').value;$('raw').textContent=id+'\n'+p.hex(await ble.read(id));});
$('write').onclick=()=>run(async()=>{
  const id=$('characteristic').value,h=$('hex').value.replace(/\s/g,'');
  if(!id||! /^(?:[0-9a-f]{2})+$/i.test(h)||h.length>1024)throw Error('Invalid hex bytes');
  if(confirm('Experimental write '+h+' to '+id+'?'))await command(id,Uint8Array.from(h.match(/../g),x=>parseInt(x,16)));
});
async function snapshot(){
  const result={};
  for(const [id,c] of ble.characteristics)if(c.properties.read){
    try{result[id]=p.hex(await ble.read(id));}catch(e){log('ERROR',id+' '+e.message);}
  }
  return result;
}
$('snapshot').onclick=()=>run(async()=>{baseline=await snapshot();$('diff').textContent=JSON.stringify(baseline,null,2);});
$('compare').onclick=()=>run(async()=>{if(!baseline)throw Error('Capture baseline first');const next=await snapshot();$('diff').textContent=JSON.stringify(Object.fromEntries(Object.keys(next).filter(k=>next[k]!==baseline[k]).map(k=>[k,{before:baseline[k],after:next[k]}])),null,2);});
$('filter').onchange=renderLog;
$('clear').onclick=()=>{logs=[];renderLog();};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(logs,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='terma-lab.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
setInterval(()=>{$('freshness').textContent=lastRead?'Last complete reading '+Math.floor((Date.now()-lastRead)/1000)+'s ago'+(!ble.connected?' · stale':''):'No readings yet';},1000);
controls();

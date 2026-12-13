import {SERVICES,hex} from './protocol.js';
export class BluetoothTransport {
  constructor(log,onDisconnect) {
    this.log=log;
    this.onDisconnect=onDisconnect;
    this.characteristics=new Map();
  }
  get connected(){return !!this.device?.gatt?.connected;}
  async connect(reuse=false){
    if(!navigator.bluetooth) throw Error('Open in Android Chrome over HTTPS');
    if(!reuse || !this.device){
      this.device=await navigator.bluetooth.requestDevice({filters:[{namePrefix:'Terma'}],optionalServices:SERVICES});
      this.device.addEventListener('gattserverdisconnected',()=>{this.characteristics.clear();this.onDisconnect();});
    }
    this.server=await this.device.gatt.connect();
    await this.discover();
  }
  disconnect(){this.device?.gatt.disconnect();}
  async discover(){
    this.characteristics.clear();
    for(const service of await this.server.getPrimaryServices()){
      this.log('INFO','Service '+service.uuid);
      for(const c of await service.getCharacteristics()) this.characteristics.set(c.uuid,c);
    }
  }
  get(id){const c=this.characteristics.get(id);if(!c)throw Error('Characteristic unavailable: '+id);return c;}
  async read(id){
    const value=await this.get(id).readValue();
    this.log('RX',id+' = '+hex(value));
    return value;
  }
  async write(id,bytes){
    const c=this.get(id);
    if(!c.properties.write)throw Error('Write with response unavailable');
    this.log('TX',id+' = '+hex(bytes));
    const start=performance.now();
    await c.writeValueWithResponse(bytes);
    this.log('ACK',id+' · '+Math.round(performance.now()-start)+' ms');
    return c.properties.read ? this.read(id) : null;
  }
}

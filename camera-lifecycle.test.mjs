import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {findMatches} from './lookup.js';
import {messages,detectLanguage,translate} from './i18n.js';
const rows=JSON.parse(readFileSync(new URL('./data.json',import.meta.url)));
const elements=new Map();
function element(id) {
  return {id,value:'',hidden:false,disabled:false,textContent:'',children:[],handlers:{},classList:{toggle(){}},
    addEventListener(type,fn){this.handlers[type]=fn;},setAttribute(){},append(node){this.children.push(node);},
    scrollIntoView(){},cloneNode(){return element(id);},replaceWith(node){elements.set(id,node);}};
}
for(const id of ['video','language','language-label','lot-select','start','stop','result','lot','reagent','ref','status','photo','data-info','.camera']) elements.set(id,element(id));
const doc={hidden:false,documentElement:{},getElementById:id=>elements.get(id),querySelector:id=>elements.get(id),querySelectorAll:()=>[],addEventListener(){},createElement:()=>element('option')};
const cameras=[];
class QrScanner {
 constructor(video,decode){this.video=video;this.decode=decode;this.pending=new Promise(resolve=>this.resolve=resolve);cameras.push(this);}
 start(){return this.pending;} destroy(){this.destroyed=true;} setInversionMode(){}
}
const timers=new Map();let timerId=0;
const context=vm.createContext({QrScanner,findMatches,messages,detectLanguage,translate,document:doc,
 navigator:{languages:['en'],mediaDevices:{getUserMedia(){}}},localStorage:{getItem(){return null;},setItem(){}},
 window:{isSecureContext:true,addEventListener(){}},fetch:async()=>({ok:true,json:async()=>rows}),
 setTimeout:fn=>{timers.set(++timerId,fn);return timerId;},clearTimeout:id=>timers.delete(id),console});
const source=readFileSync(new URL('./app.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
const running=vm.runInContext(`(async()=>{${source}\n})()`,context);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
await flush();
assert.equal(cameras.length,1);
assert.equal(elements.get('start').disabled,true);
assert.equal(elements.get('stop').hidden,false);
assert.equal(elements.get('lot-select').children.length,13);
const choose=lot=>{const select=elements.get('lot-select');select.value=lot;select.handlers.change({target:select});};
choose('261774');
assert.equal(cameras[0].destroyed,true);
assert.equal(elements.get('start').disabled,false,'LOT selection must unblock restart while permission is pending');
assert.equal(elements.get('ref').textContent,'AW00866');
elements.get('start').handlers.click();
assert.equal(cameras.length,2);
assert.notEqual(cameras[0].video,cameras[1].video,'new attempts must not reuse a pending camera video');
cameras[0].resolve();await flush();await running;
assert.equal(elements.get('start').disabled,true,'old completion must not alter the newer request');
assert.equal(cameras[1].destroyed,undefined);
cameras[0].decode({data:'261775'});
assert.equal(elements.get('result').hidden,true,'late old frames must be ignored');
cameras[1].resolve();await flush();
assert.equal(elements.get('start').disabled,false);
assert.equal(elements.get('status').textContent,messages.en.scanning);
cameras[1].decode({data:'261774'});
assert.equal(elements.get('.camera').hidden,true);
assert.equal(elements.get('result').hidden,false);
assert.equal(elements.get('ref').textContent,'AW00866');
elements.get('start').handlers.click();
assert.equal(elements.get('.camera').hidden,false);
assert.equal(elements.get('lot-select').value,'');
for(const expire of [...timers.values()])expire();await flush();
assert.equal(elements.get('start').disabled,false,'timeout must allow another attempt');
assert.equal(cameras[2].destroyed,true);
assert.equal(elements.get('status').textContent,messages.en.cameraError);
elements.get('start').handlers.click();
elements.get('stop').handlers.click();
assert.equal(cameras[3].destroyed,true);
assert.equal(elements.get('start').disabled,false);
cameras[3].resolve();await flush();
assert.equal(elements.get('status').textContent,messages.en.closed);
console.log('PASS: pending permission cancellation, isolated retries, late frames, scan result, timeout, stop, and 13 Excel LOT choices');

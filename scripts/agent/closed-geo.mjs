// Geometry lane round 20: closed-world share of the slice's generators in the example apps. For each app in site/examples,
// the geometry classes (found by their type string) plus the module-level helpers they reach, ours (threelil.js) vs the
// same classes in the Vite twin (three.js); raw / gzip-9 / brotli-11 of each side's group. V=1 lists the helpers.
// usage: node scripts/agent/closed-geo.mjs
import { readFileSync } from 'node:fs';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
const br = t => brotliCompressSync(t,{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).length, gz = t => gzipSync(t,{level:9}).length;
const geo = ['PlaneGeometry','BoxGeometry','SphereGeometry','TorusKnotGeometry','CylinderGeometry','ConeGeometry','CircleGeometry','RingGeometry','TorusGeometry'];
function bal(s,i,stop){let d=0,j=i,q=null;for(;j<s.length;j++){const c=s[j];if(q){if(c==='\\'){j++;continue}if(c===q)q=null;continue}if(c==='"'||c==='`'||c==="'"){q=c;continue}if('({['.includes(c))d++;else if(')}]'.includes(c)){if(!d)return j;d--;if(!d&&!stop)return j+1}else if((c===','||c===';')&&!d&&stop)return j}return j}
function classes(s){const out=[];for(const n of geo){const k=s.search(new RegExp("type=[\\x60\"]"+n+"[\\x60\"]"));if(k<0)continue;const i=s.lastIndexOf('class ',k);out.push([n,s.slice(i,bal(s,s.indexOf('{',i),false))])}return out}
function helpers(s, texts){ const seen=new Map(); const q=[...texts];
  while(q.length){const t=q.pop(); for(const m of t.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]{0,2})(?=[(,;)\]\[.]|$)/g)){const id=m[1]; if(seen.has(id)||/^[a-h]$/.test(id))continue;
    const r=new RegExp('[,; ]'+id.replace(/\$/g,'\\$')+'=(\\(\\(?([a-z],)*[a-z]?\\)=>|[a-z]=>|new Float64Array|[\\w$]+\\.prototype\\.setIndex|\\[\\]\\.constructor)').exec(s); if(!r)continue;
    const i=r.index+1; const body=s.slice(i,bal(s,i+id.length+1,true)); if(body.length>700)continue; seen.set(id,body); q.push(body);}}
  if(process.env.V)for(const [k,v] of seen)console.log("   ",k,v.length,v.slice(0,90)); return [...seen.values()]; }
for (const app of ['rotating-cube','lit-shadows','instanced-field','raycast-picking','render-target','animation-mixer']) {
  const o=readFileSync(`site/examples/${app}/threelil.js`,'utf8'), t=readFileSync(`site/examples/${app}/three.js`,'utf8');
  const oc=classes(o), tc=classes(t).filter(([n])=>oc.some(x=>x[0]===n)); const oh=helpers(o, oc.map(x=>x[1]));
  const os=[...oc.map(x=>x[1]),...oh].join(','), ts=tc.map(x=>x[1]).join(',');
  console.log(app.padEnd(16), oc.map(x=>x[0]).join('+').padEnd(46), 'ours', os.length, gz(os), br(os), ' twin', ts.length, gz(ts), br(ts), ' helpers', oh.length, oh.join(',').length);
}

import {renderComparison} from './objective-comparison.js';
const comparison=await fetch('./comparison.json').then(r=>{if(!r.ok)throw Error('Comparison failed to load');return r.json()});
renderComparison(comparison);
const number=new Intl.NumberFormat('en-US'),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lanes=await fetch('./original-lanes.json').then(r=>r.ok?r.json():null);
if(lanes){
 const full=lanes.boundaries.full,keys=['raw','gzip9','brotli11'],best=Object.fromEntries(keys.map(k=>[k,Math.min(...full.lanes.filter(l=>l.minified).map(l=>l.sizes[k]))]));
 document.getElementById('original-lanes').innerHTML=`<div class="table-wrap objective-table"><table><caption>${esc(lanes.upstream)} · ${number.format(full.expectedExports)} exports of <code>src/Three.js</code></caption><thead><tr><th>Lane</th><th>Version</th><th>Raw</th><th>gzip-9</th><th>Brotli-11</th><th>Build</th></tr></thead><tbody>${full.lanes.map(l=>`<tr><th scope="row">${esc(l.tool)}</th><td>${esc(l.version)}</td>${keys.map(k=>`<td>${l.minified&&l.sizes[k]===best[k]?'<strong>':''}${number.format(l.sizes[k])} B${l.minified&&l.sizes[k]===best[k]?'</strong>':''}</td>`).join('')}<td>${l.buildSeconds.toFixed(3)} s</td></tr>`).join('')}</tbody></table></div><p class="objective-note">Every lane bundles the same tree (upstream <code>src/</code> with upstream’s rollup <code>glsl()</code> transform), target ${esc(lanes.target)}, console calls kept. r187 ships no minified build, so the shipped row is the unminified <code>three.module.js</code> + <code>three.core.js</code> pair, listed for reference. The full-entry LilScript row appears when phase 1 is complete.</p>`;
}
const lil=await import(comparison.objectives.find(o=>o.objective==='brotli').lilscript.artifact),orig=await import(comparison.minifiers[0].artifact);
const form=document.getElementById('math-form'),output=document.getElementById('math-output');
function run(T,seed){let s=seed>>>0;const rnd=()=>((s=Math.imul(s^s>>>15,2246822507)+1>>>0)/4294967296)*4-2;const out=[];const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),k=new T.Vector3();
 for(let i=0;i<200;i++){p.set(rnd(),rnd(),rnd());q.set(rnd(),rnd(),rnd(),rnd()).normalize();k.set(rnd()+3,rnd()+3,rnd()+3);m.compose(p,q,k).invert().decompose(p,q,k);out.push(...m.elements,p.x,p.y,p.z,q.x,q.y,q.z,q.w,k.x,k.y,k.z);}
 return new Float64Array(out);}
const compare=()=>{const seed=Number(new FormData(form).get('seed'))||0,a=run(lil,seed),b=run(orig,seed);const ua=new Uint32Array(a.buffer),ub=new Uint32Array(b.buffer);let diff=0;for(let i=0;i<ua.length;i++)if(ua[i]!==ub[i])diff++;
 output.textContent=diff?`MISMATCH / ${diff} differing words`:`MATCH / ${a.length} floats bit-identical`;output.classList.toggle('loss',!!diff);};
form.addEventListener('submit',e=>{e.preventDefault();compare()});compare();

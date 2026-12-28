// Lager kartdataene i index.html (land og grenser, ferdig projisert). Kjøres bare når kartutsnittet skal endres:
//   npm i --no-save world-atlas topojson-client topojson-simplify d3-geo && node tools/kart.mjs   -> map.json
import fs from 'fs'; import * as tj from 'topojson-client'; import * as ts from 'topojson-simplify'; import {geoAzimuthalEqualArea,geoPath} from 'd3-geo';
let w=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
w=ts.simplify(ts.presimplify(w),0.0025);
const proj=geoAzimuthalEqualArea().rotate([-13,-53]).scale(1350).translate([500,445]).clipExtent([[-6,-6],[1006,896]]).precision(0.3);
// path -> relative heltall
function ctx(){const subs=[];let c=null;return{subs,moveTo(x,y){c=[[Math.round(x),Math.round(y)]];subs.push(c)},lineTo(x,y){const p=[Math.round(x),Math.round(y)],l=c[c.length-1];if(p[0]!==l[0]||p[1]!==l[1])c.push(p)},closePath(){c.z=1},arc(){},beginPath(){}}}
const area=c=>Math.abs(c.reduce((a,p,i)=>{const q=c[(i+1)%c.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2);
const enc=subs=>subs.map(c=>{let s=`M${c[0]}`,o='';for(let i=1;i<c.length;i++){const dx=c[i][0]-c[i-1][0],dy=c[i][1]-c[i-1][1];o+=(i>1&&dx>=0?' ':'')+dx+(dy<0?'':' ')+dy}return (s+(o?'l'+o:'')+(c.z?'z':'')).replace(',',' ')}).join('');
const run=g=>{const k=ctx();geoPath(proj,k)(g);return k.subs};
const land=run(tj.merge(w,w.objects.countries.geometries)).filter(c=>c.length>2&&area(c)>=3);
const mesh=tj.mesh(w,w.objects.countries,(a,b)=>a!==b);
// Krim: grenselinjen som Natural Earth trekker nord for halvoya er utelatt (folkerettslig del av Ukraina)
mesh.coordinates=mesh.coordinates.filter(l=>!l.every(([x,y])=>x>32.5&&x<35.8&&y>45.6&&y<46.4));
const bor=run(mesh).filter(c=>c.length>1);
const L=enc(land),B=enc(bor);fs.writeFileSync('map.json',JSON.stringify({land:L,borders:B}));
console.log('land',L.length,'grenser',B.length);
for(const [n,p] of Object.entries({krs:[7.996,58.146],nordkapp:[25.78,71.17],reykjavik:[-21.9,64.15],lisboa:[-9.14,38.72],kreta:[25,35.2],moskva:[37.6,55.75],istanbul:[29,41]}))console.log(n,proj(p).map(v=>v.toFixed(2)).join());

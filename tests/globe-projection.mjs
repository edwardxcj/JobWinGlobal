import assert from 'node:assert/strict';
import {projectAtlas, locateRegion} from '../modules/geolocate.js';
import {globeProjection, atlasCenter} from '../modules/globeSurface.js';
import {readFileSync} from 'node:fs';
const world=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const near=(a,b)=>assert(Math.abs(a-b)<.0001,a+' vs '+b);
for(const g of world){
  const p=atlasCenter(g);
  const [x,y]=projectAtlas(p.lat,p.lon);
  near(x,g.x);near(y,g.y);
}
for(const [lon,lat] of [[100,24],[-179,68],[168,-43],[0,0],[125,88]]){
  const view=globeProjection({lon,lat});
  assert.equal(view.invert(1,1),null);
  near(view.project({lon,lat}).z,1);
  for(let x=-.87;x<1;x+=.08)for(let y=-.91;y<1;y+=.1){
    const p=view.invert(x,y);
    if(!p)continue;
    const pixel=view.project(p);
    assert(pixel.z>=0);
    near(pixel.x,x);near(pixel.y,y);
  }
}
for(const [id,lon,lat] of [['CN',116.4,39.9],['US',-105,40],['GB',-.13,51.5],['JP',139.69,35.68],['BR',-46.63,-23.55],['AU',135,-25]]){
  const view=globeProjection({lon:lon+20,lat:lat-6});
  const {x,y}=view.project({lon,lat}),p=view.invert(x,y);
  assert.equal(locateRegion(world,{longitude:p.lon,latitude:p.lat,accuracy:0})?.id,id);
}
console.log('Globe projection and location checks passed');

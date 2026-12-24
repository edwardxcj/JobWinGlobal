import { projectAtlas } from './geolocate.js';

// Atlas labels and texture share a Natural Earth I plane. Invert its monotone
// latitude curve once per country. All public angles below are in degrees.
const rad=Math.PI/180;
const wrap=a=>((a+180)%360+360)%360-180;
export function atlasCenter({x,y}) {
  let lo=-90, hi=90;
  for(let i=0;i<25;i++){
    const mid=(lo+hi)/2;
    if(projectAtlas(mid,11.5)[1]>y)lo=mid;else hi=mid;
  }
  const lat=(lo+hi)/2;
  return {lat,lon:wrap(11.5+(x-494)/(projectAtlas(lat,12.5)[0]-494))};
}

// Orthographic camera. Screen positions are relative to the centre, with
// radius one. The same inverse drives picking, surface sampling and zoom.
export function globeProjection({lon,lat}) {
  const c=Math.cos(lat*rad),s=Math.sin(lat*rad);
  function project(point){
    const lambda=(point.lon-lon)*rad,phi=point.lat*rad;
    const cos=Math.cos(phi), north=Math.sin(phi), front=cos*Math.cos(lambda);
    return {x:cos*Math.sin(lambda),y:s*front-c*north,z:c*front+s*north};
  }
  function invert(x,y) {
    const d=1-x*x-y*y;
    if(d<0)return null;
    const z=Math.sqrt(d);
    return {lon:wrap(lon+Math.atan2(x,c*z+s*y)/rad),
      lat:Math.asin(Math.max(-1,Math.min(1,s*z-c*y)))/rad};
  }
  return {project,invert};
}

// Render only the visible disc. A few pixels per scan-line segment are
// interpolated while dragging. Never interpolate across a projection seam.
export function globeSurface(canvas,world,invalidate) {
  const ctx=canvas.getContext('2d');
  const texture=document.createElement('canvas');
  const scale=3,W=texture.width=1000*scale,H=texture.height=490*scale;
  const pen=texture.getContext('2d',{willReadFrequently:true});
  if(!ctx||!pen)return null;
  const shapes=new Map(world.map(g=>[g.id,new Path2D(g.d)]));
  const source=new Image();
  let ready=false, pixels, highlight, buffer;
  const url=getComputedStyle(canvas).getPropertyValue('--nightTexture').trim();
  source.onload=()=>{ready=true;pixels=null;invalidate()};
  if(url.startsWith('url('))source.src=url.slice(4,-1).trim().replace(/^["']|["']$/g,'');
  function paintTexture(id) {
    pen.setTransform(scale,0,0,scale,0,0);
    pen.fillStyle='#011716';
    pen.fillRect(0,0,1000,490);
    if(ready)pen.drawImage(source,0,0,1000,490);
    pen.lineJoin='round';
    pen.lineWidth=ready ? .28 : .48;
    pen.strokeStyle=ready?'rgba(83,166,179,.55)':'#549ca0';
    pen.fillStyle='#164a40';
    for(const shape of shapes.values()){
      if(!ready)pen.fill(shape,'evenodd');
      pen.stroke(shape);
    }
    if(shapes.has(id)){
      pen.fillStyle='rgba(19,167,216,.35)';
      pen.strokeStyle='#83edff';
      pen.lineWidth=.8;
      pen.fill(shapes.get(id),'evenodd');
      pen.stroke(shapes.get(id));
    }
    pixels=pen.getImageData(0,0,W,H).data;
    highlight=id;
  }
  function draw(camera,box,id,moving) {
    if(!pixels||highlight!==id)paintTexture(id);
    const {cx,cy,r,w,h}=box;
    const left=Math.max(0,Math.floor(cx-r)), top=Math.max(0,Math.floor(cy-r));
    const width=Math.min(w-left,Math.ceil(cx+r)-left),height=Math.min(h-top,Math.ceil(cy+r)-top);
    const density=Math.min(moving?1:Math.max(1.5,window.devicePixelRatio||1),
      Math.sqrt((moving?235000:1650000)/(width*height)));
    const nx=Math.ceil(width*density),ny=Math.ceil(height*density);
    if(!buffer||nx!==canvas.width||ny!==canvas.height){
      canvas.width=nx;canvas.height=ny;
      buffer=ctx.createImageData(nx,ny);
    }
    Object.assign(canvas.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    const data=buffer.data;
    const sx=width/(nx*r),sy=height/(ny*r), x0=(left-cx)/r+sx/2, y0=(top-cy)/r+sy/2;
    const projection=globeProjection(camera);
    function sample(x,y){
      const p=projection.invert(x,y);
      return p && projectAtlas(p.lat,p.lon);
    }
    data.fill(0);
    for(let j=0;j<ny;j++){
      const y=y0+j*sy,span=Math.sqrt(Math.max(0,1-y*y));
      const end=Math.min(nx-1,Math.floor((span-x0)/sx));
      let i=Math.max(0,Math.ceil((-span-x0)/sx));
      if(i>end)continue;
      let from=sample(x0+i*sx,y);
      while(i<=end){
        const x=x0+i*sx;
        const edge=span-Math.abs(x);
        let n=Math.min(end-i,edge<.04?1:moving?7:6);
        let to=sample(x+n*sx,y);
        if(!from||!to||Math.abs(to[0]-from[0])>55){
          n=1;to=sample(x+sx,y);
        }
        if(!n)n=1;
        if(from){
          const dx=n===1?0:(to[0]-from[0])/n,dy=n===1?0:(to[1]-from[1])/n;
          for(let k=0;k<n;k++){
            const px=x+k*sx, z=Math.sqrt(Math.max(0,1-px*px-y*y));
            const tx=(from[0]+dx*k)*scale,ty=(from[1]+dy*k)*scale;
            const u=Math.floor(tx),v=Math.floor(ty);
            const at=u<0||u>=W||v<0||v>=H?0:4*(v*W+u);
            let a=pixels[at],g=pixels[at+1],b=pixels[at+2];
            if(!moving&&camera.zoom>1.8&&u>=0&&v>=0&&u<W-1&&v<H-1){
              // Bilinear sampling keeps coastlines smooth at city scale.
              const fx=tx-u,fy=ty-v,under=at+4*W;
              const tl=(1-fx)*(1-fy),tr=fx*(1-fy),bl=(1-fx)*fy,br=fx*fy;
              a=a*tl+pixels[at+4]*tr+pixels[under]*bl+pixels[under+4]*br;
              g=g*tl+pixels[at+5]*tr+pixels[under+1]*bl+pixels[under+5]*br;
              b=b*tl+pixels[at+6]*tr+pixels[under+2]*bl+pixels[under+6]*br;
            }
            const sun=Math.max(.18,.53+.49*z-.35*y-.28*px);
            const haze=(1-z)*(1-z)*(.76-.4*y-.18*px);
            const lights=Math.max(0,a-g*.49);
            const q=4*(j*nx+i+k);
            data[q]=(a*.48+g*.31)*sun+lights*1.76+22*haze;
            data[q+1]=(g*1.32-7)*sun+lights*1.02+120*haze;
            data[q+2]=(b*.96+g*.64+22)*sun+lights*.18+180*haze;
            data[q+3]=Math.min(255,z*6000);
          }
        }
        from=to;i+=n;
      }
    }
    ctx.putImageData(buffer,0,0);
  }
  return {draw, destroy(){source.onload=null;pixels=buffer=null;texture.width=canvas.width=0}};
}

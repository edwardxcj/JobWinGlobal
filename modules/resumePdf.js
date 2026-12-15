// A4 image + text PDF. The two layers share the preview's coordinates.
// Text is encoded as Unicode mappings, never as user-controlled PDF syntax.
const PAGE_W=595, PAGE_H=842, SCALE=3;
const hex=(n,width=2)=>n.toString(16).padStart(width,'0');
function number(n) {
  if(!Number.isFinite(n))throw Error('简历预览尺寸无效，请重试。');
  return String(Number(n.toFixed(4)));
}

function writer(){
  const encode=new TextEncoder();
  const data=[], offsets=[0];
  let length=0;
  function append(part){
    const bytes=typeof part==='string'?encode.encode(part):part;
    data.push(bytes);
    length+=bytes.length;
  }
  append('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const reserve=()=>offsets.push(null)-1;
  function object(body,id=reserve()){
    offsets[id]=length;
    append(id+' 0 obj\n'+body+'\nendobj\n');
    return id;
  }
  function stream(dictionary,content){
    const bytes=typeof content==='string'?encode.encode(content):content;
    const id=reserve();
    offsets[id]=length;
    append(id+' 0 obj\n<< '+dictionary+' /Length '+bytes.length+' >>\nstream\n');
    append(bytes);
    append('\nendstream\nendobj\n');
    return id;
  }
  function finish(root){
    const start=length;
    append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(const at of offsets.slice(1))append(String(at).padStart(10,'0')+' 00000 n \n');
    append('trailer\n<< /Size '+offsets.length+' /Root '+root+' 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    const bytes=new Uint8Array(length);
    let pos=0;
    for(const part of data){bytes.set(part,pos);pos+=part.length;}
    return bytes;
  }
  return {reserve,object,stream,finish};
}

// Blank, self-contained Type 3 glyphs let readers select the words without
// requiring an installed font, a font download or a second visible rendering.
function textLayer(pdf){
  const glyphs=new Map(), subsets=[], advances=new Map(), fonts=pdf.reserve();
  function glyph(ctx,ch,size){
    const width=Math.round(ctx.measureText(ch).width*1000/size);
    const key=ch+':'+width;
    if(!glyphs.has(key)){
      if(!subsets.length||subsets.at(-1).length===255)subsets.push([]);
      let unicode='';
      for(let i=0;i<ch.length;i++)unicode+=hex(ch.charCodeAt(i),4);
      const set=subsets.at(-1);
      const code=set.push({unicode,width});
      glyphs.set(key,{font:subsets.length,code:hex(code),width});
    }
    return glyphs.get(key);
  }
  function line(ctx,op){
    const chars=Array.from(op.text,ch=>glyph(ctx,ch,op.size));
    const nominal=chars.reduce((n,c)=>n+c.width,0)*op.size/1000;
    if(!nominal)return '';
    const width=op.width>0?op.width:ctx.measureText(op.text).width;
    let out='BT 3 Tr '+number(width/nominal)+' 0 0 1 '+number(op.x)+' '+number(PAGE_H-op.y)+' Tm ';
    let font=0;
    for(const c of chars){
      if(font!==c.font){
        if(font)out+='> Tj ';
        font=c.font;
        out+='/F'+font+' '+number(op.size)+' Tf <';
      }
      out+=c.code;
    }
    return out+'> Tj ET\n';
  }
  function subset(entries,index){
    const name='JW'+(index+1);
    const map=['/CIDInit /ProcSet findresource begin','12 dict begin','begincmap',
      '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def',
      '/CMapName /'+name+' def','/CMapType 2 def','1 begincodespacerange','<00> <ff>','endcodespacerange'];
    const names=[], widths=[], procedures=[];
    entries.forEach(({unicode,width},i)=>{
      if(i%100===0)map.push(Math.min(entries.length-i,100)+' beginbfchar');
      map.push('<'+hex(i+1)+'> <'+unicode+'>');
      if(i%100===99||i===entries.length-1)map.push('endbfchar');
      if(!advances.has(width))advances.set(width,pdf.stream('',width+' 0 d0'));
      const glyph='/g'+(i+1);
      names.push(glyph);
      widths.push(width);
      procedures.push(glyph+' '+advances.get(width)+' 0 R');
    });
    map.push('endcmap','CMapName currentdict /CMap defineresource pop','end','end');
    const cmap=pdf.stream('',map.join('\n'));
    const id=pdf.object('<< /Type /Font /Subtype /Type3 /Name /'+name+
      ' /FontBBox [0 -200 1200 800] /FontMatrix [0.001 0 0 0.001 0 0]'+
      ' /FirstChar 1 /LastChar '+entries.length+' /Widths ['+widths.join(' ')+']'+
      ' /CharProcs << '+procedures.join(' ')+' >> /Resources << >>'+
      ' /Encoding << /Type /Encoding /Differences [1 '+names.join(' ')+'] >> /ToUnicode '+cmap+' 0 R >>');
    return '/F'+(index+1)+' '+id+' 0 R';
  }
  return {fonts,line,finish:()=>pdf.object('<< '+subsets.map(subset).join(' ')+' >>',fonts)};
}

export async function resumePdf(pages){
  if(!pages.length)throw Error('请先填写简历。');
  const pdf=writer(), layer=textLayer(pdf), tree=pdf.reserve(), ids=[];
  const canvas=document.createElement('canvas');
  canvas.width=PAGE_W*SCALE;
  canvas.height=PAGE_H*SCALE;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('当前浏览器无法绘制 PDF，请使用新版浏览器。');
  ctx.scale(SCALE,SCALE);
  ctx.textAlign='left';
  ctx.textBaseline='alphabetic';
  try{
    for(const page of pages){
      ctx.fillStyle='#ffffff';
      ctx.fillRect(0,0,PAGE_W,PAGE_H);
      let content='q '+PAGE_W+' 0 0 '+PAGE_H+' 0 0 cm /Image Do Q\n';
      for(const op of page){
        ctx.fillStyle=op.color;
        if(op.type==='rect')ctx.fillRect(op.x,op.y,op.w,op.h);
        if(op.type==='text'&&op.text){
          ctx.font=(op.bold?'700 ':'400 ')+op.size+'px '+op.font;
          ctx.fillText(op.text,op.x,op.y);
          content+=layer.line(ctx,op);
        }
      }
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.96));
      if(!blob||blob.type!=='image/jpeg')throw Error('生成 PDF 失败，请重新导出。');
      const image=pdf.stream('/Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',new Uint8Array(await blob.arrayBuffer()));
      const stream=pdf.stream('',content);
      ids.push(pdf.object('<< /Type /Page /Parent '+tree+' 0 R /MediaBox [0 0 '+PAGE_W+' '+PAGE_H+']'+
        ' /Resources << /Font '+layer.fonts+' 0 R /XObject << /Image '+image+' 0 R >> >> /Contents '+stream+' 0 R >>'));
    }
  }finally{
    // Reuse a single backing surface even for a long document, then release it.
    canvas.width=canvas.height=0;
  }
  layer.finish();
  pdf.object('<< /Type /Pages /Count '+ids.length+' /Kids ['+ids.map(id=>id+' 0 R').join(' ')+'] >>',tree);
  return pdf.finish(pdf.object('<< /Type /Catalog /Pages '+tree+' 0 R >>'));
}

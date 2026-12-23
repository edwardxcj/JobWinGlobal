// The texture and the interactive vector layer share the Natural Earth I projection.
const ports = [
  ['东京', 'Tokyo', 'JP', 832.35, 162.48],
  ['伦敦', 'London', 'GB', 465.68, 111.68],
  ['上海', 'Shanghai', 'CN', 788.92, 177.18],
  ['新加坡', 'Singapore', 'SG', 753.47, 274.77]
];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const copy = (zh, en) => '<span class="nwm-zh">' + zh + '</span><span class="nwm-en">' + en + '</span>';
const svgTag = name => document.createElementNS('http://www.w3.org/2000/svg', name);

export function nightMap({ world = [], onCity, onCountry, signal, hero = false } = {}) {
  const node = document.createElement('div');
  node.className = 'nwm' + (hero ? ' nwm-hero' : '');
  node.setAttribute('translate','no');
  node.innerHTML = '<div class="nwm-plane"><svg viewBox="0 0 1000 490" preserveAspectRatio="none" aria-hidden="true"><g class="nwm-land"></g><g class="nwm-routes"></g></svg></div>';
  const plane = node.firstElementChild, land = node.querySelector('.nwm-land'), routes = node.querySelector('.nwm-routes');
  const regions = new Map();
  const flags = new AbortController();
  const listen = (target, type, fn, options) => target.addEventListener(type, fn, { ...options, signal: flags.signal });
  const names = ['zh-CN','en'].map(lang => typeof Intl.DisplayNames==='function' ? new Intl.DisplayNames(lang, { type:'region' }) : {of:code=>code});
  const english = () => document.documentElement.lang.startsWith('en');
  for (const entry of world || []) {
    if (!entry.d || !entry.id) continue;
    const path = svgTag('path');
    path.setAttribute('d', entry.d);
    path.dataset.nwmIso = entry.id;
    if (!hero || onCountry) {
      const title = svgTag('title');
      path.append(title);
    }
    land.append(path);
    regions.set(entry.id, { path, entry });
  }
  listen(land,'pointerover',e => {
    const id = e.target.dataset.nwmIso;
    if (!id || !e.target.firstChild) return;
    e.target.firstChild.textContent = names[Number(english())].of(id);
  });
  if (hero && onCountry) {
    node.classList.add('nwm-linked');
    listen(land,'click',e => {
      const id = e.target.dataset.nwmIso;
      if (id) onCountry(id);
    });
  }
  let selected = 0, area, width = 0, height = 0, zoom = 1, scale = 1, x = 0, y = 0;
  let minus, plus, home, moved = false;
  function button(parent, className, html, fn) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = className; b.innerHTML = html;
    listen(b, 'click', fn);
    parent.append(b);
    return b;
  }
  const cityClick = index => {
    const [city,,id] = ports[index];
    node.select(city, id);
    onCity?.(city);
  };
  const pins = ports.map(([zh,en], i) => {
    const pin = button(node, 'nwm-pin', '<i></i><b>' + copy(zh,en) + '</b>', () => cityClick(i));
    pin.dataset.port = i;
    return pin;
  });
  const card = button(node, 'nwm-card', '', () => cityClick(selected));
  const arrow = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19 19 5M5 5h14v14"/></svg>';
  function fly() {
    routes.replaceChildren();
    pins.forEach((pin, i) => pin.setAttribute('aria-pressed', String(i === selected)));
    card.hidden = selected < 0;
    if (selected < 0) return;
    const [zh,en,,tx,ty] = ports[selected];
    card.innerHTML = '<b>' + copy(zh,en) + arrow + '</b><span class="nwc-postcard" data-place="' + zh + '"></span>';
    ports.forEach(([,,,ax,ay], i) => {
      if (i === selected) return;
      const bend = (i === 3 || selected === 3 ? .23 : -.16);
      const cx = (tx + ax)/2 + bend*(ay - ty)*Math.sign(tx - ax);
      const cy = (ty + ay)/2 + bend*Math.abs(tx - ax);
      const path = svgTag('path');
      path.setAttribute('d', 'M' + ax + ',' + ay + 'Q' + cx + ',' + cy + ' ' + tx + ',' + ty);
      path.setAttribute('pathLength','1');
      routes.append(path);
      const light = path.cloneNode();
      light.style.animationDelay = (-i * 1.93) + 's';
      routes.append(light);
    });
  }
  function draw() {
    if (!width || !height) return;
    if (!hero) {
      const dx = Math.max(0,(width - 1000*scale)/2), dy = Math.max(0,(height - 490*scale)/2);
      x = clamp(x,width - 1000*scale - dx,dx);
      y = clamp(y,height - 490*scale - dy,dy);
      minus.disabled = zoom <= .56001;
      plus.disabled = zoom >= 6;
      home.hidden = !moved;
    }
    plane.style.width = 1000*scale + 'px';
    plane.style.height = 490*scale + 'px';
    plane.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    ports.forEach(([,,,a,b],i) => {
      const left = x+a*scale, top = y+b*scale, pin = pins[i];
      pin.hidden = left < 0 || top < 0 || left > width || top > height;
      pin.style.left = left + 'px'; pin.style.top = top + 'px';
      pin.classList.toggle('nwm-compact', scale < .52 && i !== selected && (i === 0 || i === 2));
      pin.classList.toggle('nwm-inward', left > width - 82 && i !== 2);
    });
    if (selected < 0 || pins[selected].hidden) { card.hidden = true; return; }
    const [,,,a,b] = ports[selected], left = x+a*scale, top = y+b*scale;
    card.hidden = false;
    const w = card.offsetWidth, h = card.offsetHeight, gap = clamp(width*.035,23,36);
    if (!w) return;
    const prefer = selected === 3 || selected === 1;
    const sides = prefer ? [true,false] : [false,true];
    const centers = selected === 2 ? [.9,.41,.1] : [.41,.9,.1];
    for (const bottom of sides) {
      const cy = bottom ? top+gap : top-h-gap;
      if (cy < 4 || cy+h > height-4) continue;
      for (const fraction of centers) {
        const cx = clamp(left - w*fraction, 8, width-w-8);
        if (ports.some(([,,,u,v],i) => i !== selected && x+u*scale > cx-18 && x+u*scale < cx+w+18 &&
            y+v*scale > cy-23 && y+v*scale < cy+h+19)) continue;
        card.style.left = cx + 'px';
        card.style.top = cy + 'px';
        card.style.setProperty('--tip',clamp(left-cx,18,w-18) + 'px');
        card.classList.toggle('nwm-below',bottom);
        return;
      }
    }
    card.hidden = true;
  }
  function reset() {
    width = node.clientWidth; height = node.clientHeight;
    node.classList.toggle('nwm-compact',height<=430||width<=620);
    node.classList.toggle('nwm-small',height<=322||width<=445);
    moved = false; zoom = 1;
    scale = Math.min(width / (hero ? 510 : 516), height / (hero ? 296 : 358));
    x = width*(hero ? .522 : .5) - 648*scale;
    y = height*(hero ? .462 : .407) - 162.48*scale;
    draw();
  }
  function magnify(value, u = width/2, v = height/2) {
    const z = clamp(value,.56,6), factor = z/zoom;
    x = u - (u-x)*factor; y = v - (v-y)*factor;
    scale *= factor; zoom = z; moved = true;
    draw();
  }
  node.select = (city = '', id = '') => {
    const index = ports.findIndex(p => p[0] === city || p[1] === city);
    const next = !city && !id ? 0 : index;
    area?.path.classList.remove('nwm-active');
    area = index === -1 && id ? regions.get(id) : null;
    area?.path.classList.add('nwm-active');
    if (selected !== next) { selected = next; fly(); }
    if (!hero && width && height) {
      const [a,b] = selected >= 0 ? ports[selected].slice(3) : [area?.entry.x,area?.entry.y];
      if (Number.isFinite(a) && Number.isFinite(b) && (x+a*scale < 20 || x+a*scale > width-20 || y+b*scale < 20 || y+b*scale > height-20)) {
        x = width/2 - a*scale; y = height/2 - b*scale; moved = true;
      }
    }
    draw();
  };
  node.reset = reset;
  if (!hero) {
    node.tabIndex = 0;
    node.setAttribute('role','region');
    const describe = () => node.setAttribute('aria-label', english() ?
      'Job map. Arrow keys pan, plus and minus zoom, Home resets the view.' :
      '职位地图。按方向键平移，加减键缩放，Home 键复位。');
    describe();
    listen(node,'focus',describe);
    const controls = document.createElement('div');
    controls.className = 'nwm-controls';
    node.append(controls);
    const icon = (d, zh, en) => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="' + d + '"/></svg><span class="nwm-sr">' + copy(zh,en) + '</span>';
    home = button(controls,'nwm-home',icon('M4 11a8 8 0 1 1 1 5M4 4v7h7','复位','Reset map'),reset);
    plus = button(controls,'nwm-plus',icon('M3 12h18M12 3v18','放大','Zoom in'),() => magnify(zoom*1.32));
    minus = button(controls,'nwm-minus',icon('M3 12h18','缩小','Zoom out'),() => magnify(zoom/1.32));
    const fingers = new Map();
    let dragging = false, anchor;
    const local = e => {
      const box = node.getBoundingClientRect();
      return {x:e.clientX-box.left, y:e.clientY-box.top};
    };
    function center() {
      const [a,b=a] = fingers.values();
      return { x:(a.x+b.x)/2, y:(a.y+b.y)/2, span:Math.hypot(a.x-b.x,a.y-b.y) };
    }
    listen(node,'pointerdown',e => {
      if (e.button || e.target.closest('button')) return;
      fingers.set(e.pointerId,local(e));
      node.setPointerCapture(e.pointerId);
      anchor = center(); dragging = fingers.size > 1;
    });
    listen(node,'pointermove',e => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId,local(e));
      const next = center();
      const dx = next.x-anchor.x, dy = next.y-anchor.y;
      if (!dragging && Math.hypot(dx,dy)<4) return;
      node.classList.add('nwm-grab'); moved = dragging = true;
      x += dx; y += dy;
      if (anchor.span && next.span) magnify(zoom*next.span/anchor.span,next.x,next.y);
      else draw();
      anchor = next;
    });
    function release(e) {
      if (!fingers.delete(e.pointerId)) return;
      if (fingers.size) { anchor = center(); return; }
      node.classList.remove('nwm-grab');
      if (dragging || e.type !== 'pointerup') return;
      const id = document.elementFromPoint(e.clientX,e.clientY)?.dataset.nwmIso;
      if (id && regions.has(id)) { node.select('',id); onCountry?.(id); }
    }
    for (const evt of ['pointerup','pointercancel','lostpointercapture']) listen(node,evt,release);
    listen(node,'wheel',e => {
      if ((!e.ctrlKey && height < 480) || !e.deltaY) return;
      e.preventDefault();
      const p = local(e);
      magnify(zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode ? 14 : 1),-130,130)*.00185),p.x,p.y);
    }, {passive:false});
    listen(node,'keydown',e => {
      if (e.target !== node) return;
      if (e.key === '+' || e.key === '=') magnify(zoom*1.32);
      else if (e.key === '-') magnify(zoom/1.32);
      else if (e.key === 'Home') reset();
      else if (e.key.startsWith('Arrow')) {
        x += (e.key === 'ArrowLeft' ? 70 : e.key === 'ArrowRight' ? -70 : 0);
        y += (e.key === 'ArrowUp' ? 70 : e.key === 'ArrowDown' ? -70 : 0);
        moved = true; draw();
      } else return;
      e.preventDefault();
    });
  }
  fly();
  function language() {
    if (!node.isConnected) return;
    for(const label of node.querySelectorAll('.nwm-zh,.nwm-en')){
      label.hidden=label.matches('.nwm-en')!==english();
    }
    if(!hero)node.setAttribute('aria-label',english()?'Job map. Arrow keys pan, plus and minus zoom, Home resets the view.':'职位地图。按方向键平移，加减键缩放，Home 键复位。');
    draw();
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(reset) : null;
  if (observer) observer.observe(node);
  else {
    listen(window,'resize',reset);
    queueMicrotask(reset);
  }
  const langObserver = new MutationObserver(language);
  langObserver.observe(document.documentElement,{attributeFilter:['lang']});
  node.destroy = () => { observer?.disconnect(); langObserver.disconnect(); flags.abort(); };
  if (signal?.aborted) node.destroy();
  else signal?.addEventListener('abort', node.destroy, {once:true});
  return node;
}

(() => {
  'use strict';
  const M = globalThis.FunscriptModel, vscode = acquireVsCodeApi();
  const $ = id => document.getElementById(id);
  const viewport = $('viewport'), spacer = $('spacer'), canvas = $('canvas'), stage = $('stage');
  const {LEFT, RIGHT, ROW, zoomBounds} = globalThis.FunscriptLayout;
  const {createRenderer, formatTime} = globalThis.FunscriptRenderer;
  const draw = createRenderer(canvas, viewport);
  const saved = vscode.getState() || {};
  let wrap = false, preferredPps = null, pps = null;
  let points = [], duration = 0, minimum = 10, limit = 400, initial = 20, loaded = false, error = '', raf = 0, lastW = 0, overCount = 0, underCount = 0;
  function countWarnings() {
    overCount = 0; underCount = 0;
    for (let i=1;i<points.length;i++) {
      const kind = M.classify(M.speed(points[i-1],points[i]),minimum,limit);
      if (kind === 'under') underCount++;
      if (kind === 'over') overCount++;
    }
  }
  let restore = Number.isFinite(saved.time) ? Math.max(0,saved.time) : 0;
  const plotW = () => Math.max(1, viewport.clientWidth - LEFT - RIGHT);
  const span = () => plotW() / (pps || 1) * 1000;
  const scrollTime = () => wrap ? Math.floor(viewport.scrollTop / ROW) * span() : viewport.scrollLeft / (pps || 1) * 1000;
  const bounds = () => zoomBounds(plotW(), duration);
  // Scroll position is per editor; the extension host owns shared wrap and zoom.
  function persist() { if (loaded && !error && points.length) vscode.setState({time: scrollTime()}); }
  function publish(patch) { vscode.postMessage({type:'updateViewPreferences',...patch}); }
  function applyPreferences(m) {
    const nextWrap = typeof m.wrap === 'boolean' ? m.wrap : wrap;
    const nextPps = m.pps === null || (Number.isFinite(m.pps) && m.pps > 0) ? m.pps : preferredPps;
    if (nextWrap === wrap && nextPps === preferredPps) return;
    const time = scrollTime();
    wrap = nextWrap; preferredPps = nextPps;
    layout();
    if (loaded && !error && points.length) goTime(time);
    persist(); schedule();
  }
  function schedule() { if (!raf) raf=requestAnimationFrame(() => {raf=0; draw({wrap, points, duration, minimum, limit, plotWidth: plotW(), timeSpan: span(), scrollTime: scrollTime(), loaded, error});}); }
  function layout() {
    viewport.classList.toggle('wrap', wrap);
    $('wrap').textContent = `Wrap: ${wrap ? 'On' : 'Off'}`;
    $('wrap').setAttribute('aria-pressed', String(wrap));
    if (!loaded || error || !points.length) {
      spacer.style.width='1px'; spacer.style.height='1px'; $('scale').textContent=''; $('stats').textContent=''; schedule(); return;
    }
    for (let pass=0;pass<2;pass++) {
      // File-specific and viewport limits must not overwrite the shared requested zoom.
      pps=M.clamp(preferredPps ?? plotW()/initial,...bounds());
      if (wrap) {spacer.style.width='1px'; spacer.style.height=`${M.rowCount(duration,span())*ROW}px`;}
      else {spacer.style.width=`${Math.ceil(Math.max(viewport.clientWidth, LEFT+duration/1000*pps+RIGHT))}px`; spacer.style.height='1px';}
    }
    lastW = plotW();
    $('scale').textContent=`${(span()/1000).toLocaleString(undefined,{maximumFractionDigits:2})} s / ${wrap?'row':'screen'}`;
    $('stats').textContent=`${points.length.toLocaleString()} points · ${formatTime(duration)} · ${underCount} too slow · ${overCount} too fast`;
    schedule();
  }
  function goTime(t, y=0) {
    if (wrap) viewport.scrollTop = Math.floor(Math.max(0,t)/span())*ROW-y;
    else viewport.scrollLeft = Math.max(0,t)/1000*pps;
  }
  function toggleWrap() {
    const time=scrollTime(); wrap=!wrap; layout();
    if (loaded && !error && points.length) goTime(time);
    publish({wrap}); persist(); schedule();
  }
  function zoom(factor, px, py, reset=false) {
    if (!loaded || error || !points.length) return;
    const x=M.clamp(px-LEFT,0,plotW());
    const contentY=viewport.scrollTop+py;
    const row=Math.max(0, Math.floor(contentY/ROW));
    const anchor=wrap ? row*span()+x/pps*1000 : scrollTime()+x/pps*1000;
    const withinRow=contentY-row*ROW;
    preferredPps=reset?null:M.clamp(pps*factor,...bounds()); layout();
    if (wrap) goTime(Math.min(duration,anchor),py-withinRow);
    else viewport.scrollLeft=anchor/1000*pps-x;
    publish({pps:preferredPps}); persist(); schedule();
  }
  viewport.addEventListener('scroll',()=>{persist();schedule();},{passive:true});
  viewport.addEventListener('wheel',event=>{
    if (!loaded||error||!points.length) return;
    const unit=event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1;
    const dx=event.deltaX*unit,dy=event.deltaY*unit;
    if (event.ctrlKey||event.metaKey) {
      event.preventDefault(); const r=viewport.getBoundingClientRect();zoom(Math.exp(-M.clamp(dy||dx,-300,300)*.0025),event.clientX-r.left,event.clientY-r.top);
    } else if (event.shiftKey) {
      event.preventDefault(); const d=Math.abs(dx)>Math.abs(dy)?dx:dy;
      if (wrap) viewport.scrollTop+=d; else viewport.scrollLeft+=d;
    } else if (!wrap && dx!==0) {
      event.preventDefault();viewport.scrollLeft+=dx;
    }
  },{passive:false});
  $('wrap').addEventListener('click',toggleWrap);
  const centerZoom=(factor,reset=false)=>zoom(factor,LEFT+plotW()/2,viewport.clientHeight/2,reset);
  $('in').addEventListener('click',()=>centerZoom(1.3)); $('out').addEventListener('click',()=>centerZoom(1/1.3)); $('reset').addEventListener('click',()=>centerZoom(1,true));
  window.addEventListener('message',({data:m})=>{
    if (m.type==='toggleWrap') toggleWrap();
    if (m.type==='viewPreferences') applyPreferences(m);
    if (m.type==='config') {
      [minimum,limit]=M.speedBounds(m.minimumSpeed,m.speedLimit);initial=M.clamp(Number(m.initialSecondsPerScreen)||20,.25,7200);
      countWarnings(); $('minimum').textContent=String(minimum);$('under').textContent=`0 < v < ${minimum}`;$('limit').textContent=String(limit);$('over').textContent=`> ${limit}`;layout();
    }
    if (m.type==='document') {
      const t=loaded?scrollTime():restore; loaded=true;error=m.error||'';points=m.actions||[];duration=points.at(-1)?.at||0;countWarnings();
      $('notice').textContent=error?`Cannot preview file.\n${error}`:points.length?'':'No action points.';$('notice').hidden=!error&&points.length>0;
      layout();goTime(t);persist();schedule();
    }
  });
  new ResizeObserver(()=>{const t=wrap&&lastW&&pps?Math.floor(viewport.scrollTop/ROW)*lastW/pps*1000:scrollTime();layout();if(wrap&&loaded&&!error&&points.length)goTime(t);schedule();}).observe(stage);
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class','style']});
  vscode.postMessage({type:'ready'});
})();

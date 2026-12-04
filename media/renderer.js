(() => {
  'use strict';
  const M = globalThis.FunscriptModel;
  const {LEFT, RIGHT, ROW} = globalThis.FunscriptLayout;
  function formatTime(ms) {
    const seconds=ms/1000;
    if (seconds < 60) return `${Number(seconds.toFixed(3))}s`;
    const h=Math.floor(seconds/3600), m=Math.floor(seconds/60)%60, s=seconds%60;
    return `${h ? `${h}:` : ''}${h?String(m).padStart(2,'0'):m}:${s.toFixed(3).replace(/\.?0+$/,'').padStart(s<10?2:0,'0').replace(/^(\d)(\.)/,'0$1$2')}`;
  }
  function createRenderer(canvas, viewport) {
    const ctx = canvas.getContext('2d');
    const theme = name => getComputedStyle(document.body).getPropertyValue(name).trim();
    function draw({wrap, points, duration, minimum, limit, plotWidth, timeSpan, scrollTime, loaded, error}) {
      const w=viewport.clientWidth,h=viewport.clientHeight,dpr=window.devicePixelRatio||1;
      if (!w || !h) return;
      if (canvas.width!==Math.round(w*dpr) || canvas.height!==Math.round(h*dpr)) {canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
      canvas.style.width=`${w}px`;canvas.style.height=`${h}px`;
      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,w,h);
      if (!loaded || error || !points.length) return;
      const fg=theme('--vscode-editor-foreground')||'#aaa', muted=theme('--vscode-descriptionForeground')||fg;
      const grid=theme('--vscode-editorIndentGuide-background1')||theme('--vscode-panel-border')||fg;
      ctx.font=`11px ${theme('--vscode-editor-font-family')||'monospace'}`;
      const width=plotWidth;
      if (wrap) {
        const first=Math.floor(viewport.scrollTop/ROW), end=Math.min(M.rowCount(duration,timeSpan),Math.ceil((viewport.scrollTop+h)/ROW));
        for (let i=first;i<end;i++) drawRow(i*timeSpan,(i+1)*timeSpan,i*ROW-viewport.scrollTop,ROW,width,fg,muted,grid,points,minimum,limit);
      } else drawRow(scrollTime,scrollTime+timeSpan,0,h,width,fg,muted,grid,points,minimum,limit);
    }
    function drawRow(start,end,y,height,width,fg,muted,grid,points,minimum,limit) {
      const top=y+18, bottom=Math.max(top+1,y+height-32), right=LEFT+width;
      const X=t=>LEFT+(t-start)/(end-start)*width, Y=p=>bottom-(bottom-top)*p/100;
      ctx.save(); ctx.beginPath(); ctx.rect(0,y,right+RIGHT,height);ctx.clip();
      ctx.lineWidth=1;ctx.strokeStyle=grid;ctx.fillStyle=muted;ctx.textBaseline='middle';ctx.textAlign='right';
      for (const p of [0,25,50,75,100]) {
        const yy=Y(p);ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(LEFT,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.globalAlpha=1;ctx.fillText(String(p),LEFT-6,yy);
      }
      const step=M.tickStep(end-start,width);
      ctx.textAlign='center';
      for (let t=Math.ceil(start/step)*step;t<=end+1e-6;t+=step) {
        const x=X(t);ctx.globalAlpha=.4;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();ctx.globalAlpha=1;
        if (x>=LEFT+18&&x<=right-18) ctx.fillText(formatTime(t),x,bottom+15);
      }
      ctx.textAlign='left';ctx.fillText(formatTime(start),LEFT,top-9);
      ctx.textAlign='right';ctx.fillText(formatTime(end),right,top-9);
      ctx.save();ctx.beginPath();ctx.rect(LEFT,top-3,width,bottom-top+6);ctx.clip();ctx.lineCap='round';
      const from=M.lowerBound(points,start), last=M.lowerBound(points,end);
      for (let i=Math.max(0,from-1);i<points.length-1&&points[i].at<end;i++) {
        const a=points[i],b=points[i+1],piece=M.clip(a,b,start,end);if(!piece)continue;
        const style=M.style(M.speed(a,b),minimum,limit);ctx.strokeStyle=style.color;ctx.lineWidth=style.width;ctx.beginPath();ctx.moveTo(X(piece[0].at),Y(piece[0].pos));ctx.lineTo(X(piece[1].at),Y(piece[1].pos));ctx.stroke();
      }
      // Show actual points, not synthetic points at line-wrap boundaries.
      ctx.fillStyle=fg;ctx.globalAlpha=.8;
      if (last-from<width*2) for(let i=from;i<points.length&&points[i].at<=end;i++){ctx.beginPath();ctx.arc(X(points[i].at),Y(points[i].pos),2,0,Math.PI*2);ctx.fill();}
      ctx.restore();ctx.restore();
    }
    return draw;
  }
  globalThis.FunscriptRenderer = {createRenderer, formatTime};
})();

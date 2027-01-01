/* Cópia de d27/modelos.js (fundos, letras e peças dos carrosséis), com as peças abertas para a capa dos Reels. */
/* =========================================================================
   Motor D27 — modelos do Canva (V4, dez/2026)
   Cada layout desenha um slide a partir de campos de texto + fotos.
   Medidas tiradas do Canva do Daniel (página 3240 px ÷ 3 = 1080 px).
   ========================================================================= */
'use strict';
(function(){
const FONTES = [
  ['BCOND','bcond-300',300],['BCOND','bcond-400',400],['BCOND','bcond-600',600],['BCOND','bcond-700',700],
  ['BARLOW','barlow-400',400],['BARLOW','barlow-700',700],['BARLOW','barlow-400i',400,'italic'],['BARLOW','barlow-700i',700,'italic'],
  ['BSC2','bsc-400',400],['BSC2','bsc-700',700],['BSC2','bsc-400i',400,'italic'],['BSC2','bsc-700i',700,'italic'],
  ['BEBAS','bebas-400',400],['MONT','mont-800',800],
];
async function carregaFontes(){
  await Promise.all(FONTES.map(async ([fam,arq,w,st])=>{
    try{ const f=new FontFace(fam,`url(assets/${arq}.woff2)`,{weight:String(w),style:st||'normal'}); await f.load(); document.fonts.add(f); }catch(e){}
  }));
  CACHE.clear();
}
const AMARELO = ['#FFCF8E','#FBA122'];     // degradê dos destaques (o mesmo do modo Twitter)
const AMARELO_CLARO = ['#F2A23A','#D06A00']; // degradê dos destaques em fundo claro
const CHIP = '#FFB21D';                   // etiqueta amarela
const FRACAS = new Set('a à ao aos as às o os e é de da das do dos em na nas no nos num numa um uma uns umas para pra pro por pela pelo pelas pelos com sem que se sua seu suas seus meu minha te me lhe nem ou mas como mais muito já até sobre entre isso esse essa este esta'.split(' '));

/* ---------------- medida e quebra equilibrada (genérico, por família) ---------------- */
const MC = document.createElement('canvas').getContext('2d');
const CACHE = new Map();
function fonte(st, s){ return `${st.it?'italic ':''}${st.b?st.wb:st.wn} ${s}px ${st.fam}`; }
function mede(t, b, s, st){
  const k = st.fam+st.wn+st.wb+(st.it?1:0)+st.ls+(st.caps?'C':'')+'|'+t+'|'+b+'|'+s;
  let v = CACHE.get(k);
  if (v===undefined){ MC.font = fonte({...st,b}, s); try{ MC.letterSpacing = (st.ls*s)+'px'; }catch(e){} v = MC.measureText(st.caps?t.toUpperCase():t).width; CACHE.set(k,v); }
  return v;
}
function costura(txt){
  let b=false, c=false, out='';
  for (let i=0;i<txt.length;i++){
    if (txt.startsWith('**',i)){ b=!b; out+='**'; i++; continue; }
    if (txt.startsWith('==',i)){ c=!c; out+='=='; i++; continue; }
    if (txt[i]==='\n'){ out += (b?'**':'')+(c?'==':'')+'\n'+(c?'==':'')+(b?'**':''); continue; }
    out += txt[i];
  }
  return out;
}
let SPAN=0;
function palavras(linha){
  const out=[]; let cur=[], b=false, c=false, buf='';
  const fecha=()=>{ if(buf){ cur.push({t:buf,b,c,s:(b||c)?SPAN:0}); buf=''; } };
  for (let i=0;i<linha.length;i++){
    if (linha.startsWith('**',i)){ fecha(); b=!b; SPAN++; i++; continue; }
    if (linha.startsWith('==',i)){ fecha(); c=!c; SPAN++; i++; continue; }
    const ch=linha[i];
    if (/\s/.test(ch)){ fecha(); if(cur.length){ out.push(cur); cur=[]; } continue; }
    buf+=ch;
  }
  fecha(); if (cur.length) out.push(cur);
  return out;
}
function paragrafos(txt){
  return costura(String(txt||'').trim()).split(/\n\s*\n/).map(p=>p.split('\n').map(l=>palavras(l.trim())).filter(l=>l.length)).filter(p=>p.length);
}
function quebra(ws, s, maxW, st, cheio){
  const n=ws.length, esp=mede(' ',false,s,st);
  const lw=ws.map(w=>w.reduce((a,r)=>a+mede(r.t,st.tudoB||r.b,s,st),0));
  const best=new Array(n+1).fill(Infinity), prev=new Array(n+1).fill(-1); best[0]=0;
  const txt=w=>w.map(r=>r.t).join('');
  for (let j=1;j<=n;j++){
    let w=0;
    for (let i=j-1;i>=0;i--){
      w += lw[i] + (i<j-1?esp:0);
      if (w>maxW && i<j-1) break;
      const ultima=j===n, nw=j-i; let c;
      if (!ultima){
        const f=(maxW-w)/maxW; c = (cheio?60:100)*f*f;
        const fim=txt(ws[j-1]).toLowerCase().replace(/[.,;:!?…"”)]+$/,'');
        if (FRACAS.has(fim)) c+=22;
        const a=ws[j-1][ws[j-1].length-1], z=ws[j][0]; if (a.s && a.s===z.s) c+=14;
        if (/\d$/.test(fim)) c+=40;
        if (/\$$/.test(fim)) c+=400;   // não separa US$ do número
        if (nw===1 && n>2) c+=12;
      } else {
        c=0; if (nw===1 && n>1) c+=90;
        const r=w/maxW; if (st.tit){ if (r<.5 && n>2) c+=(.5-r)*200; } else if (r<.38 && n>3) c+=(.38-r)*160;
      }
      if (w>maxW) c+=10000;
      if (best[i]+c<best[j]){ best[j]=best[i]+c; prev[j]=i; }
    }
  }
  const L=[]; let j=n; while(j>0){ const i=prev[j]; L.unshift(ws.slice(i,j)); j=i; } return L;
}
/* Mede e desenha um bloco de texto. st = {fam, wn, wb, it, ls, caps, cor, corB, lh, s, min, tudoB, al:'l'|'r'|'c', par}
   Devolve {h, linhas, s}. Se ctx vier nulo, só mede. Reduz a letra até 'min' para caber em maxH. */
function bloco(ctx, txt, x, y, w, st, maxH){
  if (!txt || !String(txt).trim()) return {h:0, s:st.s, linhas:0};
  let s = st.s, lay;
  for (;;){
    lay = layout(txt, w, {...st, s});
    if (!maxH || lay.h <= maxH || s <= (st.min||st.s*0.75)) break;
    s -= Math.max(1, Math.round(s*0.04));
  }
  if (ctx){ pinta(ctx, lay, x, y, w, {...st, s});
    if (lay.lines.some(l=>l.viuva)) aviso('Uma palavra ficou sozinha numa linha: encurte ou troque uma palavra.');
    if (maxH && lay.h > maxH+4) aviso('O texto passou do espaço: encurte este slide.');
    else if (st.s && s < st.s*0.82) aviso('A letra precisou diminuir bastante: o texto está longo para este modelo.'); }
  return {h:lay.h, s, linhas:lay.lines.length};
}
const AV=[]; function aviso(t){ if (!AV.includes(t)) AV.push(t); }
// quebra um trecho; se sobrar uma palavra sozinha na última linha, tenta caixas um pouco mais estreitas (sobe/desce palavras)
function quebraBoa(seg, s, w, st){
  let L=quebra(seg, s, w, st, st.cheio);
  const viuva=X=>X.length>1 && X[X.length-1].length===1;
  if (!viuva(L)) return L;
  for (const k of [0.95,0.9,0.85,0.8]){ const T=quebra(seg, s, w*k, st, st.cheio); if (!viuva(T) && T.length<=L.length+1) return T; }
  return L;
}
function layout(txt, w, st){
  const ps=paragrafos(txt), lines=[];
  ps.forEach((p,pi)=>p.forEach(seg=>quebraBoa(seg, st.s, w, st).forEach((l,li,arr)=>lines.push({p:pi, ws:l, viuva: li===arr.length-1 && arr.length>1 && l.length===1}))));
  const lh=st.s*st.lh, gap=lh*(st.par??0.8);
  let y=0,last=-1; for (const l of lines){ if(last>=0 && l.p!==last) y+=gap; l.y=y; y+=lh; last=l.p; }
  const h = lines.length ? lines[lines.length-1].y + st.s*Math.max(1, Math.min(st.lh,1.2)) : 0;
  return {lines, h, lh};
}
// efeito nos títulos em caixa alta sobre fundo escuro/foto: 'vidro' | 'luz' | 'cromo' | '' (definido por carrossel)
let EFEITO='';
const claraCor = c => { const m=/^#?([0-9a-f]{6})$/i.exec(c||''); if(!m) return false; const n=parseInt(m[1],16); return (0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255 > 0.6; };
function pinta(ctx, lay, x, y, w, st){
  const s=st.s, esp=mede(' ',false,s,st);
  const fx = EFEITO && (st.tit||st.fam==='MONT') && st.caps && claraCor(st.cor) ? EFEITO : '';
  ctx.save(); ctx.textBaseline='alphabetic';
  try{ ctx.letterSpacing=(st.ls*s)+'px'; }catch(e){}
  const top = (st.lh<1 ? s*0.02 : (st.lh*s - s)/2) ;
  const escreve = (c, pe, ox, by) => {
    let k=0;
    while (k<pe.length){
      const p=pe[k]; if (p.esp){ k++; continue; }
      if (p.r.c){
        let e=k; while (e+1<pe.length && (pe[e+1].esp ? (pe[e+2] && !pe[e+2].esp && pe[e+2].r.c) : pe[e+1].r.c)) e++;
        const x0=ox+pe[k].x, x1=ox+pe[e].x+pe[e].lw;
        const g=c.createLinearGradient(x0,0,Math.max(x1,x0+1),0); const G=st.grad||AMARELO; g.addColorStop(0,G[0]); g.addColorStop(1,G[1]);
        for (let q=k;q<=e;q++){ const pp=pe[q]; if(pp.esp) continue; c.font=fonte({...st,b:st.tudoB||pp.r.b},s); c.fillStyle=g; c.fillText(st.caps?pp.r.t.toUpperCase():pp.r.t, ox+pp.x, by); }
        k=e+1;
      } else { c.font=fonte({...st,b:st.tudoB||p.r.b},s); c.fillStyle=(p.r.b&&!st.tudoB)?(st.corB||st.cor):st.cor; c.fillText(st.caps?p.r.t.toUpperCase():p.r.t, ox+p.x, by); k++; }
    }
  };
  for (const l of lay.lines){
    const pe=[]; let lx=0;
    l.ws.forEach((wd,wi)=>{ for (const r of wd){ const lw=mede(r.t,st.tudoB||r.b,s,st); pe.push({r,x:lx,lw}); lx+=lw; } if (wi<l.ws.length-1){ pe.push({esp:true,x:lx,lw:esp}); lx+=esp; } });
    const ox = st.al==='r' ? x+w-lx : st.al==='c' ? x+(w-lx)/2 : x;
    const by = Math.round(y + l.y + top + s*0.80);
    const A=entrada(); if (A && A.a<=0) continue;
    if (A){ ctx.save(); ctx.globalAlpha*=A.a; ctx.translate(0,(1-A.a)*s*0.4); }
    if (!fx){ escreve(ctx, pe, ox, by); if (A) ctx.restore(); continue; }
    // a linha é desenhada à parte, recebe a luz por cima só nas letras e volta com sombra
    const pad=Math.ceil(s*0.5), asc=s*0.86, alt=s*1.12;
    const oc=document.createElement('canvas'); oc.width=Math.ceil(lx+pad*2); oc.height=Math.ceil(alt+pad*2);
    const o=oc.getContext('2d'); o.textBaseline='alphabetic'; try{ o.letterSpacing=(st.ls*s)+'px'; }catch(e){}
    const bx=pad, bb=pad+asc; escreve(o, pe, bx, bb);
    const t0=pad+asc-s*0.74, t1=pad+asc+s*0.02;      // topo e pé das maiúsculas
    o.globalCompositeOperation='source-atop';
    if (fx==='vidro'){
      let g=o.createLinearGradient(0,t0,0,t1); g.addColorStop(0,'rgba(255,255,255,0.55)'); g.addColorStop(0.42,'rgba(255,255,255,0.08)'); g.addColorStop(0.5,'rgba(150,160,175,0.16)'); g.addColorStop(1,'rgba(120,130,150,0.30)');
      o.fillStyle=g; o.fillRect(0,0,oc.width,oc.height);
      g=o.createLinearGradient(0,t0,oc.width*0.35,t1); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.47,'rgba(255,255,255,0)'); g.addColorStop(0.5,'rgba(255,255,255,0.35)'); g.addColorStop(0.56,'rgba(255,255,255,0)'); g.addColorStop(1,'rgba(255,255,255,0)');
      o.fillStyle=g; o.fillRect(0,0,oc.width,oc.height);
    } else if (fx==='cromo'){
      const g=o.createLinearGradient(0,t0,0,t1); g.addColorStop(0,'rgba(255,255,255,0.35)'); g.addColorStop(0.48,'rgba(255,255,255,0.05)'); g.addColorStop(0.5,'rgba(60,70,85,0.42)'); g.addColorStop(0.62,'rgba(90,100,115,0.25)'); g.addColorStop(1,'rgba(255,255,255,0.18)');
      o.fillStyle=g; o.fillRect(0,0,oc.width,oc.height);
    } else if (fx==='luz'){
      const g=o.createLinearGradient(0,t0,0,t1); g.addColorStop(0,'rgba(255,255,255,0.35)'); g.addColorStop(0.5,'rgba(255,255,255,0)'); g.addColorStop(1,'rgba(255,214,170,0.22)');
      o.fillStyle=g; o.fillRect(0,0,oc.width,oc.height);
    }
    const dx=ox-bx, dy=by-bb;
    ctx.save();
    ctx.shadowColor='rgba(0,0,0,0.45)'; ctx.shadowBlur=s*0.22; ctx.shadowOffsetY=s*0.05; ctx.drawImage(oc,dx,dy);
    if (fx==='luz'){ ctx.shadowColor='rgba(255,170,80,0.75)'; ctx.shadowBlur=s*0.5; ctx.shadowOffsetY=0; ctx.globalAlpha*=0.8; ctx.drawImage(oc,dx,dy); }
    if (fx==='vidro'){ ctx.shadowColor='rgba(255,255,255,0.35)'; ctx.shadowBlur=s*0.3; ctx.shadowOffsetY=0; ctx.globalAlpha*=0.28; ctx.drawImage(oc,dx,dy); }
    ctx.restore();
    if (A) ctx.restore();
  }
  ctx.restore();
}

/* ---------------- estilos medidos no Canva ---------------- */
const E = {
  tituloCaps: (s=93)=>({tit:true, fam:'BCOND', wn:700, wb:700, tudoB:true, caps:true, ls:-0.016, lh:0.9, s, min:Math.round(s*0.7), par:0.3}),
  tituloMisto:(s=65)=>({tit:true, fam:'BCOND', wn:300, wb:700, ls:-0.045, lh:0.97, s, min:Math.round(s*0.75), par:0.4}),
  subtitulo:  (s=37)=>({fam:'BARLOW', wn:400, wb:700, ls:0, lh:1.46, s, min:Math.round(s*0.8), par:0.6}),
  corpo:      (s=34.5)=>({fam:'BSC2', wn:400, wb:700, ls:0, lh:1.22, s, min:Math.round(s*0.8), par:0.8}),
  etiqueta:   (s=50)=>({fam:'BEBAS', wn:400, wb:400, ls:-0.005, lh:0.9, s, caps:true}),
  item:       (s=45)=>({fam:'BCOND', wn:700, wb:700, tudoB:true, ls:-0.03, lh:0.97, s, min:34}),
  itemTexto:  (s=29)=>({fam:'BSC2', wn:400, wb:700, it:true, ls:0, lh:1.3, s, min:24}),
  palavra:    (s=155)=>({fam:'MONT', wn:800, wb:800, tudoB:true, caps:true, ls:-0.01, lh:1, s, min:90}),
};
const COR = {
  escuro:{bg:'bg-escuro', tx:'#FFFFFF', txB:'#FFFFFF', sub:'#FFFFFF', perfil:'#EEF1FF', ph:'#151517', claro:false},
  marrom:{bg:'bg-marrom', tx:'#FFFFFF', txB:'#FFFFFF', sub:'#FFFFFF', perfil:'#EEF1FF', ph:'#2E2720', claro:false},
  claro: {bg:'bg-claro',  tx:'#2E2C2F', txB:'#1A181B', sub:'#2E2C2F', perfil:'#5A5A5A', ph:'#E4E1DC', claro:true},
  amarelo:{bg:'bg-amarelo', tx:'#1A1006', txB:'#1A1006', sub:'#1A1006', perfil:'#3A2A10', ph:'#F2A23A', claro:true, amarelo:true},
};

/* ---------------- peças desenhadas ---------------- */
function rr(ctx,x,y,w,h,r){ r=Math.max(0,Math.min(r,w/2,h/2)); ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function cheia(ctx, im, env){ const k=Math.max(env.W/im.width, env.H/im.height), w=im.width*k, h=im.height*k; ctx.drawImage(im,(env.W-w)/2,(env.H-h)/2,w,h); }
function fundo(ctx, env, tema){ const T=COR[tema]; const im=env.IMG[T.bg]; if (im) cheia(ctx, im, env); else { ctx.fillStyle=T.claro?'#F3F3F2':'#0B0907'; ctx.fillRect(0,0,env.W,env.H); } }
// foto: cobre a área (x,y,w,h) com o enquadramento do slide (fx, fy, zoom)
/* Tratamento de cor da série: o mesmo "look" em todas as fotos do carrossel, para parecer uma produção só. */
let LOOK=''; const LOOKS={
  cinema:{f:'contrast(1.16) saturate(0.8) brightness(0.97)', c:[['multiply','rgb(196,226,236)'],['soft-light','rgba(255,140,55,0.55)']]},
  quente:{f:'contrast(1.08) saturate(1.1)', c:[['soft-light','rgba(255,135,40,0.6)'],['multiply','rgb(255,240,225)']]},
  pb:{f:'grayscale(1) contrast(1.2) brightness(1.02)', c:[]},
  suave:{f:'contrast(0.86) saturate(0.68) brightness(1.08)', c:[['soft-light','rgba(255,218,188,0.5)']]},
  noite:{f:'contrast(1.22) saturate(0.72) brightness(0.86)', c:[['multiply','rgb(178,196,236)'],['soft-light','rgba(30,60,120,0.35)']]},
};
const GRADE=new WeakMap();
function gradeia(im){
  const L=LOOKS[LOOK]; if (!L || !im) return im;
  let m=GRADE.get(im); if (!m){ m={}; GRADE.set(im,m); }
  if (m[LOOK]) return m[LOOK];
  const k=Math.min(1, 2200/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k);
  const x=c.getContext('2d'); try{ x.filter=L.f; }catch(e){} x.drawImage(im,0,0,c.width,c.height); x.filter='none';
  for (const [op,cor] of L.c){ x.globalCompositeOperation='source-atop'; const t=document.createElement('canvas'); t.width=c.width; t.height=c.height; const tx=t.getContext('2d'); tx.drawImage(c,0,0); tx.globalCompositeOperation=op; tx.fillStyle=cor; tx.fillRect(0,0,t.width,t.height); tx.globalCompositeOperation='destination-in'; tx.drawImage(c,0,0); x.globalCompositeOperation='copy'; x.drawImage(t,0,0); }
  x.globalCompositeOperation='source-over';
  if (im._pronto) c._pronto=true;
  return (m[LOOK]=c);
}
function foto(ctx, env, sl, slot, x, y, w, h, raio, tema){
  const im = gradeia(env.foto(sl, slot));
  ctx.save(); if (raio) { rr(ctx,x,y,w,h,raio); ctx.clip(); } else { ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip(); }
  if (im && im._pronto){ ctx.drawImage(im, x, y, w, h); }
  else if (im){
    const o = (slot==='r' ? sl : sl) ; // o recorte usa o mesmo enquadramento da foto (alinha com ela)
    const e=Math.max(w/im.width, h/im.height)*(o.zoom||1), dw=im.width*e, dh=im.height*e;
    ctx.drawImage(im, x+(w-dw)*(o.fx??.5), y+(h-dh)*(o.fy??.5), dw, dh);
  } else if (slot!=='r') {
    const T=COR[tema||'escuro']; ctx.fillStyle=T.ph; ctx.fillRect(x,y,w,h);
    ctx.fillStyle=T.claro?'#8D877F':'#8C7D6C'; ctx.font='700 34px BSC2, sans-serif'; ctx.textAlign='center';
    ctx.fillText('Toque para pôr a foto', x+w/2, y+h/2);
    if (sl.nota){ ctx.font='400 26px BSC2, sans-serif'; const n=sl.nota.length>60?sl.nota.slice(0,58)+'…':sl.nota; ctx.fillText(n, x+w/2, y+h/2+42); }
    ctx.textAlign='left';
  }
  ctx.restore();
  if (env.registraFoto && slot!=='r') env.registraFoto(sl, {x,y,w,h});
}
/* Desfoque atrás do texto: desfoca a foto só na área do texto, com borda suave
   (oval/retângulo arredondado do tamanho do bloco) e um véu escuro leve. */
function desfoque(ctx, env, x, y, w, h, opt={}){
  if (w<=0 || h<=0) return;
  const pad=opt.pad??46, X=Math.max(0,x-pad), Y=Math.max(0,y-pad), W=Math.min(env.W,x+w+pad)-X, H2=Math.min(env.H,y+h+pad)-Y;
  if (W<=0||H2<=0) return;
  const t=document.createElement('canvas'); t.width=W; t.height=H2; const c=t.getContext('2d');
  try{ c.filter=`blur(${opt.raio||16}px)`; }catch(e){}
  c.drawImage(ctx.canvas, X-14, Y-14, W+28, H2+28, -14, -14, W+28, H2+28);
  c.filter='none';
  if (opt.veu!==0){ c.fillStyle=`rgba(0,0,0,${opt.veu??0.22})`; c.fillRect(0,0,W,H2); }
  const m=document.createElement('canvas'); m.width=W; m.height=H2; const mc=m.getContext('2d');
  const f=Math.min(pad, 60);
  try{ mc.filter=`blur(${f*0.55}px)`; }catch(e){}
  mc.fillStyle='#000'; rr(mc, f*0.7, f*0.7, W-f*1.4, H2-f*1.4, Math.min(W,H2)*0.35); mc.fill();
  mc.filter='none';
  c.globalCompositeOperation='destination-in'; c.drawImage(m,0,0);
  ctx.drawImage(t, X, Y);
}
// animação do vídeo: cada linha de texto (e cada etiqueta/número) entra em sequência, subindo e aparecendo
let ANIM=null;   // {t: 0..1 do vídeo, n: contador de peças desenhadas no quadro}
function entrada(){ if (!ANIM) return null; const k=ANIM.n++; const ini=0.05+k*0.05, p=Math.max(0,Math.min(1,(ANIM.t-ini)/0.18)); const e=1-Math.pow(1-p,3); return {a:e, p}; }
let QUADRO=0;   // no vídeo, o granulado muda de posição a cada quadro (parece filme)
function grao(ctx, env, alfa=0.55){ const g=env.IMG['grao']; if (!g) return; ctx.save(); ctx.globalAlpha=alfa; if (QUADRO){ const dx=((QUADRO*397)%160)-80, dy=((QUADRO*251)%120)-60; ctx.drawImage(g, dx-80, env.H-g.height+dy-60, env.W+160, g.height+120); } else ctx.drawImage(g, 0, env.H-g.height, env.W, g.height); ctx.restore(); }
// escurecimento para texto sobre foto (substitui as "manchas" pretas do Canva)
function sombraBaixo(ctx, env, de, ate, forca=0.92){
  const g=ctx.createLinearGradient(0,de,0,ate); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.55,`rgba(0,0,0,${forca*0.75})`); g.addColorStop(1,`rgba(0,0,0,${forca})`);
  ctx.fillStyle=g; ctx.fillRect(0,de,env.W,env.H-de);
}
function sombraLado(ctx, env, lado='l', forca=0.75){
  const g=ctx.createLinearGradient(lado==='l'?0:env.W,0,lado==='l'?env.W*0.85:env.W*0.15,0);
  g.addColorStop(0,`rgba(0,0,0,${forca})`); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.fillRect(0,0,env.W,env.H);
}
// identificação pequena (avatar 49 px + nome + @), medida no Canva
function perfil(ctx, env, x, y, tema, opt={}){
  const T=COR[tema], a=opt.a||49, k=a/49;
  const png = env.IMG[T.claro ? 'perfil-p-claro' : 'perfil-p-escuro'];
  if (png && !opt.cargo && !opt.cor){ const w=260.7*k, h=73.3*k; ctx.drawImage(png, x-6*k, y-10*k, w, h); return; }
  if (!T.claro){ const g=ctx.createRadialGradient(x+a*2,y+a/2,4,x+a*2,y+a/2,a*3.2); g.addColorStop(0,'rgba(0,0,0,0.42)'); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.fillRect(x-a,y-a*2,a*6,a*5); }
  const im=env.IMG['avatar']; if (im) ctx.drawImage(im, x, y, a, a);
  const c=opt.cor||T.perfil, fs=13.9*k, tx=x+a+7*k;
  ctx.save(); ctx.textBaseline='alphabetic'; ctx.fillStyle=c;
  const nome = opt.cargo ? 'Comunicação & Criatividade' : 'Daniel Barboza';
  ctx.font=`700 ${fs}px BSC2`; ctx.fillText(opt.cargo?'':nome, tx, y+a*0.40);
  if (opt.cargo){ ctx.font=`400 ${fs}px BSC2`; ctx.fillText(nome, tx, y+a*0.40); }
  let ax=tx; const yy=y+a*0.40+fs*1.15;
  for (const [t,b] of [['@',0],['daniel',1],['barboza',0],['.pro',1]]){ ctx.font=`${b?700:400} ${fs}px BSC2`; ctx.fillText(t, ax, yy); ax+=ctx.measureText(t).width; }
  ctx.restore();
}
function perfilCentro(ctx, env, cy, tema){
  ctx.save(); ctx.font='700 13.9px BSC2'; const w=49+7+Math.max(ctx.measureText('@danielbarboza.pro').width, ctx.measureText('Comunicação & Criatividade').width); ctx.restore();
  perfil(ctx, env, Math.round(env.W/2-w/2), cy, tema);
}
// etiqueta amarela com texto em Bebas
function etiqueta(ctx, x, y, txt, s=50, opt={}){
  if (!txt) return 0;
  const A=ctx?entrada():null; if (A && A.a<=0) return s*1.32;
  if (A){ ctx.save(); ctx.globalAlpha*=A.a; ctx.translate(x, y); ctx.scale(0.85+0.15*A.a, 0.85+0.15*A.a); ctx.translate(-x, -y); const h=etiqueta._d(ctx,x,y,txt,s,opt); ctx.restore(); return h; }
  return etiqueta._d(ctx,x,y,txt,s,opt);
}
etiqueta._d=function(ctx, x, y, txt, s, opt){
  const st=E.etiqueta(s); const w=mede(String(txt).toUpperCase(),false,s,st), padX=s*0.34, h=s*1.32;
  const bx = opt.centro ? x - (w+padX*2)/2 : (opt.dir ? x-(w+padX*2) : x);
  ctx.save(); ctx.fillStyle=opt.cor||CHIP; rr(ctx,bx,y,w+padX*2,h,s*0.12); ctx.fill();
  ctx.font=`400 ${s}px BEBAS`; ctx.fillStyle=opt.tx||'#0A0A0A'; ctx.textBaseline='alphabetic'; try{ctx.letterSpacing=(st.ls*s)+'px';}catch(e){}
  ctx.fillText(String(txt).toUpperCase(), bx+padX, y+h*0.5+s*0.36); ctx.restore();
  return h;
}
function continua(ctx, env, tema){
  const T=COR[tema]; const n = T.claro ? 'seta-claro' : 'seta-escuro'; const im=env.IMG[n]; if (!im) return;
  const m = n==='seta-claro' ? {ow:573,l:28,r:571,t:50} : {ow:532,l:26,r:530,t:45};
  const k=im.width/m.ow, e=(504*0.349)/((m.r-m.l)*k);
  ctx.drawImage(im, Math.round(986-m.r*k*e), Math.round((env.H-195)-m.t*k*e), im.width*e, im.height*e);
}
function continuaTopo(ctx, env, tema){
  const T=COR[tema]; const n = T.claro ? 'seta-claro' : 'seta-escuro'; const im=env.IMG[n]; if (!im) return;
  const m = n==='seta-claro' ? {ow:573,l:28,r:571,t:50} : {ow:532,l:26,r:530,t:45};
  const k=im.width/m.ow, e=(504*0.349)/((m.r-m.l)*k);
  ctx.drawImage(im, Math.round(986-m.r*k*e), Math.round(78-m.t*k*e), im.width*e, im.height*e);
}
function legenda(ctx, env, tema, cx, top, esc=1){
  const T=COR[tema]; const im=env.IMG[T.claro?'legenda-claro':'legenda-escuro']; if (!im) return;
  const w=im.width*esc, h=im.height*esc; ctx.drawImage(im, Math.round(cx-w/2), Math.round(top-52*0.349*esc), w, h);
}
function rodape(ctx, env, sl, tema, ultimo, opt={}){
  if (ultimo) legenda(ctx, env, tema, opt.legX||env.W/2, opt.legY||(env.H-323), opt.legEsc||1);
  else if (!opt.semSeta) continua(ctx, env, tema);
}
// linha em L que liga o número da lista ao texto (degradê laranja)
function conector(ctx, x0, y0, x1, y1){
  ctx.save(); const g=ctx.createLinearGradient(x0,0,x1,0); g.addColorStop(0,'#F5921E'); g.addColorStop(1,'rgba(245,146,30,0.05)');
  ctx.strokeStyle=g; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x0,y1-10); ctx.quadraticCurveTo(x0,y1,x0+10,y1); ctx.lineTo(x1,y1); ctx.stroke(); ctx.restore();
}
function numero(ctx, x, y, n){
  const A=entrada(); if (A && A.a<=0) return {w:62,h:68};
  if (A){ ctx.save(); ctx.globalAlpha*=A.a; ctx.translate(x+31,y+34); ctx.scale(0.6+0.4*A.a,0.6+0.4*A.a); ctx.translate(-x-31,-y-34); const r=numero._d(ctx,x,y,n); ctx.restore(); return r; }
  return numero._d(ctx,x,y,n);
}
numero._d=function(ctx, x, y, n){
  const s=50.7, w=62, h=68; ctx.save(); ctx.fillStyle=CHIP; rr(ctx,x,y,w,h,8); ctx.fill();
  ctx.font=`400 ${s}px BEBAS`; ctx.fillStyle='#0A0A0A'; ctx.textAlign='center'; ctx.fillText(String(n).padStart(2,'0'), x+w/2, y+h*0.5+s*0.35); ctx.restore(); return {w,h};
}
// cartão dourado com ícone (página de chamada)
function icone(ctx, nome, x, y, w){
  ctx.save();
  const gl=ctx.createRadialGradient(x+w/2,y+w/2,w*0.3,x+w/2,y+w/2,w*0.85); gl.addColorStop(0,'rgba(255,170,40,0.35)'); gl.addColorStop(1,'rgba(255,170,40,0)'); ctx.fillStyle=gl; ctx.fillRect(x-w*0.4,y-w*0.4,w*1.8,w*1.8);
  const g=ctx.createLinearGradient(x,y,x+w,y+w); g.addColorStop(0,'#E9AE3B'); g.addColorStop(1,'#C98A1E'); ctx.fillStyle=g; rr(ctx,x,y,w,w,w*0.05); ctx.fill();
  ctx.fillStyle='#262321'; ctx.strokeStyle='#262321'; const c=x+w/2, m=y+w/2, u=w/10;
  ctx.beginPath();
  if (nome==='salvar'){ ctx.moveTo(c-2.4*u,m-3*u); ctx.lineTo(c+2.4*u,m-3*u); ctx.lineTo(c+2.4*u,m+3.2*u); ctx.lineTo(c,m+1.4*u); ctx.lineTo(c-2.4*u,m+3.2*u); ctx.closePath(); ctx.fill(); }
  else if (nome==='curtir'){ ctx.moveTo(c,m+3*u); ctx.bezierCurveTo(c-5.5*u,m-0.5*u,c-3*u,m-5*u,c,m-2*u); ctx.bezierCurveTo(c+3*u,m-5*u,c+5.5*u,m-0.5*u,c,m+3*u); ctx.fill(); }
  else if (nome==='comentar'){ ctx.ellipse(c,m-0.4*u,3.6*u,3*u,0,0,Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.moveTo(c-2.6*u,m+1.4*u); ctx.lineTo(c-3.6*u,m+3.6*u); ctx.lineTo(c-0.8*u,m+2.4*u); ctx.fill(); }
  else if (nome==='enviar'){ ctx.lineWidth=1.6*u; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.moveTo(c-3*u,m+3*u); ctx.quadraticCurveTo(c-2.6*u,m-1.4*u,c+1.4*u,m-1.4*u); ctx.stroke(); ctx.beginPath(); ctx.moveTo(c+0.6*u,m-3.4*u); ctx.lineTo(c+3.4*u,m-1.4*u); ctx.lineTo(c+0.6*u,m+0.6*u); ctx.closePath(); ctx.fill(); }
  else if (nome==='direct'){ ctx.moveTo(c-3.4*u,m-2.6*u); ctx.lineTo(c+3.6*u,m-2.6*u); ctx.lineTo(c+0.2*u,m+3.6*u); ctx.lineTo(c-0.6*u,m+0.2*u); ctx.closePath(); ctx.fill(); }
  else { ctx.arc(c-0.8*u,m-1.6*u,1.6*u,0,Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.ellipse(c-0.8*u,m+2.4*u,3*u,1.8*u,0,Math.PI,0); ctx.fill(); ctx.fillRect(c+2.4*u,m-2.2*u,0.8*u,3*u); ctx.fillRect(c+1.3*u,m-1.1*u,3*u,0.8*u); }
  ctx.restore();
}
function tablet(ctx, x, y, w, h){
  ctx.save();
  const sg=ctx.createRadialGradient(x+w/2,y+h+8,10,x+w/2,y+h+8,w*0.5); sg.addColorStop(0,'rgba(0,0,0,0.6)'); sg.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=sg; ctx.fillRect(x,y+h-40,w,120);
  const g=ctx.createLinearGradient(0,y,0,y+h); g.addColorStop(0,'#3A3A3C'); g.addColorStop(0.5,'#1C1C1E'); g.addColorStop(1,'#2C2C2E'); ctx.fillStyle=g; rr(ctx,x,y,w,h,42); ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.18)'; ctx.lineWidth=2; rr(ctx,x+1,y+1,w-2,h-2,41); ctx.stroke(); ctx.restore();
}

/* ---------------- layouts ---------------- */
const MX=108, CW=864;
const L = {};
// CAPA: foto inteira, título em caixa alta embaixo, subtítulo, perfil no topo
L['capa'] = { nome:'Capa com foto', grupo:'Carrossel', campos:['titulo','subtitulo'], foto:true,
  desenha(ctx, env, sl, tema, ultimo){
    foto(ctx, env, sl, 'f', 0, 0, env.W, env.H, 0, tema);
    sombraBaixo(ctx, env, env.H*0.40, env.H, 0.92);
    if (sl.estilo==='caso'){   // "gancho: explicação" vira título forte + linha de complemento; a identificação ganha contraste em foto clara
      const t=String(sl.titulo||''), k=sl.subtitulo?-1:t.search(/:\s/);
      if (k>0 && k<t.length-2){ const r=t.slice(k+1).trim(), j=r.search(/[^=*]/); sl={...sl, titulo:t.slice(0,k), subtitulo:r.slice(0,j)+r.charAt(j).toUpperCase()+r.slice(j+1)}; }
    }
    if (env.foto(sl,'f')) topoLegivel(ctx, env);
    const dir = false, al='l';   // texto sempre à esquerda, mesmo em JSON antigo que peça direita
    const ws = 620, xs = dir ? MX+CW-ws : MX;
    const sub = bloco(null, sl.subtitulo, xs, 0, ws, E.subtitulo());
    const fim = ultimo ? env.H-400 : env.H-250, ySub = fim-sub.h;   // no último slide o texto sobe para dar lugar ao "Leia a legenda"
    const TW = 740, xt = dir ? MX+CW-TW : MX;
    const tit = bloco(null, sl.titulo, xt, 0, TW, E.tituloCaps(93), 420);
    const yTit = ySub - 18 - tit.h;
    grao(ctx, env, 0.45);
    if (sl.desfoque!==false) desfoque(ctx, env, MX, yTit, CW, (ySub+sub.h)-yTit, {veu:0.18});
    bloco(ctx, sl.titulo, xt, yTit, TW, {...E.tituloCaps(93), cor:'#FFFFFF', al}, 420);
    bloco(ctx, sl.subtitulo, xs, ySub, ws, {...E.subtitulo(), cor:'#FFFFFF', al});
    perfil(ctx, env, MX, 75, 'escuro');
    rodape(ctx, env, sl, 'escuro', ultimo);
  }};
// destaque longo não destaca: acima de 5 palavras o amarelo vira negrito
const poupa = t => String(t||'').replace(/==([^=]+)==/g, (m,x)=> x.trim().split(/\s+/).length>5 ? '**'+x.replace(/\*\*/g,'')+'**' : m);
const forte = t => t.replace(/==([^=*]+)==/g, '==**$1**==');   // amarelo em letra fina some no celular
const suave = T => T.claro ? 'rgba(26,24,27,0.80)' : 'rgba(255,255,255,0.80)';   // o texto de apoio fica um tom abaixo do título
// dado em dinheiro, porcentagem ou milhar ganha cor e negrito quando o texto de apoio veio sem nenhum destaque
const DADO=/(?:US\$|R\$|€)\s?\d[\d.,]*\d?(?:\s(?:mil|milh(?:ão|ões)|bilh(?:ão|ões)))?|\d[\d.,]*\s?%|\d[\d.,]*\s(?:mil|milh(?:ão|ões)|bilh(?:ão|ões))(?![\p{L}])/gu;
const realca = t => { t=String(t||''); if (!t || /\*\*|==/.test(t)) return t; let n=0; return t.replace(DADO, m=> n++<2 ? '==**'+m+'**==' : m); };
const apoio = t => realca(forte(poupa(t)));
const ambar = T => T.amarelo ? ['#1A1006','#1A1006'] : T.claro ? ['#B35600','#B35600'] : AMARELO;   // em letra pequena, o amarelo claro some no fundo branco
// foto clara no topo engole o nome: escurece só o necessário
function topoLegivel(ctx, env){
  let f=0.55; try{ const d=ctx.getImageData(MX,60,300,90).data; let l=0; for (let i=0;i<d.length;i+=160) l+=d[i]*.3+d[i+1]*.59+d[i+2]*.11; l/=d.length/160; f = l<70 ? 0.2 : l>150 ? 0.72 : 0.55; }catch(e){}
  const g=ctx.createLinearGradient(0,0,0,270); g.addColorStop(0,`rgba(0,0,0,${f})`); g.addColorStop(.5,`rgba(0,0,0,${f*.75})`); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.fillRect(0,0,env.W,270);
}
// frase curta que puxa a próxima tela, com uma seta fina
function gancho(ctx, txt, x, y, cor, acento){
  if (!txt) return; const A=entrada(); if (A && A.a<=0) return;
  ctx.save(); if (A) ctx.globalAlpha*=A.a; ctx.font='700 30px BSC2'; ctx.textBaseline='alphabetic'; ctx.fillStyle=cor; const t=String(txt).replace(/\*\*|==/g,''); ctx.fillText(t, x, y);
  const x0=x+ctx.measureText(t).width+20, x1=x0+46, m=y-10; ctx.strokeStyle=acento; ctx.lineWidth=3; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); ctx.moveTo(x0,m); ctx.lineTo(x1,m); ctx.moveTo(x1-11,m-9); ctx.lineTo(x1,m); ctx.lineTo(x1-11,m+9); ctx.stroke(); ctx.restore();
}
// slide que recebe a outra metade da panorâmica: a foto continua atrás e o texto fica à esquerda, na mesma altura do texto da capa
function sobreFoto(ctx, env, sl, tema, ultimo){
  foto(ctx, env, sl, 'f', 0, 0, env.W, env.H, 0, tema); sombraBaixo(ctx, env, env.H*0.30, env.H, 0.94);
  topoLegivel(ctx, env);
  const x=MX, w=800, sa={...E.tituloMisto(65), wn:400, cor:'#FFFFFF', corB:'#FFFFFF'}, sb={...E.corpo(36), lh:1.3, cor:'rgba(255,255,255,0.86)', corB:'#FFFFFF'}, ti=forte(poupa(sl.titulo)), co=apoio(sl.corpo);
  const h1=bloco(null, ti, x, 0, w, sa, 330).h, h2=bloco(null, co, x, 0, w, sb, 260).h, he=sl.etiqueta?66+16:0;
  let y=env.H-(ultimo?400:250)-he-h1-(h2?22:0)-h2; grao(ctx, env, 0.45);
  if (sl.desfoque!==false) desfoque(ctx, env, x, y, w, he+h1+22+h2, {veu:0.18});
  if (he){ etiqueta(ctx, x, y, sl.etiqueta); y+=he; }
  bloco(ctx, ti, x, y, w, sa, 330); y+=h1+22; bloco(ctx, co, x, y, w, sb, 260);
  perfil(ctx, env, MX, 75, 'escuro'); rodape(ctx, env, sl, 'escuro', ultimo);
}
// MIOLO: etiqueta, título misto, foto no meio e texto de apoio embaixo. Mesma escala dos outros modelos (65 e 36), com respiro em volta.
L['miolo'] = { nome:'Texto, foto e texto (miolo)', grupo:'Carrossel', campos:['etiqueta','titulo','corpo','gancho'], foto:true,
  desenha(ctx, env, sl, tema, ultimo){
    if (sl.cheia) return sobreFoto(ctx, env, sl, tema, ultimo);
    const T=COR[tema], g=T.claro?AMARELO_CLARO:AMARELO; fundo(ctx, env, tema); perfil(ctx, env, MX, 83, tema);
    const x=MX, w=CW, y0=245, fim=env.H-(ultimo?370:sl.gancho?178:112), FMIN=ultimo?300:400, he=sl.etiqueta?66+14:0, ti=forte(poupa(sl.titulo)), co=apoio(sl.corpo);
    const sa=k=>({...E.tituloMisto(Math.round(65*k)), min:1, cor:T.tx, corB:T.txB, grad:g}), sb=k=>({...E.corpo(Math.round(36*k)), lh:1.3, min:1, cor:suave(T), corB:T.txB, grad:ambar(T)});
    let k=1, h1, h2, fh;
    for (;;){ h1=bloco(null, ti, x, 0, w, sa(k)).h; h2=bloco(null, co, x, 0, w-60, sb(k)).h; fh=fim-y0-he-h1-(h1?34:0)-h2-(h2?36:0); if (fh>=FMIN || k<=0.86) break; k-=0.02; }
    if (fh<FMIN-60) aviso('Texto demais para este slide: a foto ficou pequena. Encurte um dos dois textos.');
    fh=Math.max(200, Math.min(fh, 720)); let y=y0;
    if (he){ etiqueta(ctx, x, y, sl.etiqueta); y+=he; }
    if (h1){ bloco(ctx, ti, x, y, w, sa(k)); y+=h1+34; }
    foto(ctx, env, sl, 'f', x, y, sl._vaza ? env.W-x+VAZA : w, fh, 20, tema); y+=fh+36;   // "vaza": a foto passa da borda e termina no slide seguinte
    if (h2) bloco(ctx, co, x, y, w-60, sb(k));
    if (!ultimo) gancho(ctx, sl.gancho, x, env.H-98, T.txB, T.claro?'#E8960F':'#FFB21D');
    if (ultimo) legenda(ctx, env, tema, env.W/2, env.H-300); else continuaTopo(ctx, env, tema);
  }};
// FOTO INTEIRA: a foto é o fundo do slide todo, com etiqueta, título e texto embaixo, à esquerda
L['foto-inteira'] = { nome:'Foto no fundo inteiro, texto embaixo', grupo:'Carrossel', campos:['etiqueta','titulo','corpo'], foto:true,
  desenha(ctx, env, sl, tema, ultimo){ sobreFoto(ctx, env, sl, 'escuro', ultimo); }};
// PERGUNTA: último slide que se responde com uma letra. Etiqueta, pergunta, 2 ou 3 respostas e um pedido só.
L['pergunta'] = { nome:'Pergunta com respostas (final)', grupo:'Carrossel', campos:['etiqueta','titulo','itens','subtitulo'], foto:true, fotoOpcional:true, fotoNome:'Foto de fundo',
  desenha(ctx, env, sl, tema, ultimo){
    const im=env.foto(sl,'f'), cl=!im && COR[tema].claro, T=COR[im?'escuro':tema], x=MX, tx=cl?'#1A181B':'#FFFFFF';
    if (im){ foto(ctx, env, sl, 'f', 0, 0, env.W, env.H, 0, 'escuro'); sombraBaixo(ctx, env, -env.H*0.35, env.H, 0.92); topoLegivel(ctx, env); } else fundo(ctx, env, tema);
    perfil(ctx, env, x, 83, im?'escuro':tema);
    const op=listaItens(sl.itens).slice(0,3).map(o=>o.texto?`**${o.titulo}** ${o.texto}`:o.titulo), st={...E.tituloCaps(88), cor:tx, grad:T.claro?AMARELO_CLARO:AMARELO}, so={fam:'BSC2', wn:400, wb:700, ls:0, lh:1.2, s:42, min:32, par:.5, cor:tx, corB:tx, grad:ambar(T)}, sp={...E.subtitulo(36), lh:1.35, cor:cl?'rgba(26,24,27,.86)':'rgba(255,255,255,.88)', corB:tx, grad:ambar(T)};
    const ht=bloco(null, sl.titulo, x, 0, CW, st, 370).h, alt=op.map(o=>Math.max(100, bloco(null, o, x+126, 0, CW-160, so, 130).h+44)), hs=bloco(null, sl.subtitulo, x, 0, 780, sp, 160).h, he=sl.etiqueta?66+16:0, tot=he+ht+36+alt.reduce((a,b)=>a+b+16,0)+18+hs;
    let y=200+Math.max(0,(env.H-(ultimo?400:290)-200-tot)*.45);
    if (tot>env.H-(ultimo?515:480)) aviso('Texto demais para este slide: encurte a pergunta ou as respostas.');
    if (he){ etiqueta(ctx, x, y, sl.etiqueta); y+=he; }
    bloco(ctx, sl.titulo, x, y, CW, st, 370); y+=ht+36;
    op.forEach((o,k)=>{ const A=entrada(); if (A && A.a<=0){ y+=alt[k]+16; return; } ctx.save(); if (A) ctx.globalAlpha*=A.a;
      ctx.fillStyle = cl?'#FFFFFF':'rgba(255,255,255,.10)'; rr(ctx,x,y,CW,alt[k],14); ctx.fill(); ctx.strokeStyle = cl?'rgba(0,0,0,.10)':'rgba(255,255,255,.16)'; ctx.lineWidth=2; rr(ctx,x+1,y+1,CW-2,alt[k]-2,13); ctx.stroke();
      ctx.save(); rr(ctx,x,y,CW,alt[k],14); ctx.clip(); ctx.fillStyle=CHIP; ctx.fillRect(x,y,92,alt[k]); ctx.restore(); ctx.font='400 62px BEBAS'; ctx.fillStyle='#0A0A0A'; ctx.textAlign='center'; ctx.fillText('ABC'[k], x+46, y+alt[k]/2+22); ctx.restore();
      const h=bloco(null, o, x+126, 0, CW-160, so, 130).h; bloco(ctx, o, x+126, y+(alt[k]-h)/2, CW-160, so, 130); y+=alt[k]+16; });
    y+=18; bloco(ctx, sl.subtitulo, x, y, 780, sp, 160); rodape(ctx, env, sl, im?'escuro':tema, ultimo);
  }};
const VAZA=62;
// COR CHEIA: a virada, em página amarela e sem foto. Uma frase sozinha, com espaço em volta.
L['cor-cheia'] = { nome:'Cor cheia (virada)', grupo:'Carrossel', campos:['etiqueta','titulo','corpo'],
  desenha(ctx, env, sl, tema, ultimo){
    fundo(ctx, env, 'amarelo'); const x=MX, w=CW, tx='#17130C', g=[tx,tx];
    perfil(ctx, env, MX, 83, 'claro', {cor:tx});
    const curto=String(sl.titulo||'').trim().split(/\s+/).length<=16, sa=curto?{...E.tituloCaps(93), lh:0.97, cor:tx, grad:g}:{...E.tituloMisto(76), wn:400, lh:1.02, cor:tx, corB:tx, grad:g}, sb={...E.corpo(38), lh:1.32, cor:'rgba(23,19,12,0.86)', corB:tx, grad:g};
    const he=sl.etiqueta?66+18:0, h1=bloco(null, sl.titulo, x, 0, w, sa, 560).h, h2=bloco(null, sl.corpo, x, 0, 720, sb, 300).h, tot=he+h1+(h2?26:0)+h2;
    let y=200+Math.max(0,(env.H-420-tot)*0.42);
    if (he){ etiqueta(ctx, x, y, sl.etiqueta, 50, {cor:tx, tx:CHIP}); y+=he; }
    bloco(ctx, sl.titulo, x, y, w, sa, 560); y+=h1+26; bloco(ctx, sl.corpo, x, y, 720, sb, 300);
    if (ultimo) legenda(ctx, env, 'claro', env.W/2, env.H-300); else continuaTopo(ctx, env, 'claro');
  }};
// FOTO EMBAIXO: etiqueta, título misto, texto, foto com cantos arredondados embaixo
L['foto-baixo'] = { nome:'Texto em cima, foto embaixo', grupo:'Carrossel', campos:['etiqueta','titulo','corpo'], foto:true,
  desenha(ctx, env, sl, tema, ultimo){
    if (sl.cheia) return sobreFoto(ctx, env, sl, tema, ultimo);
    const T=COR[tema]; fundo(ctx, env, tema);
    perfil(ctx, env, MX, 83, tema);
    let y=245; y += etiqueta(ctx, MX, y, sl.etiqueta) ; y += sl.etiqueta?12:0;
    const t = bloco(ctx, sl.titulo, MX, y, CW, {...E.tituloMisto(65), cor:T.tx, corB:T.txB}, 300); y += t.h + 14;
    const c = bloco(ctx, apoio(sl.corpo), MX, y, CW-15, {...E.corpo(36), lh:1.28, cor:suave(T), corB:T.txB, grad:ambar(T)}, 260); y += c.h + 34;
    const fy = Math.max(y, 520); foto(ctx, env, sl, 'f', MX, fy, CW, env.H-fy+40, 20, tema);
    if (ultimo) legenda(ctx, env, 'escuro', env.W/2, env.H-323); else continuaTopo(ctx, env, tema);
  }};
// FOTO EM CIMA: foto no topo, etiqueta, título misto, texto, perfil embaixo
L['foto-topo'] = { nome:'Foto em cima, texto embaixo', grupo:'Carrossel', campos:['etiqueta','titulo','corpo'], foto:true,
  desenha(ctx, env, sl, tema, ultimo){
    const T=COR[tema]; fundo(ctx, env, tema);
    // a foto encolhe se o texto for longo, para não encostar na identificação
    const precisa = (sl.etiqueta?86:0) + bloco(null, sl.titulo, MX, 0, CW, E.tituloMisto(65), 230).h + 30 + bloco(null, sl.corpo, MX, 0, 760, E.corpo()).h + 34;
    let fh = Math.round(env.H*(sl.alt||0.52)); fh = Math.max(Math.round(env.H*0.30), Math.min(fh, env.H-300-precisa));
    foto(ctx, env, sl, 'f', MX, -20, CW, fh+20, 20, tema);
    let y = fh + 34; y += etiqueta(ctx, MX, y, sl.etiqueta); y += sl.etiqueta?20:0;
    const t = bloco(ctx, sl.titulo, MX, y, CW, {...E.tituloMisto(65), cor:T.tx, corB:T.txB}, 230); y += t.h + 30;
    bloco(ctx, apoio(sl.corpo), MX, y, 760, {...E.corpo(), cor:T.tx, corB:T.txB, grad:ambar(T)}, env.H-275-y);
    perfil(ctx, env, MX, env.H-178, tema);
    rodape(ctx, env, sl, tema, ultimo);
  }};
// TEXTO SOBRE FOTO: foto inteira escurecida à esquerda
L['texto-foto'] = { nome:'Texto sobre a foto', grupo:'Carrossel', campos:['titulo','corpo'], foto:true,
  desenha(ctx, env, sl, tema, ultimo){
    foto(ctx, env, sl, 'f', 0, 0, env.W, env.H, 0, tema); sombraLado(ctx, env, 'l', 0.82); sombraBaixo(ctx, env, env.H*0.6, env.H, 0.7);
    let y=387; grao(ctx, env, 0.4);
    if (sl.desfoque!==false){ const t0=bloco(null, sl.titulo, MX, y, 520, E.tituloMisto(65), 320), c0=bloco(null, sl.corpo, MX, 0, 650, E.corpo(), env.H-275-(y+t0.h+26)); desfoque(ctx, env, MX, y, 650, t0.h+26+c0.h, {veu:0.22}); }
    const t=bloco(ctx, sl.titulo, MX, y, 520, {...E.tituloMisto(65), cor:'#F9F9F9', corB:'#FFFFFF'}, 320); y+=t.h+26;
    bloco(ctx, apoio(sl.corpo), MX, y, 650, {...E.corpo(), cor:"#FFFFFF"}, env.H-275-y);
    perfil(ctx, env, MX, env.H-178, 'escuro');
    rodape(ctx, env, sl, 'escuro', ultimo);
  }};
// LISTA: foto em faixa no topo (opcional), título caixa alta, subtítulo, 3–4 itens numerados
L['lista'] = { nome:'Lista numerada', grupo:'Carrossel', campos:['titulo','subtitulo','itens'], foto:true, fotoOpcional:true,
  desenha(ctx, env, sl, tema, ultimo){
    const T=COR[tema]; fundo(ctx, env, tema);
    let y=97; if (sl.foto){ foto(ctx, env, sl, 'f', MX, y, CW, 275, 20, tema); y+=297; } else { y=230; }
    const t=bloco(ctx, sl.titulo, MX, y, CW, {...E.tituloCaps(71), cor:T.tx}, 180); y+=t.h+12;
    const s=bloco(ctx, sl.subtitulo, MX, y, CW, {...E.corpo(33.4), lh:1.41, cor:T.tx, corB:T.txB}, 120); y+=s.h+40;
    // itens: número + texto à direita. A parte antes de ":" (ou o título do item) vai em negrito amarelo; o resto, em texto normal.
    const itens = listaItens(sl.itens), fim=env.H-250;
    const tx=MX+108, tw=MX+CW-tx;
    const stI={fam:'BSC2', wn:400, wb:700, ls:0, lh:1.24, s:44, min:32, par:0.5, cor:T.tx, corB:T.claro?'#9A5B00':'#FFD08F'};
    const marca = it => { let a=String(it.titulo||'').trim(), b=String(it.texto||'').trim();
      if (!b){ const m=a.match(/^([^:]{2,48}):\s+(.+)$/s); if (m && !/\*\*/.test(m[1])){ a=m[1]; b=m[2]; } else return a; }
      return `**${a.replace(/\*\*/g,'')}${/[:.?!]$/.test(a)?'':':'}** ${b}`; };
    const txt = itens.map(marca);
    const gap=54, livreT=fim-y;
    let alt = txt.map(t=>bloco(null, t, tx, 0, tw, stI).h);
    let soma = alt.reduce((a,b)=>a+b,0)+gap*(txt.length-1);
    if (soma>livreT){ const k=Math.max(0.74, livreT/soma); stI.s=Math.round(44*k); alt=txt.map(t=>bloco(null, t, tx, 0, tw, stI).h); soma=alt.reduce((a,b)=>a+b,0)+gap*(txt.length-1); }
    let iy = y + Math.max(0, (livreT-soma)*0.35);
    txt.forEach((t,k)=>{
      const nb=numero(ctx, MX, iy+2, k+1);
      bloco(ctx, t, tx, iy + Math.max(0,(nb.h-stI.s*1.24)/2), tw, stI);
      iy += Math.max(alt[k], nb.h);
      if (k<txt.length-1){ ctx.save(); ctx.fillStyle=T.claro?'rgba(0,0,0,0.10)':'rgba(255,255,255,0.10)'; ctx.fillRect(tx, iy+gap/2, tw, 2); ctx.restore(); iy += gap; }
    });
    perfil(ctx, env, MX, env.H-148, tema);
    rodape(ctx, env, sl, tema, ultimo);
  }};
// TEXTO (sem foto): etiqueta, título caixa alta com destaques, subtítulo
L['texto'] = { nome:'Só texto (título forte)', grupo:'Carrossel', campos:['etiqueta','titulo','subtitulo'],
  desenha(ctx, env, sl, tema, ultimo){
    const T=COR[tema]; fundo(ctx, env, tema); perfil(ctx, env, MX, 83, tema);
    const tit=bloco(null, sl.titulo, MX, 0, CW, E.tituloCaps(95), 520), sub=bloco(null, sl.subtitulo, MX, 0, 790, E.subtitulo(40));
    const total = (sl.etiqueta?78:0) + tit.h + 14 + sub.h, livre=(env.H-420)-total;
    let y = 200 + Math.max(0, livre*0.42);
    y += etiqueta(ctx, MX, y, sl.etiqueta); y += sl.etiqueta?14:0;
    bloco(ctx, sl.titulo, MX, y, CW, {...E.tituloCaps(95), cor:T.claro?'#1A181B':'#FFFFFF'}, 520); y += tit.h+14;
    bloco(ctx, sl.subtitulo, MX, y, 790, {...E.subtitulo(40), cor:T.sub});
    rodape(ctx, env, sl, tema, ultimo);
  }};
// NÚMERO GIGANTE: um dado que vira print (ex.: 475 milhões)
L['numero'] = { nome:'Número gigante (dado)', grupo:'Carrossel', campos:['etiqueta','numero','corpo','fonte'],
  desenha(ctx, env, sl, tema, ultimo){
    const T=COR[tema]; fundo(ctx, env, tema); perfil(ctx, env, MX, 83, tema);
    let num=String(sl.numero||sl.titulo||'').trim();
    if (ANIM){ const m=num.match(/\d[\d.]*(,\d+)?/); if (m){ const dec=(m[1]||'').length-1>0?(m[1].length-1):0; const v=parseFloat(m[0].replace(/\./g,'').replace(',','.')); const e=1-Math.pow(1-Math.min(1,ANIM.t/0.6),3);
      const x=(v*e).toFixed(dec).split('.'); const txt=x[0].replace(/\B(?=(\d{3})+(?!\d))/g, m[0].includes('.')||v>=10000?'.':'')+(dec?','+x[1]:''); num=num.replace(m[0], txt); } }
    // o número ocupa a largura: tamanho grande que cabe em no máximo 2 linhas
    let st={...E.tituloCaps(320), lh:0.86, ls:-0.02, min:120};
    for (const p of num.replace(/==|\*\*/g,'').toUpperCase().split(/\s+/).filter(Boolean)){ const ww=mede(p,true,st.s,st); if (ww>CW) st.s=Math.floor(st.s*CW/ww*0.97); }   // uma palavra só (182.000%) também cabe na largura
    st.min=Math.min(st.min, st.s); const n=bloco(null, num, MX, 0, CW, st, 640);
    const cp=bloco(null, sl.corpo, MX, 0, 760, E.subtitulo(42));
    const fonteH = sl.fonte ? 40 : 0;
    const total=(sl.etiqueta?86:0)+n.h+30+cp.h+fonteH, livre=(env.H-430)-total;
    let y=210+Math.max(0,livre*0.45);
    y += etiqueta(ctx, MX, y, sl.etiqueta); y += sl.etiqueta?18:0;
    bloco(ctx, num, MX, y, CW, {...st, cor:T.claro?'#1A181B':'#FFFFFF', grad:T.claro?AMARELO_CLARO:AMARELO}, 640); y += n.h+30;
    bloco(ctx, sl.corpo, MX, y, 760, {...E.subtitulo(42), cor:T.sub}); y += cp.h;
    if (sl.fonte){ ctx.save(); ctx.font='400 24px BARLOW'; ctx.fillStyle=T.claro?'rgba(46,44,47,0.6)':'rgba(255,255,255,0.55)'; ctx.fillText('Fonte: '+String(sl.fonte).replace(/^fonte:\s*/i,''), MX, y+40); ctx.restore(); }
    rodape(ctx, env, sl, tema, ultimo);
  }};
// EDITORIAL: estrutura dos carrosséis informativos (3 níveis: etiqueta pequena, título condensado grande, texto em 2 tons),
// texto alinhado por baixo (o terço de cima respira), número grande de fundo e barra de progresso. Identidade do Daniel.
L['editorial'] = { nome:'Editorial (informativo)', grupo:'Carrossel', campos:['etiqueta','titulo','numero','corpo','corpo2','itens','fonte'], foto:true, fotoOpcional:true, fotoNome:'Foto ou print em caixa no meio do texto',
  desenha(ctx, env, sl, tema, ultimo){
    const T=COR[tema], am=!!T.amarelo, cl=T.claro;
    fundo(ctx, env, tema);
    // número do slide, enorme e quase invisível, no canto (textura editorial)
    if (env.i!=null && !(sl.foto || env.foto(sl,'f'))){ ctx.save(); ctx.font='700 430px BCOND'; ctx.textAlign='right'; try{ ctx.letterSpacing='-14px'; }catch(e){} ctx.fillStyle = am?'rgba(26,16,6,0.07)':cl?'rgba(0,0,0,0.045)':'rgba(255,255,255,0.045)'; ctx.fillText(String(env.i+1).padStart(2,'0'), env.W+18, env.H-290); ctx.restore(); }
    perfil(ctx, env, MX, 83, tema);
    const corTit = am?'#1A1006':cl?'#1A181B':'#FFFFFF', G = am?['#1A1006','#3A2408']:cl?AMARELO_CLARO:AMARELO;
    const stT={...E.tituloCaps(cl?88:94), lh:0.95, ls:-0.025, cor:corTit, grad:G, min:56};
    const stC={fam:'BSC2', wn:400, wb:700, ls:0, lh:1.42, s:43, min:32, par:0.55, cor: am?'rgba(26,16,6,0.80)':cl?'rgba(26,24,27,0.66)':'rgba(255,255,255,0.62)', corB:corTit, grad:G};
    const stN={...E.tituloCaps(String(sl.numero||'').replace(/==|\*\*/g,'').length<=4?330:240), lh:0.9, ls:-0.03, cor:corTit, grad:G, min:110};
    const num=String(sl.numero||'').trim();
    if (num){ for (const p of num.replace(/==|\*\*/g,'').toUpperCase().split(/\s+/).filter(Boolean)){ const ww=mede(p,true,stN.s,stN); if (ww>CW) stN.s=Math.floor(stN.s*CW/ww*0.97); } stN.min=Math.min(stN.min,stN.s); }
    // COM FOTO: texto em cima, foto (ou print) em caixa no meio, texto embaixo, como nos informativos da BrandsDecoded
    if (sl.foto || env.foto(sl,'f')){
      const topo2=225, fim2=env.H-250, gap=44;
      const stF={...stC, s:42, lh:1.34, min:30, cor: am?'rgba(26,16,6,0.86)':cl?'rgba(26,24,27,0.78)':'rgba(255,255,255,0.70)'};
      const stT2={...stT, s:cl?72:76, min:48};
      const hE2 = sl.etiqueta?66+20:0;
      const hT2 = sl.titulo ? bloco(null, sl.titulo, MX, 0, CW, stT2, 260).h+26 : 0;
      const hC1 = sl.corpo ? bloco(null, sl.corpo, MX, 0, CW, stF, 340).h : 0;
      const hC2 = sl.corpo2 ? bloco(null, sl.corpo2, MX, 0, CW, stF, 300).h : 0;
      const resto2 = fim2-topo2-hE2-hT2-hC1-hC2-(sl.corpo?gap:0)-(sl.corpo2?gap:0)-(sl.fonte?40:0);
      const fh = Math.max(330, Math.min(640, resto2));
      let y = topo2 + Math.max(0, (resto2-fh)*0.35);
      if (sl.etiqueta){ etiqueta(ctx, MX, y, sl.etiqueta); y+=hE2; }
      if (sl.titulo){ bloco(ctx, sl.titulo, MX, y, CW, stT2, 260); y+=hT2; }
      if (sl.corpo){ bloco(ctx, sl.corpo, MX, y, CW, stF, 340); y+=hC1+gap; }
      foto(ctx, env, sl, 'f', MX, y, CW, fh, 18, tema); y+=fh+(sl.corpo2?gap:0);
      if (sl.corpo2){ bloco(ctx, sl.corpo2, MX, y, CW, stF, 300); y+=hC2; }
      if (sl.fonte){ ctx.save(); ctx.font='400 24px BARLOW'; ctx.fillStyle = am?'rgba(26,16,6,0.6)':cl?'rgba(46,44,47,0.55)':'rgba(255,255,255,0.45)'; ctx.fillText('Fonte: '+String(sl.fonte).replace(/^fonte:\s*/i,''), MX, y+34); ctx.restore(); }
      if (env.i!=null && env.n>1){ const x0=MX, x1=760, yb=env.H-176, f=(env.i+1)/env.n; ctx.save(); ctx.fillStyle = am?'rgba(26,16,6,0.15)':cl?'rgba(0,0,0,0.09)':'rgba(255,255,255,0.12)'; rr(ctx,x0,yb,x1-x0,4,2); ctx.fill(); ctx.fillStyle = am?'#1A1006':cl?'#E8960F':'#FFB21D'; rr(ctx,x0,yb,(x1-x0)*f,4,2); ctx.fill(); ctx.restore(); }
      rodape(ctx, env, sl, tema, ultimo);
      return;
    }
    const itens = listaItens(sl.itens||'').map(it=>it.texto?`**${it.titulo}** ${it.texto}`:it.titulo);
    const stI={...stC, s:39, lh:1.38};
    if (sl.corpo2) sl = {...sl, corpo: (sl.corpo? sl.corpo+'\n\n' : '')+sl.corpo2};
    const card = !!sl.card && !!sl.corpo, pad = card?46:0;
    // mede de baixo para cima
    const fim=env.H-255, topo=250, livre=fim-topo;
    const hE = sl.etiqueta?66+24:0;
    const hN = num ? bloco(null, num, MX, 0, CW, stN, 520).h+14 : 0;
    const hT = sl.titulo ? bloco(null, sl.titulo, MX, 0, CW, stT, 420).h+34 : 0;
    const hI = itens.length ? itens.reduce((a,t)=>a+bloco(null, t, MX+64, 0, CW-64, stI).h+26, 0) : 0;
    const resto = livre-hE-hN-hT-hI-(sl.fonte?44:0)-pad*2;
    const hC = sl.corpo ? bloco(null, sl.corpo, MX+pad, 0, CW-pad*2-(card?6:0), stC, Math.max(120,resto)).h : 0;
    let y = Math.max(topo, fim-(hE+hN+hT+hC+pad*2+hI+(sl.fonte?44:0)));
    if (sl.etiqueta){ etiqueta(ctx, MX, y, sl.etiqueta); y+=66+24; }
    if (num){ bloco(ctx, num, MX, y, CW, stN, 520); y+=hN; }
    if (sl.titulo){ bloco(ctx, sl.titulo, MX, y, CW, stT, 420); y+=hT; }
    if (sl.corpo){
      if (card){ ctx.save(); rr(ctx, MX, y, CW, hC+pad*2, 20); ctx.fillStyle = am?'rgba(255,255,255,0.28)':cl?'#FFFFFF':'rgba(255,255,255,0.05)'; ctx.fill(); ctx.fillStyle = am?'#1A1006':cl?'#E8960F':'#FFB21D'; rr(ctx, MX, y, 7, hC+pad*2, 3); ctx.fill(); ctx.restore(); }
      bloco(ctx, sl.corpo, MX+pad+(card?6:0), y+pad, CW-pad*2-(card?6:0), stC, Math.max(120,resto)); y+=hC+pad*2+(itens.length?30:0);
    }
    for (const t of itens){
      const A=entrada(); ctx.save(); if (A){ ctx.globalAlpha*=A.a; } ctx.font='500 34px BARLOW'; ctx.fillStyle = am?'rgba(26,16,6,0.5)':cl?'rgba(0,0,0,0.35)':'rgba(255,255,255,0.35)'; if (!A || A.a>0) ctx.fillText('→', MX, y+stI.s*0.95); ctx.restore();
      const h=bloco(ctx, t, MX+64, y, CW-64, stI).h; y+=h+26;
    }
    if (sl.fonte){ ctx.save(); ctx.font='400 24px BARLOW'; ctx.fillStyle = am?'rgba(26,16,6,0.6)':cl?'rgba(46,44,47,0.55)':'rgba(255,255,255,0.45)'; ctx.fillText('Fonte: '+String(sl.fonte).replace(/^fonte:\s*/i,''), MX, y+30); ctx.restore(); }
    // barra de progresso (onde estou no carrossel)
    if (env.i!=null && env.n>1){ const x0=MX, x1=760, yb=env.H-176, f=(env.i+1)/env.n; ctx.save(); ctx.fillStyle = am?'rgba(26,16,6,0.15)':cl?'rgba(0,0,0,0.09)':'rgba(255,255,255,0.12)'; rr(ctx,x0,yb,x1-x0,4,2); ctx.fill(); ctx.fillStyle = am?'#1A1006':cl?'#E8960F':'#FFB21D'; rr(ctx,x0,yb,(x1-x0)*f,4,2); ctx.fill(); ctx.restore(); }
    rodape(ctx, env, sl, tema, ultimo);
  }};
// CITAÇÃO / PARA LEMBRAR: foto no topo + etiqueta + frase + citação em itálico
L['citacao'] = { nome:'Para lembrar (citação)', grupo:'Carrossel', campos:['etiqueta','titulo','citacao'], foto:true,
  desenha(ctx, env, sl, tema, ultimo){
    const T=COR[tema]; fundo(ctx, env, tema);
    foto(ctx, env, sl, 'f', MX, -20, CW, 650, 20, tema);
    let y=660; y += etiqueta(ctx, MX, y, sl.etiqueta||'Para lembrar'); y+=20;
    const t=bloco(ctx, sl.titulo, MX, y, CW, {...E.tituloMisto(60), cor:T.tx, corB:T.txB}, 220); y+=t.h+30;
    bloco(ctx, sl.citacao, MX, y, 820, {...E.corpo(31), it:true, cor:T.tx, corB:'#FFB21D', grad:AMARELO}, env.H-275-y);
    perfil(ctx, env, MX, env.H-178, tema);
    rodape(ctx, env, sl, tema, ultimo);
  }};
// CHAMADA (salvar, enviar, curtir, comentar, seguir)
const CTAS = {
  salvar:{etq:'Antes de continuar:', t:'**Aprendeu** algo que\nvale **lembrar**?', d:'**Salve este post**', s:'para consultar depois.', ic:'salvar'},
  enviar:{etq:'Passe adiante:', t:'**Conhecimento bom**\nmerece ser **compartilhado**', d:'**Envie este post**', s:'para alguém que também\nvai gostar de aprender.', ic:'enviar'},
  curtir:{etq:'Gostou do conteúdo?', t:'Uma curtida também\né um **incentivo**.', d:'**Se esse post foi útil**', s:'deixe seu **gostei**.', ic:'curtir'},
  comentar:{etq:'Quero saber sua opinião:', t:'O que você **pensa**\nsobre isso?', d:'**Conte nos comentários.**', s:'Quero conhecer seu ponto de vista.', ic:'comentar'},
  conversar:{etq:'Vamos conversar?', t:'Eu **compartilho**\no que aprendo.', d:'**Siga o perfil para descobrir novas\nideias e aprender comigo.**', s:'', ic:'direct'},
  seguir:{etq:'Continue aprendendo', t:'**Criatividade** para resolver\nproblemas do **dia a dia.**', d:'**Siga o perfil para descobrir novas\nideias e aprender comigo.**', s:'', ic:'seguir'},
};
L['chamada'] = { nome:'Chamada (salvar, enviar, seguir…)', grupo:'Carrossel', campos:['chamada','etiqueta','titulo','destaque','subtitulo'], foto:true, fotoOpcional:true, fotoNome:'Sua foto recortada (PNG sem fundo)',
  desenha(ctx, env, sl, tema, ultimo){
    const T=COR[tema], P=CTAS[sl.chamada]||CTAS.salvar; fundo(ctx, env, tema);
    icone(ctx, P.ic, 293, -40, 494);
    // linha da etiqueta
    ctx.save(); ctx.strokeStyle='#F5921E'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(352,470); ctx.lineTo(352,500); ctx.quadraticCurveTo(352,510,362,510); ctx.lineTo(400,510); ctx.stroke(); ctx.restore();
    etiqueta(ctx, 540, 478, sl.etiqueta||P.etq, 50, {centro:true});
    let y=560;
    const t=bloco(ctx, sl.titulo||P.t, 140, y, 800, {...E.tituloMisto(58), cor:T.tx, corB:T.txB, al:'c'}, 160); y+=t.h+30;
    const d=bloco(ctx, sl.destaque||P.d, 140, y, 800, {...E.corpo(44), cor:'#FFB21D', corB:'#FFB21D', al:'c'}, 120); y+=d.h+6;
    bloco(ctx, sl.subtitulo??P.s, 140, y, 800, {...E.corpo(32), cor:'#FFB21D', corB:'#FFB21D', al:'c'}, 120);
    if (env.foto(sl,'f')) foto(ctx, env, sl, 'f', 300, env.H-380, 480, 380, 0, tema);
    perfil(ctx, env, 104, env.H-108, tema);
    rodape(ctx, env, sl, tema, ultimo);
  }};
// FECHO: linha de luz, texto curto, assinatura
L['fecho'] = { nome:'Fecho (texto final)', grupo:'Carrossel', campos:['corpo'],
  desenha(ctx, env, sl, tema, ultimo){
    const T=COR[tema]; fundo(ctx, env, tema);
    const lx=170; const g=ctx.createLinearGradient(0,0,0,1020); g.addColorStop(0,'rgba(255,190,90,0.9)'); g.addColorStop(0.6,'rgba(245,146,30,0.8)'); g.addColorStop(1,'rgba(255,255,255,0.9)');
    ctx.save(); ctx.shadowColor='rgba(255,150,30,0.9)'; ctx.shadowBlur=30; ctx.strokeStyle=g; ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(lx,0); ctx.lineTo(lx,1020); ctx.stroke(); ctx.restore();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(lx,1022,6,0,Math.PI*2); ctx.fill();
    bloco(ctx, sl.corpo, 255, 470, 620, {...E.corpo(36), cor:T.tx, corB:T.txB, par:1}, 560);
    ctx.save(); ctx.textAlign='center'; ctx.fillStyle='#F5921E'; ctx.font='400 20px BSC2'; ctx.fillText('Siga-me no Instagram', 540, 1335);
    ctx.font='400 30px BSC2'; ctx.fillStyle=T.tx; const w1=ctx.measureText('@').width; ctx.textAlign='left';
    const parts=[['@',T.tx],['daniel','#F5921E'],['barboza.pro',T.tx]]; let tw=parts.reduce((a,[t])=>a+ctx.measureText(t).width,0), x=540-tw/2;
    for (const [t,c] of parts){ ctx.fillStyle=c; ctx.fillText(t,x,1375); x+=ctx.measureText(t).width; } ctx.restore();
  }};

// FOTO AO LADO: etiqueta + título em cima, foto alta à esquerda, pergunta curta à direita embaixo
L['foto-lado'] = { nome:'Foto à esquerda, texto ao lado', grupo:'Carrossel', campos:['etiqueta','titulo','corpo'], foto:true,
  desenha(ctx, env, sl, tema, ultimo){
    const T=COR[tema]; fundo(ctx, env, tema);
    if (T.claro){ const g=ctx.createLinearGradient(0,env.H*0.55,0,env.H); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,0.55)'); ctx.fillStyle=g; ctx.fillRect(0,0,env.W,env.H); }
    perfil(ctx, env, MX, 86, tema);
    let y=222; y += etiqueta(ctx, MX, y, sl.etiqueta, 56); y += sl.etiqueta?18:0;
    const t=bloco(ctx, sl.titulo, MX, y, CW, {...E.tituloMisto(65), cor:T.tx, corB:T.txB}, 200); y += t.h+24;
    const fy=Math.max(y,390); foto(ctx, env, sl, 'f', MX, fy, 510, env.H-150-fy, 20, tema);
    const c=bloco(null, sl.corpo, 670, 0, 330, E.subtitulo(34), 360);
    bloco(ctx, sl.corpo, 670, env.H-180-c.h, 330, {...E.subtitulo(34), lh:1.35, cor:T.claro?'#FFFFFF':T.tx}, 360);
    if (ultimo) legenda(ctx, env, 'escuro', env.W/2, env.H-323);
  }};
// SLIDE PRONTO: página inteira feita no Canva (ex.: "Eu compartilho / Seguir")
const PRONTOS = { seguir:{arq:'fixo-seguir', nome:'Eu compartilho (Seguir)'} };
L['pronto'] = { nome:'Slide pronto do Canva', grupo:'Carrossel', campos:['pronto'],
  desenha(ctx, env, sl, tema){
    const im = env.IMG[(PRONTOS[sl.pronto]||PRONTOS.seguir).arq] || env.foto(sl,'f');
    if (im) cheia(ctx, im, env); else { fundo(ctx, env, tema); }
  }};
/* ---- imagem única ---- */
L['iu-palavra'] = { nome:'Imagem única: palavra gigante', grupo:'Imagem única', campos:['palavra','subtitulo','creditoNome','creditoInfo'], foto:true, recorte:true,
  desenha(ctx, env, sl, tema){
    foto(ctx, env, sl, 'f', 0, 0, env.W, env.H, 0, tema);
    const g=ctx.createLinearGradient(0,env.H*0.35,0,env.H); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.5,'rgba(0,0,0,0.35)'); g.addColorStop(1,'rgba(0,0,0,0.6)'); ctx.fillStyle=g; ctx.fillRect(0,0,env.W,env.H);
    const st=E.palavra(155); let s=st.s; const pw=()=>mede(String(sl.palavra||'').toUpperCase(),true,s,st);
    while (pw()>1000 && s>90) s-=4;
    ctx.save(); ctx.font=`800 ${s}px MONT`; try{ctx.letterSpacing=(st.ls*s)+'px';}catch(e){} ctx.fillStyle='#FFFFFF'; ctx.textAlign='center'; ctx.shadowColor='rgba(0,0,0,0.35)'; ctx.shadowBlur=30;
    ctx.fillText(String(sl.palavra||'').toUpperCase(), env.W/2, 800); ctx.restore();
    if (env.foto(sl,'r')) foto(ctx, env, sl, 'r', 0, 0, env.W, env.H, 0, tema);   // recorte por cima da palavra (efeito de profundidade)
    if (sl.desfoque!==false && sl.subtitulo){ const s0=bloco(null, sl.subtitulo, 90, 830, 600, E.subtitulo(37.4), 200); desfoque(ctx, env, 90, 830, 600, s0.h, {veu:0.15, pad:36}); }
    bloco(ctx, sl.subtitulo, 90, 830, 600, {...E.subtitulo(37.4), lh:1.4, cor:'#FFFFFF'}, 200);
    if (sl.creditoNome){ ctx.save(); ctx.fillStyle='#fff'; ctx.font='400 18.6px BARLOW'; const [a,...b]=String(sl.creditoNome).split(' '); ctx.fillText(a,689,380); ctx.font='700 18.6px BARLOW'; ctx.fillText(b.join(' '),689,401);
      if (sl.creditoInfo){ ctx.fillStyle='#FFAA06'; ctx.font='400 13.2px BARLOW'; ctx.fillText(sl.creditoInfo,689,420); } ctx.restore(); }
    if (env.IMG['iu-base-foto']) cheia(ctx, env.IMG['iu-base-foto'], env);
    else { perfil(ctx, env, 90, 146, 'escuro'); legenda(ctx, env, 'escuro', env.W/2, 1119, 0.73); }
  }};
L['iu-foto'] = { nome:'Imagem única: foto + frase', grupo:'Imagem única', campos:['titulo','subtitulo','creditoNome','creditoInfo'], foto:true,
  desenha(ctx, env, sl, tema){
    foto(ctx, env, sl, 'f', 0, 0, env.W, env.H, 0, tema); sombraBaixo(ctx, env, env.H*0.35, env.H, 0.9);
    const sub=bloco(null, sl.subtitulo, 100, 0, 725, E.subtitulo(40)), tit=bloco(null, sl.titulo, 100, 0, 860, E.tituloCaps(95), 420);
    const ySub=1125-sub.h, yTit=ySub-tit.h-6;
    grao(ctx, env, 0.45);
    if (sl.desfoque!==false) desfoque(ctx, env, 100, yTit, 860, 1125-yTit, {veu:0.18});
    perfil(ctx, env, 103, yTit-80, 'escuro', {a:59});
    bloco(ctx, sl.titulo, 100, yTit, 860, {...E.tituloCaps(95), cor:'#FFFFFF'}, 420);
    bloco(ctx, sl.subtitulo, 100, ySub, 725, {...E.subtitulo(40), cor:'#FFFFFF'});
    if (sl.creditoNome){ ctx.save(); ctx.fillStyle='#fff'; ctx.font='400 18.6px BARLOW'; const [a,...b]=String(sl.creditoNome).split(' '); ctx.fillText(a,742,315); ctx.font='700 18.6px BARLOW'; ctx.fillText(b.join(' '),742,336);
      if (sl.creditoInfo){ ctx.fillStyle='#FFAA06'; ctx.font='400 13.2px BARLOW'; ctx.fillText(sl.creditoInfo,744,355); } ctx.restore(); }
    legenda(ctx, env, 'escuro', 916, 1129, 0.73);
  }};
L['iu-texto'] = { nome:'Imagem única: só texto', grupo:'Imagem única', campos:['etiqueta','titulo','subtitulo'],
  desenha(ctx, env, sl, tema){
    const T=COR[tema]; fundo(ctx, env, tema);
    const base = T.claro && env.IMG['iu-base-claro'];
    if (base) cheia(ctx, base, env); else perfil(ctx, env, 80, 83, tema);
    const tit=bloco(null, sl.titulo, 80, 0, 918, E.tituloCaps(95), 560), sub=bloco(null, sl.subtitulo, 80, 0, 790, E.subtitulo(40));
    const total=(sl.etiqueta?78:0)+tit.h+14+sub.h, livre=(1100-180)-total;
    let y=180+Math.max(0,livre*0.40);
    y += etiqueta(ctx, 80, y, sl.etiqueta); y += sl.etiqueta?14:0;
    bloco(ctx, sl.titulo, 80, y, 918, {...E.tituloCaps(95), cor:T.claro?'#1A181B':'#FFFAFA'}, 560); y+=tit.h+14;
    bloco(ctx, sl.subtitulo, 80, y, 790, {...E.subtitulo(40), cor:T.sub});
    if (!base) legenda(ctx, env, tema, env.W/2, 1151, 0.73);
  }};
/* ---- capa de Reels (1080 × 1920) ---- */
L['reels'] = { nome:'Capa de Reels', grupo:'Reels', altura:1920, campos:['serie','etiqueta','titulo','subtitulo'], foto:true,
  desenha(ctx, env, sl, tema){
    const T=COR[tema]; ctx.fillStyle=T.claro?'#EDEDED':'#000'; ctx.fillRect(0,0,env.W,env.H);
    const im=env.IMG[T.bg]; if (im){ ctx.globalAlpha=0.6; ctx.drawImage(im,0,840,1080,1080); ctx.globalAlpha=1; }
    perfilCentro(ctx, env, 84, tema);
    // série "Análises de Cases"
    const serie = sl.serie ?? 'Análises de Cases';
    if (serie){ const [a,...b]=serie.split(' '); ctx.save(); ctx.font='italic 700 64px BARLOW'; try{ctx.letterSpacing='-4px';}catch(e){} ctx.textBaseline='alphabetic';
      const g=ctx.createLinearGradient(145,0,400,0); g.addColorStop(0,'#FFD08F'); g.addColorStop(1,'#FBA122'); ctx.fillStyle=g; ctx.fillText(a+' ',145,330);
      const w=ctx.measureText(a+' ').width; ctx.fillStyle=T.claro?'#1A181B':'#FFFFFF'; ctx.fillText(b.join(' '),145+w,330); ctx.restore(); }
    tablet(ctx, 64, 337, 944, 725);
    foto(ctx, env, sl, 'f', 92, 365, 888, 669, 18, tema);
    const tit=bloco(null, sl.titulo, 87, 0, 921, E.tituloCaps(99.5), 400);
    etiqueta(ctx, 87, 992, sl.etiqueta, 62);
    let y = 1080; bloco(ctx, sl.titulo, 87, y, 921, {...E.tituloCaps(99.5), cor:T.claro?'#1A181B':'#FFFFFF'}, 400); y+=tit.h+16;
    bloco(ctx, sl.subtitulo, 87, y, 680, {...E.subtitulo(38.8), cor:T.sub}, 180);
    legenda(ctx, env, tema, 558, 1600, 1);
  }};
/* ---- grupos e campos ---- */
const CAMPOS = {
  titulo:'Título', subtitulo:'Subtítulo', corpo:'Texto', etiqueta:'Etiqueta amarela', itens:'Itens (um por linha; use “título | texto”)',
  citacao:'Citação', palavra:'Palavra gigante', creditoNome:'Nome na foto (ex.: Thomas Edison)', creditoInfo:'Descrição do nome',
  numero:'Número (ex.: 475 milhões; use == == para o amarelo)', corpo2:'Texto depois da foto', gancho:'Frase que puxa o próximo slide (curta)', fonte:'Fonte do dado (aparece pequena)',
  serie:'Série (ex.: Análises de Cases)', chamada:'Tipo de chamada', destaque:'Frase em amarelo', pronto:'Qual slide pronto',
};
// sobra da foto do slide anterior, na borda esquerda deste (par do "vaza")
function sobra(ctx, env, ant, im, tema){ const r=ant._foto; if (r && im) foto(ctx, {W:env.W, H:env.H, foto:()=>im}, ant, 'f', r.x-env.W, r.y, r.w, r.h, 20, tema); }
function listaItens(v){
  if (Array.isArray(v)) return v.map(x=>typeof x==='string'?{titulo:x}:{titulo:x.titulo||x.title||'', texto:x.texto||x.text||''});
  return String(v||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{ const [a,...b]=l.split('|'); return {titulo:a.trim(), texto:b.join('|').trim()}; });
}
window.D27M = { bloco, E, COR, fundo, perfil, etiqueta, rr, AMARELO, AMARELO_CLARO, suave, ambar, forte, anim:(t)=>{ ANIM = (t==null) ? null : {t, n:0}; }, efeito:(v)=>{ EFEITO = ['vidro','luz','cromo'].includes(v)?v:''; }, look:(v)=>{ LOOK = LOOKS[v]?v:''; }, LOOKS:Object.keys(LOOKS), quadro:(n)=>{ QUADRO=n||0; }, L, CAMPOS, CTAS, PRONTOS, carregaFontes, listaItens, sobra, aviso, avisos:()=>AV.slice(), limpaAvisos:()=>{AV.length=0;}, altura:(lay)=> (L[lay]&&L[lay].altura)||1440 };
})();

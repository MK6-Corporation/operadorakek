// Globo da capa: Terra em WebGL (satélite, nuvens, atmosfera) com as rotas saindo de Vitória desenhadas por cima.
// Sem WebGL, mostra o mesmo globo com o mapa simples.
const criaGlobo=({fundo,tela,alvo,rotas,aoEscolher,movimento})=>{
const c=tela.getContext('2d'),G=Math.PI/180,VIX=['Vitória',-40.29,-20.32],ROTA='#ff7a5e';
const vet=(o,a)=>[Math.cos(a*G)*Math.cos(o*G),Math.cos(a*G)*Math.sin(o*G),Math.sin(a*G)];
const forma=l=>l.map(r=>{const o=new Float32Array(r.length/2*3);for(let i=0;i<r.length/2;i++)o.set(vet(r[2*i]/10,r[2*i+1]/10),i*3);return o});
const terra=forma(MAPA.terra),brasil=forma(MAPA.brasil),front=forma(MAPA.fronteiras);
const norma=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},ponto=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const ang=(a,b)=>Math.acos(Math.min(1,Math.max(-1,ponto(a,b))));
const slerp=(a,b,t)=>{const w=ang(a,b);if(w<1e-4)return b;const s=Math.sin(w);return a.map((x,i)=>(Math.sin((1-t)*w)*x+Math.sin(t*w)*b[i])/s)};
const casa=vet(VIX[1],VIX[2]);
let W=0,H=0,L=0,ax=0,ay=0,dpr=1,foco=vet(-52,-14),zoom=1,atual=null,voo=0,quadro=0,b,R=1,sx=0,sy=0,parado=false,pulso=0,nuvem=0;

/* câmera: quanto mais perto, mais inclinada, para o horizonte aparecer acima do destino */
const base=()=>{R=L/2*zoom;const s=Math.max(0,1-.95/zoom),k=Math.sqrt(1-s*s),[x,y,z]=foco,h=Math.hypot(x,y)||1e-6,n=[-x*z/h,-y*z/h,h];
  b=[-y/h,x/h,0,...n.map((v,i)=>v*k+foco[i]*s),...foco.map((v,i)=>v*k-n[i]*s)];sx=ax;sy=ay+R*s};
const X=v=>b[0]*v[0]+b[1]*v[1]+b[2]*v[2],Y=v=>-(b[3]*v[0]+b[4]*v[1]+b[5]*v[2]),Z=v=>b[6]*v[0]+b[7]*v[1]+b[8]*v[2];

/* Terra em WebGL */
const gl=fundo.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power'});
const VS='#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS=`#version 300 es
precision highp float;
uniform sampler2D cor,dados,noite;uniform vec2 centro;uniform float raio,pronto,nuvem,alto,topo;uniform mat3 cam;out vec4 saida;
const float PI=3.14159265;
const vec3 SOL=normalize(vec3(.46,.42,.70)),CEU=vec3(.36,.68,.95);
void main(){
  vec2 q=(gl_FragCoord.xy-centro)/raio;float r=length(q),px=1.5/raio;
  float lado=.22+.78*smoothstep(-.75,.75,dot(q/max(r,.001),normalize(SOL.xy)));
  float d=max(r-1.,0.)*raio/alto;
  vec3 halo=CEU*lado*(exp(-d*55.)*.75+exp(-d*15.)*.24);
  vec3 fora=halo*smoothstep(0.,.16,(topo-gl_FragCoord.y)/alto);
  float z=sqrt(max(1.-r*r,0.));vec3 n=vec3(q,z),m=cam*n;
  vec2 uv=vec2(atan(m.y,m.x)/(2.*PI)+.5,.5-asin(clamp(m.z,-1.,1.))/PI);
  vec2 u2=vec2(fract(uv.x+.5),uv.y),dx=dFdx(uv),dy=dFdy(uv),ex=dFdx(u2),ey=dFdy(u2);
  if(dot(ex,ex)<dot(dx,dx))dx=ex;if(dot(ey,ey)<dot(dy,dy))dy=ey;
  vec3 t=textureGrad(cor,uv,dx,dy).rgb,k=textureGrad(dados,uv,dx,dy).rgb;
  float s=1./2048.;
  vec2 rel=vec2(textureGrad(dados,uv+vec2(s,0.),dx,dy).b-textureGrad(dados,uv-vec2(s,0.),dx,dy).b,textureGrad(dados,uv-vec2(0.,s),dx,dy).b-textureGrad(dados,uv+vec2(0.,s),dx,dy).b);
  vec3 le=normalize(vec3(-m.y,m.x,1e-5)),no=cross(m,le);
  vec3 nb=normalize(m-(le*rel.x+no*rel.y)*2.6*(1.-k.r)),sol=cam*SOL;
  float luz=dot(n,SOL),rugas=dot(nb,sol),dia=smoothstep(-.15,.34,luz);
  t=pow(t,vec3(.86));t=mix(vec3(dot(t,vec3(.3,.59,.11))),t,1.22);
  t=mix(t*1.18,mix(t,vec3(.03,.17,.31),.45)*1.12,k.r);
  vec2 nv=vec2(nuvem,0.);
  float c=smoothstep(.12,.9,textureGrad(dados,uv+nv,dx,dy).g),som=smoothstep(.12,.9,textureGrad(dados,uv+nv+vec2(.0016,.0012),dx,dy).g);
  vec3 a=t*(.10+1.12*max(rugas,0.))*(1.-.38*som);
  float br=pow(max(dot(normalize(SOL+vec3(0.,0.,1.)),n),0.),26.);
  a+=vec3(1.,.86,.66)*br*k.r*.17*(1.-c);
  a=mix(a,vec3(.97,.985,1.)*(.12+.98*max(luz,0.)),c*.62);
  vec3 cid=vec3(1.,.74,.42)*pow(textureGrad(noite,uv,dx,dy).r,1.15)*3.4*(1.-c*.6);
  vec3 esc=t*vec3(.05,.08,.14)+cid;
  a=mix(esc,a,dia);
  float borda=1.-z;
  a=mix(a,CEU*(.25+.85*dia),clamp(pow(borda,3.2)*.95+borda*.10,0.,1.)*(.3+.7*dia));
  a=mix(vec3(.05,.13,.21)+CEU*pow(borda,4.)*lado,a,pronto);
  float dentro=smoothstep(1.+px,1.-px,r);
  vec3 o=mix(fora,a,dentro);float al=mix(clamp(max(o.r,max(o.g,o.b)),0.,1.),1.,dentro);
  saida=vec4(o,al);
}`;
let prog,un={},pronto=0,com=false;
if(gl&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096){
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(o));return o};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
  if(gl.getProgramParameter(prog,gl.LINK_STATUS)){com=true;gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
    for(const n of['cor','dados','noite','centro','raio','pronto','nuvem','alto','topo','cam'])un[n]=gl.getUniformLocation(prog,n);
    const an=gl.getExtension('EXT_texture_filter_anisotropic');
    ['cor','dados','noite'].forEach((n,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));gl.uniform1i(un[n],i)});
    const baixa=()=>{const s=document.createElement('script');s.src='terra.js';s.onload=async()=>{try{
        const im=await Promise.all(['cor','dados','noite'].map(async n=>{const i=new Image();i.src=TERRA[n];await i.decode();return i}));
        im.forEach((i,k)=>{gl.activeTexture(gl.TEXTURE0+k);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4)});
        delete window.TERRA;const t0=performance.now();const surge=t=>{pronto=movimento?Math.min(1,Math.max(0,(t-t0)/900)):1;desenha();if(pronto<1)requestAnimationFrame(surge)};requestAnimationFrame(surge)}catch(e){com=false;desenha()}};
      s.onerror=()=>{com=false;desenha()};document.head.append(s)};
    document.readyState==='complete'?baixa():addEventListener('load',baixa,{once:true});
    fundo.addEventListener('webglcontextlost',()=>{com=false;desenha()})}}
/* aparelho lento: menos resolução durante o movimento, resolução cheia parado e nada de animação em repouso */
let lento=false,lentos=0,ultimo=0;
const mediu=t=>{if(ultimo&&!lento&&com&&pronto){lentos=t-ultimo>70?lentos+1:Math.max(0,lentos-1);if(lentos>5)lento=true}ultimo=t};
const pintaTerra=()=>{const e=dpr*(lento&&quadro?.4:1),w=Math.round(W*e),h=Math.round(H*e);if(fundo.width!==w||fundo.height!==h){fundo.width=w;fundo.height=h}
  gl.viewport(0,0,w,h);gl.uniform1f(un.topo,h);gl.uniform2f(un.centro,sx*e,h-sy*e);gl.uniform1f(un.raio,R*e);gl.uniform1f(un.alto,L*e);gl.uniform1f(un.pronto,pronto);gl.uniform1f(un.nuvem,nuvem);gl.uniformMatrix3fv(un.cam,false,b);gl.drawArrays(gl.TRIANGLES,0,3)};

/* mapa simples, usado só quando não há WebGL */
const sentido=f=>{const n=[0,0,0],m=[0,0,0];for(let i=0;i<f.length;i+=3){const j=(i+3)%f.length,a=f[i],b=f[i+1],d=f[i+2],p=f[j],q=f[j+1],r=f[j+2];n[0]+=b*r-d*q;n[1]+=d*p-a*r;n[2]+=a*q-b*p;m[0]+=a;m[1]+=b;m[2]+=d}return ponto(n,m)>0?1:-1};
const preenche=(formas,cor)=>{c.fillStyle=cor;
  for(const f of formas){f.s??=sentido(f);let vis=false;for(let i=0;i<f.length&&!vis;i+=3)vis=b[6]*f[i]+b[7]*f[i+1]+b[8]*f[i+2]>0;if(!vis)continue;
    c.beginPath();let volta=0,x0=0,y0=0;
    for(let k=0;k<=f.length;k+=3){const i=k%f.length,v=[f[i],f[i+1],f[i+2]];let x=X(v),y=Y(v);const z=Z(v);
      if(z<0){const h=(Math.hypot(x,y)||1e-9)/(1-3*z);x/=h;y/=h}
      if(k){if((y0<0)!==(y<0)&&x0+(x-x0)*y0/(y0-y)>0)volta+=y0>=0?1:-1;c.lineTo(x*R,y*R)}else c.moveTo(x*R,y*R);x0=x;y0=y}
    c.closePath();if(volta*f.s<0){c.moveTo(6*R,0);c.arc(0,0,6*R,0,7);c.closePath()}c.fill('evenodd')}};
const linhas=(fs,cor,larg)=>{c.strokeStyle=cor;c.lineWidth=larg;c.beginPath();
  for(const f of fs){let solta=true;for(let i=0;i<f.length;i+=3){const v=[f[i],f[i+1],f[i+2]];if(Z(v)<.02){solta=true;continue}const x=X(v)*R,y=Y(v)*R;solta?c.moveTo(x,y):c.lineTo(x,y);solta=false}}c.stroke()};

/* rota, avião, pontos e nomes */
const pernas=id=>{const p=[casa,...(rotas[id]||[]).map(r=>vet(r[1],r[2]))];return p.slice(1).map((q,i)=>[p[i],q,ang(p[i],q)])};
const noArco=([p,q,w],t)=>{const alto=1+Math.min(.2,w*.34)*Math.sin(Math.PI*t);return slerp(p,q,t).map(x=>x*alto)};
const rota=()=>{const ps=pernas(atual);if(!ps.length)return;const peso=ps.map(p=>Math.max(p[2],.12)),tot=peso.reduce((a,x)=>a+x,0);let falta=voo*tot,av=null;
  const p2=new Path2D(),chao=new Path2D();
  ps.forEach((p,i)=>{if(falta<=0)return;const ate=Math.min(1,falta/peso[i]);falta-=peso[i];let solta=true,s2=true;const n=60;
    for(let k=0;k<=n;k++){const v=noArco(p,ate*k/n),x=X(v)*R,y=Y(v)*R,g=norma(v);
      if(Z(g)<0)s2=true;else{s2?chao.moveTo(X(g)*R,Y(g)*R):chao.lineTo(X(g)*R,Y(g)*R);s2=false}
      if(Z(v)<0&&Math.hypot(x,y)<R){solta=true;continue}solta?p2.moveTo(x,y):p2.lineTo(x,y);solta=false}
    const v=noArco(p,ate),u=noArco(p,Math.max(0,ate-.03));av=Z(v)>0?[X(v)*R,Y(v)*R,Math.atan2(Y(v)-Y(u),X(v)-X(u))]:null});
  const g=Math.max(2.5,L/210);c.lineCap=c.lineJoin='round';
  c.strokeStyle='rgba(4,14,24,.4)';c.lineWidth=g*1.3;c.stroke(chao);
  c.strokeStyle='rgba(255,122,94,.22)';c.lineWidth=g*4.5;c.stroke(p2);c.strokeStyle=ROTA;c.lineWidth=g;c.stroke(p2);c.strokeStyle='rgba(255,236,228,.85)';c.lineWidth=g*.35;c.stroke(p2);
  if(av&&voo<1)aviao(av)};
const asa=new Path2D('M22 0C22-2.2 19-3 16-3H7L-4-19H-9L-3-3H-12L-17-9H-21L-18 0L-21 9H-17L-12 3H-3L-9 19H-4L7 3H16C19 3 22 2.200 22 0Z');
const aviao=([x,y,g])=>{c.save();c.translate(x,y);c.rotate(g);const s=Math.max(.8,L/600);c.scale(s,s);c.shadowColor='rgba(0,10,20,.6)';c.shadowBlur=10;c.shadowOffsetY=6;c.fillStyle='#fff';c.fill(asa);c.restore()};
const pinos=()=>{const r=Math.max(3.5,L/160);
  for(const id in rotas){const p=rotas[id][0],v=vet(p[1],p[2]);if(id===atual||Z(v)<.05)continue;c.beginPath();c.arc(X(v)*R,Y(v)*R,r*.8,0,7);c.fillStyle='rgba(255,255,255,.92)';c.fill();c.lineWidth=2;c.strokeStyle='rgba(8,24,38,.55)';c.stroke()}
  const txt=Math.max(14,L/42),r2=r*1.5+2,pts=[VIX,...(rotas[atual]||[])].map(p=>{const v=vet(p[1],p[2]);return Z(v)>.05&&[X(v)*R,Y(v)*R,p[0]]}),caixas=pts.filter(Boolean).map(p=>[p[0]-r2,p[1]-r2,2*r2,2*r2]);
  const fim=pts.at(-1);if(fim&&voo>=1&&movimento&&!parado){c.beginPath();c.arc(fim[0],fim[1],r*(1.5+4.5*pulso),0,7);c.lineWidth=2.5;c.strokeStyle=`rgba(255,122,94,${1-pulso})`;c.stroke()}
  for(const p of pts)if(p){c.beginPath();c.arc(p[0],p[1],r*1.4,0,7);c.fillStyle=ROTA;c.fill();c.lineWidth=2.5;c.strokeStyle='#fff';c.stroke()}
  c.font='700 '+txt+'px Gabarito, sans-serif';c.textBaseline='middle';
  pts.forEach((p,i)=>{if(!p||i&&voo<1)return;const [x,y,nome]=p,w=c.measureText(nome).width+20,h=txt+13,g=r2+5;
    for(const [bx,by] of [[x+g,y-h/2],[x-w-g,y-h/2],[x-w/2,y+g],[x-w/2,y-h-g],[x+g,y-h-g/2],[x+g,y+g/2],[x-w-g,y-h-g/2],[x-w-g,y+g/2]]){
      if(bx+sx<8||bx+w+sx>W-8||by+sy<4||Math.abs(bx+w/2+sx-ax)>L*.62||caixas.some(k=>bx<k[0]+k[2]&&bx+w>k[0]&&by<k[1]+k[3]&&by+h>k[1]))continue;
      caixas.push([bx,by,w,h]);c.fillStyle='rgba(13,29,46,.86)';c.beginPath();c.roundRect(bx,by,w,h,h/2);c.fill();c.fillStyle='#fff';c.fillText(nome,bx+10,by+h/2+1);break}})};

const desenha=()=>{if(!L)return;base();c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);c.translate(sx,sy);fundo.style.visibility=com?'':'hidden';
  if(com){pintaTerra();linhas(front,`rgba(255,255,255,${.16*pronto})`,1);linhas(brasil,`rgba(255,255,255,${.6*pronto})`,1.4)}
  else{c.save();c.beginPath();c.arc(0,0,R,0,7);c.fillStyle='#29435c';c.fill();c.clip();preenche(terra,'#6fa3bb');preenche(brasil,'#e6f3f8');linhas(front,'#29435c',1);c.restore()}
  rota();pinos()};

const maxZoom=()=>Math.min(3.4,Math.max(1.6,860/(L/2)));
const enquadra=id=>{const s=(rotas[id]||[]).map(r=>vet(r[1],r[2]));if(!s.length)return[vet(-52,-14),1];
  const m=norma(s.reduce((a,v)=>a.map((x,i)=>x+v[i]),[0,0,0])),longe=ponto(m,casa)<-.2,ce=norma(m.map((x,i)=>x+casa[i]*(longe?.1:1)));
  const abre=Math.max(...[...s,...(longe?[]:[casa])].map(v=>ang(v,ce)));
  return[ce,Math.min(maxZoom(),Math.max(1,.6/Math.sin(Math.min(1.4,abre))))]};
const suave=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
const vai=id=>{cancelAnimationFrame(quadro);quadro=0;const mesmo=id===atual;atual=id;const [c1,z1]=enquadra(id),c0=foco,z0=zoom;
  if(!movimento||mesmo&&voo>=1&&ponto(c0,c1)>.9999){foco=c1;zoom=z1;voo=1;return desenha()}
  voo=0;const t0=performance.now(),giro=1500,volta=900+700*Math.min(3,pernas(id).length),longe=Math.min(1,ang(c0,c1)*2);
  const passo=t=>{const a=Math.min(1,Math.max(0,(t-t0)/giro)),s=suave(a);foco=norma(slerp(c0,c1,s));
    zoom=Math.max(1,Math.exp(Math.log(z0)*(1-s)+Math.log(z1)*s)*(1-.35*Math.sin(Math.PI*s)*longe));
    voo=Math.min(1,Math.max(0,(t-t0-giro*.7)/volta));mediu(t);const segue=a<1||voo<1;if(!segue)quadro=ultimo=0;desenha();if(segue)quadro=requestAnimationFrame(passo)};ultimo=0;quadro=requestAnimationFrame(passo)};

/* em repouso, só as nuvens e o pulso do destino se mexem, com poucos quadros por segundo */
let naVista=true,antes=0;new IntersectionObserver(l=>{naVista=l[0].isIntersecting}).observe(tela);
const repouso=t=>{if(naVista&&!parado&&!lento&&!document.hidden&&t-antes>45){const d=Math.min(200,t-antes);antes=t;nuvem=(nuvem+d*2.2e-7)%1;pulso=t%2400/2400;if(!quadro)desenha()}requestAnimationFrame(repouso)};
if(movimento)requestAnimationFrame(repouso);

/* arrastar gira; tocar em um ponto escolhe o pacote */
let ini=null;
tela.addEventListener('pointerdown',e=>{ini={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,moveu:false}});
tela.addEventListener('pointermove',e=>{if(!ini)return;if(Math.hypot(e.clientX-ini.ox,e.clientY-ini.oy)>5&&!ini.moveu){ini.moveu=true;tela.setPointerCapture(e.pointerId);cancelAnimationFrame(quadro);quadro=0;voo=1}
  if(!ini.moveu)return;if(zoom>1.3)zoom=Math.max(1.3,zoom*.95);let o=Math.atan2(foco[1],foco[0])/G,a=Math.asin(foco[2])/G;o-=(e.clientX-ini.x)/R/G;a=Math.max(-75,Math.min(80,a+(e.clientY-ini.y)/R/G));ini.x=e.clientX;ini.y=e.clientY;foco=vet(o,a);desenha()});
tela.addEventListener('pointercancel',()=>ini=null);
tela.addEventListener('pointerup',e=>{const i=ini;ini=null;if(!i||i.moveu)return;const q=tela.getBoundingClientRect(),x=e.clientX-q.left-sx,y=e.clientY-q.top-sy;let m=24,quem=null;
  for(const id in rotas){const p=rotas[id][0],v=vet(p[1],p[2]);if(Z(v)<0||id===atual)continue;const d=Math.hypot(X(v)*R-x,Y(v)*R-y);if(d<m){m=d;quem=id}}if(quem)aoEscolher(quem)});
const mede=()=>{const q=tela.getBoundingClientRect(),a=alvo.getBoundingClientRect();if(!q.width||!a.width)return;W=q.width;H=q.height;L=a.width;ax=a.left-q.left+L/2;ay=a.top-q.top+a.height/2;
  dpr=Math.min(W<700?2:1.5,devicePixelRatio||1);tela.width=Math.round(W*dpr);tela.height=Math.round(H*dpr);if(!quadro&&atual)[foco,zoom]=enquadra(atual);desenha()};
const ro=new ResizeObserver(mede);ro.observe(tela);ro.observe(alvo);
document.fonts?.ready.then(()=>desenha());
return{vai,pausa:v=>{parado=v;desenha()}};
};

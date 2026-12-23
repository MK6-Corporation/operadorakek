{
const WHATS='5527995115485'; // número que recebe os contatos e cadastros
const TITULO=document.title;
const $=i=>document.getElementById(i);
const zap=t=>'https://wa.me/'+WHATS+'?text='+encodeURIComponent(t);
const e=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const dt=s=>{const[a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d)};
const z=n=>String(n).padStart(2,'0');
const cur=s=>{const d=dt(s);return z(d.getDate())+'/'+z(d.getMonth()+1)+'/'+d.getFullYear()};
const per=p=>{const a=dt(p.ini),b=dt(p.fim),mesmo=a.getMonth()===b.getMonth();return a.getDate()+(mesmo?'':' de '+MES[a.getMonth()])+' a '+b.getDate()+' de '+MES[b.getMonth()]+' de '+b.getFullYear()};
const dur=p=>p.noites?p.noites+' noites':p.dias.length+' dias';
const lim=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const parc=p=>p.preco.n+'x de '+p.moeda+'\u00a0'+p.preco.v;
const ent=p=>p.preco.e?'Entrada de '+p.moeda+' '+p.preco.e+' + ':'Por pessoa, no cartão';

/* pacotes que já embarcaram saem do ar sozinhos */
const agora=new Date(),hoje=agora.getFullYear()+'-'+z(agora.getMonth()+1)+'-'+z(agora.getDate());
const ATIVOS=PACOTES.filter(p=>p.ini>=hoje);

const mexe=matchMedia('(prefers-reduced-motion:no-preference)').matches;

/* vitrine B2C */
let tipo='',naTela=null;
const meses=[...new Set(ATIVOS.map(p=>p.ini.slice(0,7)))];
$('mes').innerHTML='<option value="">Todos os meses</option>'+meses.map(m=>'<option value="'+m+'">'+MES[+m.slice(5)-1]+' de '+m.slice(0,4)+'</option>').join('');
const cartao=p=>`<a class="saida" href="#pacote-${p.id}"><figure><img src="img/${p.id}.jpg" alt="${e(p.alt)}" loading="lazy">${p.tag?`<span>${e(p.tag)}</span>`:''}<h4>${e(p.nome)}</h4></figure><div><p><b>${per(p)}</b>${dur(p)}, ${e(p.local)}</p><p class="pr">${ent(p)}<b>${parc(p)}</b>${p.preco.av?'ou '+p.moeda+' '+p.preco.av+' à vista':'por pessoa'}</p></div></a>`;
const nomeMes=m=>MES[+m.slice(5)-1].replace(/^./,c=>c.toUpperCase());
const vitrine=()=>{
  const q=lim($('q').value.trim()),m=$('mes').value;
  const l=ATIVOS.filter(p=>(!tipo||p.tipo===tipo)&&(!m||p.ini.startsWith(m))&&(!q||lim(p.nome+' '+p.local+' '+p.frase+' '+p.tag).includes(q)));
  const ids=l.map(p=>p.id).join();if(ids!==naTela){naTela=ids;$('grade').innerHTML=[...new Set(l.map(p=>p.ini.slice(0,7)))].map(m=>`<section class="mes"><h3>${nomeMes(m)} <span>${m.slice(0,4)}</span></h3><div class="fotos">${l.filter(p=>p.ini.startsWith(m)).map(cartao).join('')}</div></section>`).join('')}
  $('vazio').hidden=l.length>0;
  $('conta').textContent=l.length+(l.length===1?' saída':' saídas')+', em ordem de embarque. Valores por pessoa em apartamento duplo.';
};
$('tipos').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;tipo=b.dataset.t;for(const x of $('tipos').children)x.setAttribute('aria-pressed',x===b);vitrine()};
$('q').oninput=vitrine;$('mes').onchange=vitrine;
$('fBusca').onsubmit=ev=>{ev.preventDefault();vitrine()};
$('limpa').onclick=()=>{$('q').value='';$('mes').value='';$('tipos').children[0].click()};

/* página do pacote */
const UF={'Vitória':'ES','Guarulhos':'SP','Congonhas':'SP','Navegantes':'SC','Galeão':'RJ','Salvador':'BA','Porto Alegre':'RS','Ilhéus':'BA','Recife':'PE','Manaus':'AM'}; // estado que aparece ao lado do aeroporto nos voos
const aero=n=>e(n||'')+(UF[n]?' ('+UF[n]+')':'');
const lista=(t,a,c='')=>a.length?`<div class="${c}"><h3>${t}</h3><ul>${a.map(x=>`<li>${e(x)}</li>`).join('')}</ul></div>`:'';
const detalhe=p=>{
  const di=dt(p.iniRot);
  const dias=p.dias.map(([t,ps],i)=>{const d=new Date(di.getFullYear(),di.getMonth(),di.getDate()+i);return `<details${i===0?' open':''}><summary><b aria-label="Dia ${i+1}">${i+1}</b><span><small>${SEM[d.getDay()]}, ${z(d.getDate())}/${z(d.getMonth()+1)}</small>${e(t)}</span></summary><div>${ps.map(x=>`<p>${e(x)}</p>`).join('')}</div></details>`}).join('');
  const av=p.hosp.some(h=>h.linhas.some(l=>l[1]));
  const hosp=p.hosp.map(h=>`<div class="hot"><h3>${e(h.nome)}</h3><p>${e(h.cat)}</p><table${av?' class="av"':''}><thead><tr><th>Acomodação</th>${av?'<th>À vista</th>':''}<th>${av?'Parcelado sem juros':'Forma de pagamento'}</th></tr></thead><tbody>${h.linhas.map(l=>`<tr><td>${e(l[0])}</td>${av?`<td${l[1]?' data-l="À vista:"':''}>${l[1]?`<b>${e(l[1])}</b>`:''}</td>`:''}<td>${e(l[2])}</td></tr>`).join('')}</tbody></table></div>`).join('');
  const voos=p.voos.length?`<section><h2>Voos previstos</h2><ul class="voos">${p.voos.map(([d,t,h])=>{const [tr,...n]=t.split(' · '),[de,pa]=tr.split(' → '),[sai,che]=h.split(' / ');return `<li><time>${e(d)}</time><div><b>${aero(de)}</b>${e(sai)}</div><i>${e(n.join(' '))}</i><div><b>${aero(pa)}</b>${e(che||'')}</div></li>`}).join('')}</ul></section>`:'';
  const opc=p.opc.length?`<section class="op"><h2>Opcionais</h2><ul>${p.opc.map(o=>`<li><b>${e(o[0])}</b><b>${e(o[1])}</b><p>${e(o[2])}</p></li>`).join('')}</ul></section>`:'';
  const quero=zap('Olá! Tenho interesse no pacote '+p.nome+' ('+per(p)+'). Pode me passar mais informações?');
  const outras=ATIVOS.filter(o=>o.id!==p.id&&o.tipo===p.tipo).sort((a,b)=>Math.abs(dt(a.ini)-dt(p.ini))-Math.abs(dt(b.ini)-dt(p.ini))).slice(0,3);
  $('vPacote').innerHTML=`<div class="dt"><img src="img/${p.id}.jpg" alt="${e(p.alt)}"><div class="x"><a class="v" href="#pacotes">Voltar aos pacotes</a><h1>${e(p.nome)}</h1><p>${e(p.frase)}</p></div></div>
<div class="fatos"><dl class="w"><div><dt>Período</dt><dd>${per(p)}</dd></div><div><dt>Duração</dt><dd>${dur(p)}</dd></div><div><dt>Saída</dt><dd>Vitória</dd></div></dl></div>
<div class="w corpo"><div><section><h2>Roteiro dia a dia</h2><div class="dias">${dias}</div></section><section><h2>O que está no pacote</h2><div class="li">${lista('Inclui',p.inclui)}${lista('Não inclui',p.nao,'n')}</div></section>${voos}<section><h2>Hospedagem e valores por pessoa</h2>${hosp}</section>${opc}<section class="obs"><h2>Informações importantes</h2><ul>${p.obs.map(o=>`<li>${e(o)}</li>`).join('')}</ul></section></div>
<aside class="lado"><p>${ent(p)}</p><strong>${parc(p)}</strong><p>por pessoa${p.id==='foz'||p.id==='bariloche'?'':', em apartamento duplo'}</p>${p.preco.av?`<hr><p>À vista: <b>${p.moeda} ${p.preco.av}</b></p>`:''}<a class="b" target="_blank" rel="noopener" href="${quero}">Quero este pacote</a><small>O botão abre uma conversa no WhatsApp da K&amp;K. Valores sujeitos a disponibilidade.</small></aside></div>
${outras.length?`<div class="mais"><div class="w"><h2>Saídas em datas próximas</h2><div class="fotos">${outras.map(cartao).join('')}</div></div></div>`:''}
<div class="fixo"><p>${ent(p)}<b>${parc(p)}</b></p><a class="b" target="_blank" rel="noopener" href="${quero}">Quero este</a></div>`;
};

/* área das agências */
$('uf').innerHTML='<option value="">Selecione</option>'+'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').map(u=>`<option>${u}</option>`).join('');
$('cnpj').addEventListener('input',ev=>{const n=ev.target.value.replace(/\D/g,'').slice(0,14);ev.target.value=n.replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2}\.\d{3})(\d)/,'$1.$2').replace(/^(.{10})(\d)/,'$1/$2').replace(/^(.{15})(\d)/,'$1-$2')});
const cnpjOk=v=>{const n=v.replace(/\D/g,'');if(n.length!==14||/^(\d)\1+$/.test(n))return false;const dv=t=>{let s=0,p=t-7;for(let i=0;i<t;i++){s+=n[i]*p--;if(p<2)p=9}const r=s%11;return r<2?0:11-r};return dv(12)===+n[12]&&dv(13)===+n[13]};
const cad=v=>{$('fCad').hidden=v;$('fim').hidden=!v;if(v)$('fim').focus()};
$('fCad').onsubmit=ev=>{ev.preventDefault();
  const f=$('fCad'),ruim=[...f.elements].find(x=>x.willValidate&&(!x.checkValidity()||(x.required&&x.type!=='checkbox'&&!x.value.trim())||(x.id==='cnpj'&&!cnpjOk(x.value))||(x.id==='zap'&&x.value.replace(/\D/g,'').length<10)));
  $('eCad').hidden=!ruim;
  if(ruim){const n=ruim.labels[0].textContent.trim();$('eCad').textContent=ruim.id==='ok'?'Marque a autorização de uso dos dados para enviar.':ruim.id==='cnpj'?'Confira o CNPJ: o número não é válido.':'Confira o campo '+n+'.';ruim.focus();return}
  $('zapCad').href=zap('Olá! Quero ser cliente da K&K Operadora.\n\n'+[['Razão social','razao'],['Nome fantasia','fantasia'],['CNPJ','cnpj'],['Cadastur','cadastur'],['Responsável','resp'],['E-mail','mail'],['WhatsApp','zap'],['Cidade','cidade'],['Estado','uf']].filter(x=>$(x[1]).value.trim()).map(x=>x[0]+': '+$(x[1]).value.trim()).join('\n'));
  cad(true)};
$('volta').onclick=()=>cad(false);
/* os pacotes B2B só abrem com o e-mail e a senha certos (membros.js é criptografado) */
let B2B=null;try{B2B=JSON.parse(sessionStorage.getItem('kkB2B'))}catch{}
const b64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const abrir=async(m,s)=>{
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(m.trim().toLowerCase()+'\n'+s),'PBKDF2',false,['deriveKey']);
  const c=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b64(MEMBROS.sal),iterations:600000},k,{name:'AES-GCM',length:256},false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(MEMBROS.iv)},c,b64(MEMBROS.dados))))};
$('fEnt').onsubmit=async ev=>{ev.preventDefault();
  const erro=t=>{$('eEnt').textContent=t;$('eEnt').hidden=!t};erro('');
  if(!$('lmail').value.trim()||!$('lpass').value)return erro('Preencha o e-mail e a senha.');
  if(!globalThis.crypto?.subtle)return erro('Abra o site pelo endereço com https para entrar.');
  $('bEnt').disabled=true;$('bEnt').textContent='Entrando...';
  try{B2B=await abrir($('lmail').value,$('lpass').value);try{sessionStorage.setItem('kkB2B',JSON.stringify(B2B))}catch{}
    $('lpass').value='';membros();location.hash='agencias-pacotes'}
  catch{erro('E-mail ou senha incorretos.');$('lpass').select()}
  $('bEnt').disabled=false;$('bEnt').textContent='Entrar'};
$('sair').onclick=()=>{B2B=null;try{sessionStorage.removeItem('kkB2B')}catch{}$('lista').innerHTML=''};
const val=s=>+s.replace(/\./g,'');
const membros=()=>{const q=lim($('qb').value.trim());
  const l=(B2B||[]).filter(b=>b[2]>=hoje&&lim(b[1]).includes(q)).sort((a,b)=>$('ob').value==='p'?val(a[5])-val(b[5]):a[2].localeCompare(b[2]));
  $('vazioB').hidden=l.length>0;
  $('lista').innerHTML=l.map(b=>`<article class="lin"><img src="img/${b[0]}.jpg" alt="" loading="lazy"><div class="t"><h3>${e(b[1])}</h3><em>Com bloqueio aéreo</em></div><div><span>Saída</span><b>${cur(b[2])}</b></div><div><span>Noites</span><b>${b[3]}</b></div><div class="p"><span>12x de</span><b>R$ ${b[4]}</b></div><div><span>À vista</span><b>R$ ${b[5]}</b></div><a class="b" target="_blank" rel="noopener" href="${zap('Olá! Sou agência cliente e quero reservar: '+b[1]+', saída '+cur(b[2])+'.')}">Reservar</a></article>`).join('')};
$('qb').oninput=membros;$('ob').onchange=membros;

/* navegação */
const MENU={c:[['pacotes','Pacotes'],['sobre','Quem somos'],['contato','Contato']],b:[['agencias','Cadastro'],['agencias-entrar','Entrar'],['contato-agencias','Contato']]};
let area='c',tela='',ultimo='';
const rota=()=>{
  let h=location.hash.slice(1)||'inicio';
  if(h==='agencias-pacotes'&&!B2B){h='agencias-entrar';history.replaceState(null,'','#'+h)}
  const p=h.startsWith('pacote-')&&ATIVOS.find(x=>x.id===h.slice(7));
  const priv=h==='privacidade';
  const mem=h==='agencias-pacotes',b2b=h.startsWith('agencias')||h==='contato-agencias';
  area=b2b?'b':'c';
  $('menu').innerHTML=MENU[area].map(([i,t])=>`<a href="#${i}">${t}</a>`).join('');
  $(b2b?'pB2B':'pB2C').setAttribute('aria-current','true');$(b2b?'pB2C':'pB2B').removeAttribute('aria-current');
  if(h!=='contato'||$('vPacote').hidden)$('vInicio').hidden=b2b||!!p||priv;
  if(h!=='contato'){$('vPacote').hidden=!p}else if(!$('vPacote').hidden)$('vInicio').hidden=true;
  $('vAgencias').hidden=!b2b;
  $('vPriv').hidden=!priv;
  if(b2b&&h!=='contato-agencias'){$('vPorta').hidden=mem;$('vMembros').hidden=!mem;const en=h==='agencias-entrar';$('fEnt').hidden=!en;if(en){$('fCad').hidden=$('fim').hidden=true}else cad(false);for(const[i,on]of[['aCad',!en],['aEnt',en]])on?$(i).setAttribute('aria-current','true'):$(i).removeAttribute('aria-current')}
  if(p)detalhe(p);
  $('zapGeral').href=zap(b2b?'Olá! Sou de uma agência de viagens e quero falar com a K&K.':'Olá! Quero ajuda para escolher minha viagem.');
  document.title=p?p.nome+' | K&K Operadora de Turismo':h==='privacidade'?'Política de privacidade | K&K Operadora de Turismo':TITULO;
  const alvo=h==='contato-agencias'?$('contato'):['pacotes','sobre','contato'].includes(h)?$(h):null;
  const nova=p?h:priv?'priv':b2b?(mem?'mem':'ag'):$('vPacote').hidden?'ini':tela;
  const volta=h==='pacotes'&&ultimo&&$('grade').querySelector('[href="#pacote-'+ultimo+'"]');
  if(volta)volta.scrollIntoView({block:'center',behavior:'instant'});
  else if(alvo)alvo.scrollIntoView({behavior:nova===tela?'auto':'instant'});
  else scrollTo({top:0,behavior:nova===tela?'auto':'instant'});
  document.body.dataset.tela=nova.startsWith('pacote-')?'pac':nova;tela=nova;ultimo=p?p.id:nova.startsWith('pacote-')?ultimo:'';
};
$('ano').textContent=agora.getFullYear();
vitrine();membros();rota();
/* capa: globo, régua de saídas e pacote da vez */
{
const mapa=Object.fromEntries(ATIVOS.filter(p=>ROTAS[p.id]).map(p=>[p.id,ROTAS[p.id]]));
$('regua').innerHTML=meses.map(m=>`<li><b>${nomeMes(m)}</b><div>${ATIVOS.filter(p=>p.ini.startsWith(m)).map(p=>`<button type="button" data-id="${p.id}" aria-pressed="false" aria-label="${e(p.nome)}, ${per(p)}" title="${e(p.nome)}"><i style="background-image:url(img/${p.id}.jpg)"></i>${+p.ini.slice(8)}</button>`).join('')}</div></li>`).join('');
let vez=-1,roda=mexe,relogio;
const globo=criaGlobo({fundo:$('terra'),tela:$('globo'),alvo:$('mundo'),rotas:mapa,movimento:mexe,aoEscolher:id=>{parar();mostra(ATIVOS.findIndex(p=>p.id===id))}});
const mostra=n=>{vez=n;const p=ATIVOS[n];if(!p)return;const v=$('vez');v.href='#pacote-'+p.id;
  v.innerHTML=`<figure><img src="img/${p.id}.jpg" alt="${e(p.alt)}"></figure><div><strong>${e(p.nome)}</strong><span>${per(p)}</span><em>${p.preco.e?'Entrada + ':''}${parc(p)}</em><u>Ver roteiro e valores</u></div>`;
  v.classList.remove('troca');void v.offsetWidth;v.classList.add('troca');
  for(const b of $('regua').querySelectorAll('button')){const on=b.dataset.id===p.id;b.setAttribute('aria-pressed',on);if(on){const o=$('regua');o.scrollTo({left:b.offsetLeft-o.offsetLeft-o.clientWidth/2+24,behavior:mexe?'smooth':'auto'})}}
  globo.vai(p.id);agenda()};
let naVista=true;new IntersectionObserver(l=>{naVista=l[0].isIntersecting},{threshold:.3}).observe($('globo'));
const agenda=()=>{clearTimeout(relogio);if(roda)relogio=setTimeout(()=>naVista&&!document.hidden&&!$('vez').matches(':hover,:focus')?mostra((vez+1)%ATIVOS.length):agenda(),6500)};
const parar=()=>{roda=false;globo.pausa(true);clearTimeout(relogio);$('pausa').textContent='Continuar'};
$('pausa').hidden=!mexe;$('pausa').onclick=()=>{if(roda)parar();else{roda=true;globo.pausa(false);$('pausa').textContent='Pausar';mostra((vez+1)%ATIVOS.length)}};
$('globo').addEventListener('pointerdown',parar);
$('regua').onclick=ev=>{const b=ev.target.closest('button');if(b){parar();mostra(ATIVOS.findIndex(p=>p.id===b.dataset.id))}};
if(ATIVOS.length)mostra(0);else{$('vez').hidden=$('pausa').hidden=true}
}

/* a foto do card cresce até virar a capa do pacote, e volta */
let clicada=null;addEventListener('click',ev=>{const a=ev.target.closest('a[href^="#pacote-"]');clicada=a&&[a.getAttribute('href').slice(8),a.querySelector('img')]},true);
const fotoDe=id=>id&&($('vPacote').hidden?$('grade').querySelector('[href="#pacote-'+id+'"] img'):$('vPacote').querySelector('.dt img'));
addEventListener('hashchange',()=>{
  const h=location.hash.slice(1),id=h.startsWith('pacote-')?h.slice(7):ultimo;
  if(!mexe||!document.startViewTransition||!id||h==='contato')return rota();
  const a=clicada&&clicada[0]===id&&clicada[1].isConnected&&clicada[1].checkVisibility()?clicada[1]:fotoDe(id);clicada=null;if(a)a.style.viewTransitionName='foto-pacote';
  let b;const v=document.startViewTransition(()=>{if(a)a.style.viewTransitionName='';rota();b=fotoDe(id);if(b){b.style.viewTransitionName='foto-pacote'}});
  v.ready.catch(()=>{});v.finished.finally(()=>{if(b)b.style.viewTransitionName=''});
});
}

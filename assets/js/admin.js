const SITUACOES={precisa:'Precisando de ajuda',ajudando:'Alguém está ajudando',atendido:'Já recebeu ajuda'};
const fn=$('form-pedido'),fa=$('form-acesso'),fe=$('form-email'),TIPOS=['application/pdf','image/jpeg','image/png','image/webp'];
let trocando=null,eu=null,editando=null;
const claro=(texto,fazer)=>{const b=cria('button','botao claro',texto);b.onclick=()=>fazer(b);return b};
async function desenha(){
 const [pedidos,acessos]=await Promise.all([api.pedidos(true),api.acessos()]);
 $('lista').replaceChildren(...pedidos.map(p=>{
  const l=cria('article','ficha'),d=cria('div','ficha-texto'),c=cria('div','ficha-acoes');
  d.append(cria('h3','',p.nome),cria('p','',p.visivel?'Os membros estão vendo':'Escondido dos membros'));
  p.ofertas.forEach(o=>d.append(cria('p','oferta','Quer ajudar: '+o.nome+', '+o.fone)));
  if(p.anexos.length){const q=cria('p','','Anexos, só vocês veem: ');p.anexos.forEach((a,n)=>{const b=cria('button','link',a.nome);b.onclick=()=>abreAnexo(b,a);if(n)q.append(', ');q.append(b)});d.append(q)}
  const s=cria('select');s.setAttribute('aria-label','Situação de '+p.nome);
  for(const k in SITUACOES){const o=cria('option','',SITUACOES[k]);o.value=k;s.append(o)}
  s.value=p.situacao;s.onchange=async()=>{if(!await tenta(s,()=>api.mudar(p.id,{situacao:s.value})))s.value=p.situacao;else p.situacao=s.value};
  c.append(s,claro('Editar',()=>abre(p)),claro(p.visivel?'Esconder':'Mostrar',b=>tenta(b,async()=>{await api.mudar(p.id,{visivel:!p.visivel});await desenha()})));
  l.append(d,c);return l}));
 if(!pedidos.length)$('lista').append(cria('p','vazio','Ninguém cadastrado ainda. Clique em "Nova pessoa" para começar.'));
 $('lista-acessos').replaceChildren(...acessos.map(a=>{
  const l=cria('article','ficha'),d=cria('div','ficha-texto'),c=cria('div','ficha-acoes');
  d.append(cria('h3','',a.nome),cria('p','',a.celular+(a.papel==='abencoador'?', abençoador':', administrador')+(a.ativo?'':', desligado')));
  if(a.id!==eu.id&&(a.papel==='abencoador'||eu.papel==='dono'))c.append(claro('Trocar e-mail',()=>{fe.reset();trocando=a;$('em-nome').textContent=a.nome;$('d-email').showModal()}),
   claro(a.ativo?'Desligar':'Ligar',b=>tenta(b,async()=>{await api.ligar(a.id,!a.ativo);await desenha()})));
  l.append(d,c);return l}));
}
function abreAnexo(b,a){const j=PREVIA?null:window.open('','_blank');if(j)j.opener=null;tenta(b,async()=>{try{const u=await api.linkAnexo(a);j?j.location.href=u:location.href=u}catch(e){if(j)j.close();throw e}})}
function abre(p){
 editando=p;fn.reset();$('erro').textContent='';
 $('pd-titulo').textContent=p?'Editar pessoa':'Nova pessoa';
 fn.nome.value=p?p.nome:'';fn.texto.value=p?p.texto:'';
 $('salvar').textContent=p?'Salvar':'Mostrar aos membros';$('d-pedido').showModal();
}
$('novo').onclick=()=>abre(null);
fn.onsubmit=e=>{
 e.preventDefault();const anexos=[...fn.anexos.files];
 if(anexos.some(a=>!TIPOS.includes(a.type)||a.size>10485760)){$('erro').textContent='Os anexos precisam ser PDF ou foto, com até 10 MB cada.';$('erro').scrollIntoView();return}
 tenta($('salvar'),async()=>{
  await api.salvar({id:editando&&editando.id,nome:fn.nome.value.trim(),texto:fn.texto.value.trim(),anexos});
  $('d-pedido').close();await desenha()});
};
$('novo-acesso').onclick=()=>{fa.reset();fa.admin.closest('label').hidden=eu.papel!=='dono';$('d-acesso').showModal()};
fa.onsubmit=e=>{e.preventDefault();tenta($('criar-acesso'),async()=>{
 const v={nome:fa.nome.value.trim(),celular:fa.celular.value,email:fa.email.value.trim(),papel:fa.admin.checked?'admin':'abencoador'};
 if(!/^\d{10,11}$/.test(soNumeros(v.celular)))throw new Aviso('Confira o telefone, com DDD.');
 await api.criarAcesso(v);$('d-acesso').close();await desenha();
 aviso('Acesso de '+v.nome,'Está liberado. Peça para a pessoa abrir o site e clicar em "Primeiro acesso ou esqueci a senha". Ela digita o telefone, recebe um código no e-mail e cria a própria senha.')})};
fe.onsubmit=e=>{e.preventDefault();tenta($('salvar-email'),async()=>{
 await api.trocarEmail(trocando.id,fe.email.value.trim());$('d-email').close();aviso('E-mail trocado','O próximo código de '+trocando.nome+' vai para o e-mail novo.')})};
porta(true).then(x=>{if(x){eu=x;tenta(null,desenha)}});

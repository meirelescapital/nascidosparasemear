const SITUACOES={precisa:'Precisando de ajuda',ajudando:'Alguém está ajudando',atendido:'Já recebeu ajuda'};
const fn=$('form-pedido'),fa=$('form-acesso'),fe=$('form-email'),TIPOS=['application/pdf','image/jpeg','image/png','image/webp'];
let trocando=null,eu=null,editando=null;
const claro=(texto,fazer)=>{const b=cria('button','botao claro',texto);b.onclick=()=>fazer(b);return b};
async function desenha(){
 const [pedidos,acessos]=await Promise.all([api.pedidos(true),api.acessos()]);
 $('lista').replaceChildren(...pedidos.map(p=>{
  const l=cria('article','ficha'),d=cria('div','ficha-texto'),c=cria('div','ficha-acoes');
  d.append(cria('h3','',p.nome),cria('p','',p.visivel?'Aparece no site':'Escondido'));
  if(p.vagas>1)d.append(cria('p','',p.inscritos+' de '+p.vagas+' semeadores'));
  p.ofertas.forEach(o=>{const q=cria('p','oferta','Quer ajudar: '+[o.nome,o.fone,o.email].filter(Boolean).join(', ')+' '),b=cria('button','link','Tirar');b.onclick=()=>excluir('Tirar '+o.nome+' desta ajuda? O lugar volta a ficar livre.',()=>api.tirarOferta(o.id));q.append(b);d.append(q)});
  if(p.anexos.length){const q=cria('p','','Anexos: ');p.anexos.forEach((a,n)=>{const b=cria('button','link',a.nome);b.onclick=()=>abreAnexo(b,a);if(n)q.append(', ');q.append(b)});d.append(q)}
  const s=cria('select');s.setAttribute('aria-label','Situação de '+p.nome);
  for(const k in SITUACOES){const o=cria('option','',SITUACOES[k]);o.value=k;s.append(o)}
  s.value=p.situacao;s.onchange=async()=>{if(!await tenta(s,()=>{if(s.value==='precisa'&&p.inscritos>=p.vagas)throw new Aviso('Já está completo. Para abrir mais lugares, clique em Editar e aumente o número de semeadores.');return api.mudar(p.id,{situacao:s.value})}))s.value=p.situacao;else p.situacao=s.value};
  c.append(s,claro('Editar',()=>abre(p)),claro(p.visivel?'Esconder':'Mostrar',b=>p.visivel?tenta(b,async()=>{await api.mudar(p.id,{visivel:false});await desenha()}):mostrar(p)),claro('Excluir',()=>excluir('Excluir '+p.nome+' de vez? A história, os anexos e os contatos de quem quis ajudar são apagados e não voltam.',()=>api.excluir(p))));
  l.append(d,c);return l}));
 if(!pedidos.length)$('lista').append(cria('p','vazio','Ninguém cadastrado ainda. Clique em "Nova pessoa" para começar.'));
 $('lista-acessos').replaceChildren(...acessos.map(a=>{
  const l=cria('article','ficha'),d=cria('div','ficha-texto'),c=cria('div','ficha-acoes');
  d.append(cria('h3','',a.nome),cria('p','',a.celular+(a.papel==='abencoador'?', semeador':', administrador')+(a.ativo?'':', desligado')));
  if(a.id!==eu.id&&(a.papel==='abencoador'||eu.papel==='dono'))c.append(claro('Trocar e-mail',()=>{fe.reset();trocando=a;$('em-nome').textContent=a.nome;$('d-email').showModal()}),
   claro(a.ativo?'Desligar':'Ligar',b=>tenta(b,async()=>{await api.ligar(a.id,!a.ativo);await desenha()})));
  l.append(d,c);return l}));
}
function mostrar(p){$('mo-texto').textContent='Qualquer pessoa vai poder ler: “'+p.texto+'” Mostre só se a pessoa autorizou.';$('mo-sim').onclick=()=>tenta($('mo-sim'),async()=>{await api.mudar(p.id,{visivel:true,autorizado_em:new Date().toISOString()});$('d-mostrar').close();await desenha()});$('d-mostrar').showModal()}
function excluir(texto,faz){$('ex-texto').textContent=texto;$('ex-sim').onclick=()=>tenta($('ex-sim'),async()=>{await faz();$('d-excluir').close();await desenha()});$('d-excluir').showModal()}
function abre(p){
 editando=p;fn.reset();$('erro').textContent='';
 $('pd-titulo').textContent=p?'Editar pessoa':'Nova pessoa';
 fn.nome.value=p?p.nome:'';fn.texto.value=p?p.texto:'';fn.vagas.value=p?p.vagas:1;
 $('salvar').textContent=p?'Salvar':'Mostrar no site';$('d-pedido').showModal();
}
$('novo').onclick=()=>abre(null);
fn.onsubmit=e=>{
 e.preventDefault();const anexos=[...fn.anexos.files];
 if(anexos.some(a=>!TIPOS.includes(a.type)||a.size>10485760)){$('erro').textContent='Os anexos precisam ser PDF ou foto, com até 10 MB cada.';$('erro').scrollIntoView();return}
 tenta($('salvar'),async()=>{
  await api.salvar({id:editando&&editando.id,nome:fn.nome.value.trim(),texto:fn.texto.value.trim(),vagas:+fn.vagas.value,anexos});
  $('d-pedido').close();await desenha()});
};
$('novo-acesso').onclick=()=>{fa.reset();$('d-acesso').showModal()};
fa.onsubmit=e=>{e.preventDefault();tenta($('criar-acesso'),async()=>{
 const v={nome:fa.nome.value.trim(),celular:fa.celular.value,email:fa.email.value.trim()};
 if(!/^\d{10,11}$/.test(soNumeros(v.celular)))throw new Aviso('Confira o telefone, com DDD.');
 await api.criarAcesso(v);$('d-acesso').close();await desenha();
 aviso('Acesso de '+v.nome,'Está liberado. Peça para a pessoa abrir o site e clicar em Administração, no rodapé, e depois em "Primeiro acesso ou esqueci a senha". Ela digita o telefone, recebe um código no e-mail e cria a própria senha.')})};
fe.onsubmit=e=>{e.preventDefault();tenta($('salvar-email'),async()=>{
 await api.trocarEmail(trocando.id,fe.email.value.trim());$('d-email').close();aviso('E-mail trocado','O próximo código de '+trocando.nome+' vai para o e-mail novo.')})};
porta(true).then(x=>{if(x){eu=x;$('novo-acesso').hidden=eu.papel!=='dono';tenta(null,desenha)}});

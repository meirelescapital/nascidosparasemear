const ROTULO={precisa:'Quero ajudar',ajudando:'Alguém já está ajudando',atendido:'Já recebeu ajuda'};
let atual=null;
async function desenha(){
 const lista=await api.pedidos(false);
 $('pessoas').replaceChildren(...lista.filter(p=>p.visivel).map(p=>{
  const a=cria('article','pessoa'),d=cria('div');
  const b=cria('button','botao',p.jaAjudo&&p.situacao!=='atendido'?'Você já está ajudando':ROTULO[p.situacao]);
  b.disabled=p.jaAjudo||p.situacao!=='precisa';b.onclick=()=>ajudar(p);
  d.append(cria('h2','',p.nome),cria('p','historia',p.texto));
  if(p.vagas>1)d.append(cria('p','divisao','Ajuda dividida entre '+p.vagas+' abençoadores. '+(p.inscritos===0?'Ninguém entrou ainda.':p.inscritos===1?'1 já entrou.':p.inscritos+' já entraram.')));
  if(p.jaAjudo&&p.anexos.length){const q=cria('p','anexo','Conta ou documento: ');p.anexos.forEach((x,n)=>{const l=cria('button','link',x.nome);l.onclick=()=>abreAnexo(l,x);if(n)q.append(', ');q.append(l)});d.append(q)}
  d.append(b);a.append(d);return a}));
 if(!$('pessoas').children.length)$('pessoas').append(cria('p','vazio','Ninguém por aqui agora. Quando houver, aparece aqui.'));
}
function ajudar(p){atual=p;$('form-ajudar').reset();$('aj-texto').textContent='Você está se oferecendo para ajudar: '+p.nome+'. A equipe chama você e combina a melhor forma.';$('d-ajudar').showModal()}
const botaoDe=f=>f.querySelector('.botao:not(.claro)');
const foneOk=t=>{if(!/^\d{10,11}$/.test(soNumeros(t)))throw new Aviso('Confira o WhatsApp, com DDD.');return t.trim()};
$('form-ajudar').onsubmit=e=>{e.preventDefault();const f=e.target;tenta(botaoDe(f),async()=>{
 const fone=foneOk(f.fone.value);
 try{await api.ajudar(atual.id,f.nome.value.trim(),fone)}catch(x){if(x instanceof Aviso){$('d-ajudar').close();await desenha()}throw x}
 $('d-ajudar').close();await desenha();aviso('Obrigado por semear','A equipe recebeu o seu contato e vai falar com você. Depois da ajuda, essa pessoa segue acompanhada, com orientação para se organizar.')})};
porta(false).then(eu=>eu&&tenta(null,desenha));

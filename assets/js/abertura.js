// Página aberta: mostra as histórias liberadas e recebe o "Quero ajudar".
(()=>{
const PREVIA=!(SEMEAR.url&&SEMEAR.chave),$=id=>document.getElementById(id),f=$('form-ajudar'),d=$('d-ajudar');
const cria=(tag,classe,texto)=>{const e=document.createElement(tag);if(classe)e.className=classe;if(texto)e.textContent=texto;return e};
const so=t=>t.replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');
const ROTULO={precisa:'Quero ajudar',ajudando:'Alguém já está ajudando',atendido:'Já recebeu ajuda'};
const EXEMPLO=[{id:'1',nome:'Nome fictício',resumo:'Aqui entra um resumo curto da história, com a autorização da pessoa.',situacao:'precisa',vagas:1,inscritos:0},{id:'2',nome:'Outro nome fictício',resumo:'Quando alguém se oferece para ajudar, o botão muda.',situacao:'ajudando',vagas:1,inscritos:1}];
let atual=null;
async function chama(caminho,corpo){
 const r=await fetch(SEMEAR.url+caminho,{method:'POST',headers:{'content-type':'application/json',apikey:SEMEAR.chave},body:JSON.stringify(corpo)});
 const j=await r.json().catch(()=>null);
 if(!r.ok)throw {texto:j&&j.erro};
 return j}
async function desenha(){
 const lista=PREVIA?EXEMPLO:await chama('/rest/v1/rpc/historias',{});
 $('lista').replaceChildren(...lista.map(p=>{
  const a=cria('article'),b=cria('button','botao',ROTULO[p.situacao]);
  a.append(cria('h3','',p.nome),cria('p','resumo',p.resumo));
  if(p.vagas>1)a.append(cria('p','divisao','Ajuda dividida entre '+p.vagas+' semeadores. '+(p.inscritos===0?'Ninguém entrou ainda.':p.inscritos===1?'1 já entrou.':p.inscritos+' já entraram.')));
  b.disabled=p.situacao!=='precisa';
  b.onclick=()=>{atual=p;f.reset();$('aj-erro').textContent='';$('aj-texto').textContent='Você está se oferecendo para ajudar: '+p.nome+'. A administração vai entrar em contato com você.';d.showModal()};
  a.append(b);return a}));
 // Sem ninguém para mostrar, a parte das histórias nem aparece.
 $('historias').hidden=$('ver').hidden=!lista.length}
document.querySelectorAll('[data-sai]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
['nome','email','fone'].forEach(n=>f[n].addEventListener('input',()=>f[n].setCustomValidity('')));
f.onsubmit=async e=>{
 e.preventDefault();const erro=(n,m)=>{f[n].setCustomValidity(m);f[n].reportValidity()};
 if(f.nome.value.trim().split(/\s+/).length<2)return erro('nome','Escreva o nome e o sobrenome');
 if(!/^\d{10,11}$/.test(so(f.fone.value)))return erro('fone','Confira o WhatsApp, com DDD');
 const b=f.querySelector('.botao');b.disabled=true;$('aj-erro').textContent='';
 try{
  if(!PREVIA)await chama('/functions/v1/acessos',{acao:'ajudar',id:atual.id,nome:f.nome.value,email:f.email.value,celular:f.fone.value,site:f.site.value});
  d.close();$('d-obrigado').showModal();desenha().catch(()=>{})
 }catch(x){$('aj-erro').textContent=x&&x.texto||'Não deu certo. Confira a internet e tente de novo.'}
 finally{b.disabled=false}};
desenha().catch(()=>{});
})();

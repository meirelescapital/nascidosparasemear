const PREVIA=!(SEMEAR.url&&SEMEAR.chave);
const $=id=>document.getElementById(id);
const cria=(tag,classe,texto)=>{const e=document.createElement(tag);if(classe)e.className=classe;if(texto)e.textContent=texto;return e};
const soNumeros=t=>t.replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');
class Aviso extends Error{}
document.querySelectorAll('[data-fechar]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
if(!PREVIA)document.querySelectorAll('.previa').forEach(e=>e.remove());
function aviso(titulo,texto){$('av-titulo').textContent=titulo;$('av-texto').textContent=texto;if(!$('d-aviso').open)$('d-aviso').showModal()}
// Trava o botão enquanto trabalha e mostra o erro em português.
async function tenta(botao,fazer){
 if(botao)botao.disabled=true;
 try{await fazer();return true}
 catch(e){aviso('Não deu certo',e instanceof Aviso?e.message:'Confira a internet e tente de novo.');return false}
 finally{if(botao)botao.disabled=false}
}
const api=PREVIA?previa():real();

function real(){
 const db=supabase.createClient(SEMEAR.url,SEMEAR.chave);
 const sem=async p=>{const {data,error}=await p;if(error)throw error;return data};
 const funcao=async corpo=>{
  const {data,error}=await db.functions.invoke('acessos',{body:corpo});
  if(error){let m;try{m=(await error.context.json()).erro}catch(e){}throw m?new Aviso(m):error}
  return data};
 const sessao=async s=>{const {error}=await db.auth.setSession(s);if(error)throw error};
 return {
  async eu(){
   const {data:{session}}=await db.auth.getSession();if(!session)return null;
   return sem(db.from('perfis').select('id,nome,papel,ativo,trocar_senha').eq('id',session.user.id).maybeSingle())},
  async entrar(quem,senha){
   await sessao(await funcao({acao:'entrar',celular:quem,senha}));
   const eu=await this.eu();
   if(!eu||!eu.ativo||eu.papel==='abencoador'){await this.sair();throw new Aviso('Este acesso está desligado. Fale com a equipe.')}
   return eu},
  pedirCodigo:quem=>funcao({acao:'codigo',celular:quem}),
  async confirmarCodigo(quem,codigo){await sessao(await funcao({acao:'confirmar',celular:quem,codigo}));return this.eu()},
  async trocarSenha(nova){
   const {error}=await db.auth.updateUser({password:nova});
   if(error&&error.code!=='same_password')throw error.code==='weak_password'?new Aviso('Essa senha é fácil de adivinhar. Escolha outra.'):error;
   await sem(db.rpc('senha_trocada'))},
  sair:()=>db.auth.signOut({scope:'local'}),
  async pedidos(admin){
   const {data:{session}}=await db.auth.getSession();if(!session)throw new Aviso('Entre de novo, por favor.');
   const l=await sem(db.from('pedidos').select('id,nome,historia,situacao,visivel,vagas,inscritos,ofertas(id,nome,whatsapp,email,membro_id),anexos(nome_arquivo,caminho)').order('criado_em',{ascending:false}));
   return l.map(p=>({id:p.id,nome:p.nome,texto:p.historia,situacao:p.situacao,visivel:p.visivel,vagas:p.vagas,inscritos:p.inscritos,jaAjudo:!admin&&(p.ofertas||[]).some(o=>o.membro_id===session.user.id),
    anexos:(p.anexos||[]).map(a=>({nome:a.nome_arquivo,caminho:a.caminho})),ofertas:(p.ofertas||[]).map(o=>({id:o.id,nome:o.nome,fone:o.whatsapp,email:o.email}))}))},
  async ajudar(id,nome,fone){const {error}=await db.rpc('quero_ajudar',{p_pedido:id,p_nome:nome,p_whatsapp:fone});
   if(error)throw error.code==='P0001'?new Aviso('Outra pessoa acabou de se oferecer para ajudar. Obrigado pela vontade!'):error.code==='P0002'?new Aviso('Você já está ajudando essa pessoa.'):error},
  async salvar(v){
   const linha={nome:v.nome,historia:v.texto,vagas:v.vagas,autorizado_em:new Date().toISOString()};
   // Só aparece no site depois que tudo foi guardado.
   const id=v.id||(await sem(db.from('pedidos').insert({...linha,visivel:false}).select('id').single())).id;
   if(v.id)await sem(db.from('pedidos').update(linha).eq('id',id));
   for(const a of v.anexos){const caminho=id+'/'+crypto.randomUUID();
    await sem(db.storage.from('anexos').upload(caminho,a,{contentType:a.type}));
    await sem(db.from('anexos').insert({pedido_id:id,nome_arquivo:a.name.slice(-255),caminho}))}
   if(!v.id)await sem(db.from('pedidos').update({visivel:true}).eq('id',id))},
  mudar:(id,v)=>sem(db.from('pedidos').update(v).eq('id',id)),
  async excluir(p){const c=p.anexos.map(a=>a.caminho);if(c.length)await sem(db.storage.from('anexos').remove(c));await sem(db.from('pedidos').delete().eq('id',p.id))},
  tirarOferta:id=>sem(db.from('ofertas').delete().eq('id',id)),
  async linkAnexo(a){return (await sem(db.storage.from('anexos').createSignedUrl(a.caminho,60))).signedUrl},
  async acessos(){return sem(db.from('perfis').select('id,nome,celular,papel,ativo').order('nome'))},
  criarAcesso:v=>funcao({acao:'criar',...v}),
  trocarEmail:(id,email)=>funcao({acao:'email',id,email}),
  ligar:(id,ativo)=>funcao({acao:'ligar',id,ativo})
 };
}

// Prévia: fica só nesta aba do navegador e some quando ela é fechada.
function previa(){
 let d;try{d=JSON.parse(sessionStorage.getItem('semear2'))}catch(e){}
 d=d||{pedidos:[
  {id:'1',nome:'Nome fictício',texto:'Aqui entra a história, contada do jeito da própria pessoa: o que aconteceu, como ela está hoje e que tipo de ajuda faria diferença.',situacao:'precisa',visivel:true,vagas:4,inscritos:1,anexos:[],ofertas:[]},
  {id:'2',nome:'Outro nome fictício',texto:'Quando alguém se oferece para ajudar, o botão muda. Assim, os outros sabem que essa pessoa já está sendo cuidada.',situacao:'ajudando',visivel:true,vagas:1,inscritos:1,anexos:[],ofertas:[{nome:'Nome de quem se ofereceu',fone:'WhatsApp dele'}]}],
  acessos:[{id:'4',nome:'Você',celular:'11900000000',papel:'dono',ativo:true},{id:'5',nome:'Pastor',celular:'11900000001',papel:'admin',ativo:true},{id:'6',nome:'Nome do semeador',celular:'11900000002',papel:'abencoador',ativo:true}]};
 const g=()=>{try{sessionStorage.setItem('semear2',JSON.stringify(d))}catch(e){}};
 const acha=id=>d.pedidos.find(p=>p.id===id),novo=()=>String(Date.now());
 return {
  eu:async()=>({id:'4',papel:'dono',ativo:true}),entrar:async()=>({papel:'dono'}),pedirCodigo:async()=>{},confirmarCodigo:async()=>({papel:'dono'}),trocarSenha:async()=>{},sair:async()=>{},
  pedidos:async admin=>d.pedidos.filter(p=>admin||p.visivel),
  ajudar:async(id,nome,fone)=>{const p=acha(id);p.ofertas.push({nome,fone});p.situacao='ajudando';g()},
  salvar:async v=>{const l={nome:v.nome,texto:v.texto,vagas:v.vagas},an=v.anexos.map(a=>({nome:a.name}));
   if(v.id){const p=acha(v.id);Object.assign(p,l);p.anexos.push(...an)}else d.pedidos.unshift({id:novo(),...l,situacao:'precisa',visivel:true,inscritos:0,anexos:an,ofertas:[]});g()},
  mudar:async(id,v)=>{Object.assign(acha(id),v);g()},
  excluir:async p=>{d.pedidos=d.pedidos.filter(x=>x.id!==p.id);g()},tirarOferta:async()=>{},
  linkAnexo:async()=>{throw new Aviso('Na prévia, o anexo não é guardado.')},
  acessos:async()=>d.acessos,
  criarAcesso:async v=>{d.acessos.push({id:novo(),...v,celular:soNumeros(v.celular),ativo:true});g()},
  trocarEmail:async()=>{},ligar:async(id,ativo)=>{d.acessos.find(a=>a.id===id).ativo=ativo;g()}
 };
}
function abreAnexo(b,a){const j=PREVIA?null:window.open('','_blank');if(j)j.opener=null;tenta(b,async()=>{try{const u=await api.linkAnexo(a);j?j.location.href=u:location.href=u}catch(e){if(j)j.close();throw e}})}
// Páginas de dentro: confere quem entrou antes de mostrar qualquer coisa.
async function porta(soAdmin){
 document.querySelectorAll('[data-sair]').forEach(a=>a.onclick=async e=>{e.preventDefault();try{await api.sair()}catch(x){}location.href='index.html'});
 let eu;try{eu=await api.eu()}catch(e){aviso('Não deu certo','Confira a internet e abra a página de novo.');return null}
 if(!eu||!eu.ativo||eu.trocar_senha){location.replace('entrar.html');return null}
 const adm=eu.papel!=='abencoador';
 if(soAdmin&&!adm){location.replace('index.html');return null}
 document.querySelectorAll('[data-admin]').forEach(e=>e.hidden=!adm);
 return eu;
}

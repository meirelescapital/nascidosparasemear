const recado=$('recado');
function olho(b,campo,risco){b.onclick=()=>{const v=campo.type==='password';campo.type=v?'text':'password';risco.style.display=v?'none':'';b.setAttribute('aria-label',v?'Esconder a senha':'Mostrar a senha')}}
olho($('mostrar'),$('senha'),$('risco'));
const vaiEntrar=()=>{$('entrar').scrollIntoView({block:'center'});$('quem').focus({preventScroll:true})};
const destino=eu=>location.href=eu.papel==='abencoador'?'membros.html':'administracao.html';
let dentro=null;
document.querySelectorAll('.ver').forEach(b=>b.onclick=()=>{if(dentro)return location.href='membros.html';recado.textContent='Entre com o seu acesso para conhecer as pessoas.';vaiEntrar()});
document.querySelector('.acesso').onclick=e=>{e.preventDefault();dentro?destino(dentro):vaiEntrar()};
let confirmado=null;
const mostra=id=>['entrar','pedir','nova'].forEach(f=>$(f).hidden=f!==id);
const diz=(id,texto)=>$(id).querySelector('[role=status]').textContent=texto;
// Quem já confirmou o código só escolhe a senha.
function pedirNovaSenha(eu){dentro=null;confirmado=eu;mostra('nova');$('campo-codigo').hidden=true;diz('nova','Use pelo menos 8 letras ou números.');$('nova1').focus()}
$('esqueci').onclick=()=>{$('fone').value=$('quem').value;mostra('pedir');$('fone').focus()};
document.querySelectorAll('[data-voltar]').forEach(b=>b.onclick=()=>{if(confirmado){confirmado=null;api.sair().catch(()=>{})}mostra('entrar')});
async function envia(f,fazer){const b=f.querySelector('.botao');b.disabled=true;try{await fazer()}catch(e){f.querySelector('[role=status]').textContent=e instanceof Aviso?e.message:'Não deu certo. Confira a internet e tente de novo.'}finally{b.disabled=false}}
$('entrar').onsubmit=e=>{e.preventDefault();envia(e.target,async()=>{
 if(!PREVIA&&(!$('quem').value.trim()||!$('senha').value))throw new Aviso('Preencha o telefone e a senha.');
 const eu=await api.entrar($('quem').value,$('senha').value);
 eu.trocar_senha?pedirNovaSenha(eu):destino(eu)})};
$('pedir').onsubmit=e=>{e.preventDefault();envia(e.target,async()=>{
 if(!/^\d{10,11}$/.test(soNumeros($('fone').value)))throw new Aviso('Confira o telefone, com DDD.');
 await api.pedirCodigo($('fone').value);
 confirmado=null;$('nova').reset();$('campo-codigo').hidden=false;mostra('nova');$('codigo').focus();
 diz('nova','Se o seu telefone estiver liberado, o código chega em alguns minutos. Olhe também o spam.')})};
$('nova').onsubmit=e=>{e.preventDefault();envia(e.target,async()=>{
 if($('nova1').value.length<8)throw new Aviso('Use pelo menos 8 letras ou números.');
 if($('nova1').value!==$('nova2').value)throw new Aviso('As duas senhas estão diferentes.');
 if(!confirmado){
  if(!$('codigo').value.trim())throw new Aviso('Digite o código que chegou no e-mail.');
  confirmado=await api.confirmarCodigo($('fone').value,$('codigo').value);
  if(!confirmado)throw new Aviso('Este acesso está desligado. Fale com a equipe.');
  $('campo-codigo').hidden=true}
 await api.trocarSenha($('nova1').value);destino(confirmado)})};
if(!PREVIA)api.eu().then(eu=>{if(eu&&eu.ativo)eu.trocar_senha?pedirNovaSenha(eu):dentro=eu}).catch(()=>{});

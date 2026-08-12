const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const defaultMembers = [
  {name:'Ohlavrack', cls:'Membro'}, {name:'NathelSyorori', cls:'Membro'},
  {name:'Antônio', cls:'Membro'}, {name:'Blissboyer', cls:'Membro'}, {name:'Boleta', cls:'Membro'}
];
const order = ['Ohlavrack','NathelSyorori','Antônio','Blissboyer','Boleta'];
const cfg = window.SUPABASE_CONFIG || {};
const configured = cfg.url && cfg.anonKey && !cfg.url.includes('COLE_AQUI') && !cfg.anonKey.includes('COLE_AQUI');
const client = configured ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;
let members = defaultMembers, rotation = {cycle:1,claimed:[]}, notices = [], kundun = null, gallery = [], isAdmin = false, view = new Date();
view.setDate(1);

function initials(n){return n.split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase()}
function escapeHtml(v){return String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function adminUI(){
  $$('.admin-only').forEach(el=>el.classList.toggle('hidden-admin',!isAdmin));
  $('#authStatus').textContent=isAdmin?'R5: Ohlavrack':'Visitante';
  $('#loginBtn').textContent=isAdmin?'Sair':'R5 / Admin';
}
function renderMembers(){
  $('#memberCount').textContent=members.length;
  $('#members').innerHTML=members.map(m=>`<div class="member"><div class="avatar">${initials(escapeHtml(m.name))}</div><div><b>${escapeHtml(m.name)}</b><small>${escapeHtml(m.cls||'Membro')}</small></div></div>`).join('');
}
function rotationNames(){return [...order,...members.map(m=>m.name).filter(n=>!order.includes(n))]}
function renderRotation(){
  const names=rotationNames();
  $('#cycleBadge').textContent=`Ciclo ${rotation.cycle}`;
  $('#rotation').innerHTML=names.map((name,i)=>{
    const done=rotation.claimed.includes(name), next=!done && rotation.claimed.length===i;
    return `<div class="player ${done?'done':''} ${next?'next':''}"><div class="num">${String(i+1).padStart(2,'0')}</div><h3>${escapeHtml(name)}</h3><p>${done?'Arcanjo recebido':'Aguardando sua vez'}</p><span class="status">${done?'✓ RECEBEU':next?'PRÓXIMO':'NA FILA'}</span></div>`;
  }).join('');
  $('#claimNext').disabled=!isAdmin || rotation.claimed.length>=names.length;
}
function renderNotices(){
  $('#noticeList').innerHTML=notices.length ? notices.map(n=>`<div class="notice-item">${escapeHtml(n.text)}</div>`).join('') : '<p class="muted">Nenhum recado ainda.</p>';
}
function renderKundun(){
  if(kundun?.event_date){
    $('#kundunDate').value=kundun.event_date;
    $('#kundunTime').value=(kundun.event_time||'').slice(0,5);
    $('#kundunStatus').textContent=`Próximo Kundun: ${new Intl.DateTimeFormat('pt-BR').format(new Date(kundun.event_date+'T00:00:00'))} às ${(kundun.event_time||'').slice(0,5)||'horário não informado'}.`;
  } else $('#kundunStatus').textContent='Kundun ainda não agendado.';
}
function renderGallery(){
  const box=$('#gallery');
  if(!gallery.length){box.innerHTML='<div class="gallery-slot"><span>🐉</span><b>Galeria vazia</b><small>O R5 pode adicionar fotos e bonecos da Casa.</small></div>';return;}
  box.innerHTML=gallery.map(g=>`<div class="gallery-card"><img src="${escapeHtml(g.image_url)}" alt="${escapeHtml(g.title)}"><div><b>${escapeHtml(g.title)}</b>${isAdmin?`<button class="delete-photo" data-id="${g.id}">Excluir</button>`:''}</div></div>`).join('');
  $$('.delete-photo').forEach(btn=>btn.onclick=()=>deleteGallery(btn.dataset.id));
}
function localDate(y,m,d){return new Date(y,m,d)}
function renderCalendar(){
  const y=view.getFullYear(),m=view.getMonth(),first=localDate(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
  $('#monthTitle').textContent=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(view);
  const today=new Date(); let out='';
  for(let i=0;i<first;i++)out+='<div class="day empty"></div>';
  for(let d=1;d<=days;d++){
    const date=localDate(y,m,d),dow=date.getDay(),iso=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday=date.toDateString()===today.toDateString(), siege=dow===0, isBoss=kundun?.event_date===iso;
    out+=`<div class="day ${isToday?'today':''} ${siege?'siege':''}"><span class="num">${d}</span>${siege?'<span class="event">⚔ Cerco 20:30</span>':''}${isBoss?'<span class="event boss">☠ Kundun '+escapeHtml((kundun.event_time||'').slice(0,5))+'</span>':''}</div>`;
  }
  $('#calendar').innerHTML=out;
}
async function loadAll(){
  if(!client){adminUI(); renderAll(); return;}
  const [m,r,n,k,g]=await Promise.all([
    client.from('members').select('*').order('created_at',{ascending:true}),
    client.from('rotation_state').select('*').eq('id',1).maybeSingle(),
    client.from('notices').select('*').order('created_at',{ascending:false}).limit(8),
    client.from('kundun').select('*').eq('id',1).maybeSingle(),
    client.from('gallery').select('*').order('created_at',{ascending:false})
  ]);
  if(!m.error && m.data?.length)members=m.data;
  if(!r.error && r.data)rotation={cycle:r.data.cycle,claimed:Array.isArray(r.data.claimed)?r.data.claimed:[]};
  if(!n.error)notices=n.data||[];
  if(!k.error)kundun=k.data;
  if(!g.error)gallery=g.data||[];
  renderAll();
}
function renderAll(){renderMembers();renderRotation();renderNotices();renderKundun();renderGallery();renderCalendar();adminUI();}
async function saveRotation(){const {error}=await client.from('rotation_state').upsert({id:1,cycle:rotation.cycle,claimed:rotation.claimed,updated_at:new Date().toISOString()});if(error)alert('Erro ao salvar Arcanjo: '+error.message)}
async function requireAdmin(){if(!isAdmin){alert('Somente o Administrador/R5 pode alterar esta informação.');return false}return true}

$('#claimNext').onclick=async()=>{
  if(!(await requireAdmin()))return;
  const names=rotationNames(), next=names.find(n=>!rotation.claimed.includes(n));
  if(!next)return;
  rotation.claimed.push(next);
  if(rotation.claimed.length===names.length){await saveRotation(); renderRotation(); if(confirm('Todos receberam a arma do Arcanjo. Iniciar um novo ciclo agora?')){rotation={cycle:rotation.cycle+1,claimed:[]};await saveRotation();}}
  else await saveRotation();
  renderRotation();
};
$('#resetRotation').onclick=async()=>{if(!(await requireAdmin()))return;if(confirm('Começar um novo ciclo da Arma do Arcanjo?')){rotation={cycle:rotation.cycle+1,claimed:[]};await saveRotation();renderRotation()}};
$('#addMember').onclick=async()=>{
  if(!(await requireAdmin()))return;
  const name=$('#memberName').value.trim(); if(!name)return;
  const {error}=await client.from('members').insert({name,class:$('#memberClass').value.trim()||'Membro'});
  if(error)alert('Não foi possível cadastrar: '+error.message); else {$('#memberName').value='';$('#memberClass').value='';await loadAll()}
};
$('#saveNotice').onclick=async()=>{
  if(!(await requireAdmin()))return;
  const text=$('#noticeText').value.trim();if(!text)return;
  const {error}=await client.from('notices').insert({text});if(error)alert(error.message);else{$('#noticeText').value='';await loadAll()}
};
$('#saveKundun').onclick=async()=>{
  if(!(await requireAdmin()))return;
  const event_date=$('#kundunDate').value,event_time=$('#kundunTime').value;if(!event_date)return;
  const {error}=await client.from('kundun').upsert({id:1,event_date,event_time,updated_at:new Date().toISOString()});if(error)alert(error.message);else await loadAll();
};
$('#uploadGallery').onclick=async()=>{
  if(!(await requireAdmin()))return;
  const file=$('#galleryFile').files[0], title=$('#galleryTitle').value.trim()||file?.name||'Foto da Casa Targaryen';
  if(!file){alert('Escolha uma imagem.');return}
  if(file.size>5*1024*1024){alert('Use uma imagem de até 5 MB.');return}
  const path=`${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
  const up=await client.storage.from('gallery').upload(path,file,{upsert:false});
  if(up.error){alert('Erro no upload: '+up.error.message);return}
  const {data:urlData}=client.storage.from('gallery').getPublicUrl(path);
  const ins=await client.from('gallery').insert({title,image_url:urlData.publicUrl});
  if(ins.error){await client.storage.from('gallery').remove([path]);alert(ins.error.message);return}
  $('#galleryFile').value='';$('#galleryTitle').value='';await loadAll();
};
async function deleteGallery(id){
  if(!(await requireAdmin()))return;if(!confirm('Excluir esta foto da galeria?'))return;
  const item=gallery.find(g=>g.id===id); const {error}=await client.from('gallery').delete().eq('id',id);
  if(error){alert(error.message);return}
  if(item?.image_url){const marker='/storage/v1/object/public/gallery/';const idx=item.image_url.indexOf(marker);if(idx>=0){const path=item.image_url.slice(idx+marker.length);await client.storage.from('gallery').remove([path])}}
  await loadAll();
}

$('#loginBtn').onclick=async()=>{
  if(isAdmin){await client.auth.signOut();isAdmin=false;adminUI();renderAll();return}
  $('#loginModal').classList.remove('hidden');$('#loginUser').focus();
};
$('#closeLogin').onclick=()=>$('#loginModal').classList.add('hidden');
$('#doLogin').onclick=async()=>{
  const username=$('#loginUser').value.trim().toLowerCase(), password=$('#loginPass').value;
  $('#loginError').textContent='';
  if(username!=='ohlavrac'){ $('#loginError').textContent='Usuário de administrador não reconhecido.';return; }
  if(!client){$('#loginError').textContent='Configure o Supabase antes de usar o login.';return}
  const {data,error}=await client.auth.signInWithPassword({email:'ohlavrac@casatargaryen.local',password});
  if(error){$('#loginError').textContent='Usuário ou senha inválidos.';return}
  const p=await client.from('profiles').select('role,username').eq('id',data.user.id).maybeSingle();
  if(p.error||p.data?.role!=='admin'){await client.auth.signOut();$('#loginError').textContent='Esta conta não possui permissão de R5.';return}
  isAdmin=true;$('#loginModal').classList.add('hidden');$('#loginPass').value='';renderAll();
};

$('#prevMonth').onclick=()=>{view.setMonth(view.getMonth()-1);renderCalendar()};
$('#nextMonth').onclick=()=>{view.setMonth(view.getMonth()+1);renderCalendar()};
$('#todayBtn').onclick=()=>{view=new Date();view.setDate(1);renderCalendar();$('#eventos').scrollIntoView({behavior:'smooth'})};
$('#menuBtn').onclick=()=>document.querySelector('.topbar nav').classList.toggle('open');

async function start(){
  if(!client){
    $('#authStatus').textContent='Configuração pendente';
    $('#loginBtn').disabled=true;
    $('#noticeList').innerHTML='<p class="muted">Conecte o Supabase para ativar a sincronização online.</p>';
    renderAll(); return;
  }
  const session=await client.auth.getSession();
  if(session.data.session){
    const p=await client.from('profiles').select('role').eq('id',session.data.session.user.id).maybeSingle();
    isAdmin=p.data?.role==='admin';
    if(!isAdmin) await client.auth.signOut();
  }
  await loadAll();
  client.channel('guild-sync').on('postgres_changes',{event:'*',schema:'public',table:'members'},loadAll).on('postgres_changes',{event:'*',schema:'public',table:'rotation_state'},loadAll).on('postgres_changes',{event:'*',schema:'public',table:'notices'},loadAll).on('postgres_changes',{event:'*',schema:'public',table:'kundun'},loadAll).on('postgres_changes',{event:'*',schema:'public',table:'gallery'},loadAll).subscribe();
}
start();

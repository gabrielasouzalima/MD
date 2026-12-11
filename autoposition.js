const SESSION_KEY = "mdb_autoposition_session";
const stages = ["Entrada de veículos","Aguardando diagnóstico","Em manutenção","Aguardando revisão","Serviços finalizados"];
const locations = ["Recepção","Pátio","Box 01","Box 02","Box 03","Área de diagnóstico","Área de revisão","Área de veículos finalizados"];

const today = new Date();
const iso = (offset = 0) => { const d = new Date(today); d.setDate(d.getDate() + offset); return d.toISOString().slice(0,10); };

const seed = {
  vehicles: [
    {id:"V001",plate:"OWX1A23",model:"Onix",brand:"Chevrolet",year:"2021",client:"Carlos Mendes",phone:"(31) 98711-2001",entry:iso(-4),due:iso(-1),service:"Diagnóstico de ruído",responsible:"Rafael Souza",location:"Área de diagnóstico",stage:"Aguardando diagnóstico",observations:"Ruído ao passar em lombadas.",diagnosis:{problems:"Buchas da suspensão desgastadas",technical:"Inspecionar bandejas e pivôs",parts:"Buchas e braços",materials:"Graxa",diagnosisDate:iso(-3),mechanic:"Rafael Souza"},execution:{services:"",parts:"",materials:"",responsible:"",start:"",finish:"",observations:""},review:{items:"",pendings:"",result:"",approver:""},history:[{date:iso(-4),type:"Entrada",description:"Veículo recebido na oficina"},{date:iso(-3),type:"Etapa",description:"Movido para Aguardando diagnóstico"}]},
    {id:"V002",plate:"GXH4B89",model:"HB20",brand:"Hyundai",year:"2020",client:"Fernanda Lima",phone:"(31) 99822-1144",entry:iso(-6),due:iso(1),service:"Troca de óleo e filtros",responsible:"Marcos Lima",location:"Box 02",stage:"Em manutenção",observations:"Solicitada troca completa.",diagnosis:{problems:"Manutenção preventiva",technical:"Óleo e filtros dentro do plano",parts:"Filtro de óleo e ar",materials:"Óleo 5W30",diagnosisDate:iso(-5),mechanic:"Rafael Souza"},execution:{services:"Troca de óleo realizada",parts:"Filtro de óleo",materials:"4L de óleo 5W30",responsible:"Marcos Lima",start:iso(-1),finish:"",observations:""},review:{items:"",pendings:"",result:"",approver:""},history:[{date:iso(-6),type:"Entrada",description:"Veículo recebido na oficina"},{date:iso(-5),type:"Diagnóstico",description:"Troca de óleo e filtros programada"},{date:iso(-1),type:"Etapa",description:"Movido para Em manutenção"}]},
    {id:"V003",plate:"HJF3C21",model:"Corolla",brand:"Toyota",year:"2019",client:"Paulo Rocha",phone:"(31) 99104-7788",entry:iso(-2),due:iso(2),service:"Alinhamento e revisão de freios",responsible:"Bruno Costa",location:"Área de revisão",stage:"Aguardando revisão",observations:"Pedir cheque de pressão dos pneus.",diagnosis:{problems:"Desgaste irregular dos pneus",technical:"Revisar amortecedores e geometria",parts:"Pastilhas de freio",materials:"Fluido de freios",diagnosisDate:iso(-1),mechanic:"Rafael Souza"},execution:{services:"Alinhamento e substituição de pastilhas",parts:"Pastilhas dianteiras",materials:"Fluido de freios",responsible:"Bruno Costa",start:iso(-1),finish:iso(),observations:""},review:{items:"Freios, pneus e direção",pendings:"Aguardar teste final",result:"Em análise",approver:"Carlos Andrade"},history:[{date:iso(-2),type:"Entrada",description:"Veículo recebido na oficina"},{date:iso(-1),type:"Execução",description:"Alinhamento e freios concluídos"}]},
    {id:"V004",plate:"LMP7D44",model:"Fiesta",brand:"Ford",year:"2018",client:"Juliana Alves",phone:"(31) 99220-5512",entry:iso(-8),due:iso(-2),service:"Troca de embreagem",responsible:"Marcos Lima",location:"Área de veículos finalizados",stage:"Serviços finalizados",observations:"Serviço aprovado pela cliente.",diagnosis:{problems:"Patinação da embreagem",technical:"Conjunto de embreagem empenado",parts:"Kit completo",materials:"Graxa de alta temperatura",diagnosisDate:iso(-7),mechanic:"Rafael Souza"},execution:{services:"Troca do kit de embreagem",parts:"Kit completo",materials:"Graxa específica",responsible:"Marcos Lima",start:iso(-6),finish:iso(-3),observations:"Teste de rua realizado"},review:{items:"embreagem, acionamento e vazamentos",pendings:"Nenhuma",result:"Aprovado",approver:"Carlos Andrade"},history:[{date:iso(-8),type:"Entrada",description:"Veículo recebido na oficina"},{date:iso(-3),type:"Finalização",description:"Serviço concluído e veículo liberado"}]},
    {id:"V005",plate:"PQA2E18",model:"Renegade",brand:"Jeep",year:"2022",client:"Thiago Gomes",phone:"(31) 98510-0911",entry:iso(),due:iso(4),service:"Inspeção elétrica",responsible:"Bruno Costa",location:"Recepção",stage:"Entrada de veículos",observations:"Bateria descarregando durante a noite.",diagnosis:{problems:"",technical:"",parts:"",materials:"",diagnosisDate:"",mechanic:""},execution:{services:"",parts:"",materials:"",responsible:"",start:"",finish:"",observations:""},review:{items:"",pendings:"",result:"",approver:""},history:[{date:iso(),type:"Entrada",description:"Veículo recebido na oficina"}]}
  ],
  employees:[
    {id:"E001",name:"Carlos Andrade",role:"Administrador",phone:"(31) 99900-1001",specialty:"Gestão",status:"Ativo",access:"Administrador"},
    {id:"E002",name:"Marcos Lima",role:"Mecânico",phone:"(31) 99810-2002",specialty:"Motor e embreagem",status:"Ativo",access:"Mecânico"},
    {id:"E003",name:"Rafael Souza",role:"Mecânico",phone:"(31) 99720-3003",specialty:"Diagnóstico e suspensão",status:"Ativo",access:"Mecânico"},
    {id:"E004",name:"Bruno Costa",role:"Mecânico",phone:"(31) 99630-4004",specialty:"Elétrica e freios",status:"Ativo",access:"Mecânico"},
    {id:"E005",name:"Ana Martins",role:"Gerente",phone:"(31) 99540-5005",specialty:"Atendimento",status:"Ativo",access:"Gerente"}
  ],
  fiveS:{
    util:[],org:[],clean:[],standard:[],discipline:[]
  }
};

let db={vehicles:[],employees:[],fiveS:{util:[],org:[],clean:[],standard:[],discipline:{}}};

const appUsers={admin:{password:"mdb2026",name:"Carlos Andrade",role:"Administrador"},gerente:{password:"mdb2026",name:"Ana Martins",role:"Gerente"},mecanico:{password:"mdb2026",name:"Rafael Souza",role:"Mecânico"}};

const el=(s)=>document.querySelector(s); const els=(s)=>[...document.querySelectorAll(s)];
const brl=(n)=>n.toLocaleString("pt-BR");
const escapeHtml=(v="")=>String(v).replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;","\"":"&quot;"}[c]));
function toast(message){ const t=el("#ap-toast");t.textContent=message;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),3200); }
function overdue(v){ return v.stage!=="Serviços finalizados" && v.due && v.due<iso(); }

async function syncApiView(view){
  const session=getSession();
  if(!session?.api||!window.AutoPositionAPI)return false;
  try{
    if(view==="dashboard"){
      const data=await window.AutoPositionAPI.request("/api/dashboard");
      el("#ap-content").innerHTML=`<div class="stats-grid"><article class="ap-card stat-card"><span>Total de veículos</span><strong>${data.total_veiculos}</strong></article><article class="ap-card stat-card"><span>Veículos atrasados</span><strong>${data.veiculos_atrasados}</strong></article><article class="ap-card stat-card"><span>Veículos finalizados</span><strong>${data.veiculos_finalizados}</strong></article><article class="ap-card stat-card"><span>Serviços em andamento</span><strong>${data.servicos_em_andamento}</strong></article><article class="ap-card stat-card"><span>Serviços concluídos</span><strong>${data.servicos_concluidos}</strong></article><article class="ap-card stat-card"><span>Conformidade 5S</span><strong>${data.checklist_5s.percentual}%</strong></article></div><div class="dashboard-grid"><article class="ap-card chart-card"><div class="card-title"><h2>Veículos por etapa</h2></div>${Object.entries(data.veiculos_por_etapa).map(([stage,count])=>`<div class="productivity-row"><strong>${escapeHtml(stage)}</strong><div class="progress-track"><i style="width:${count*20}%"></i></div><span>${count}</span></div>`).join("")}</article><article class="ap-card chart-card"><div class="card-title"><h2>Organização 5S</h2></div>${Object.entries(data.checklist_5s.por_categoria).map(([category,item])=>`<div class="productivity-row"><strong>${escapeHtml(category)}</strong><div class="progress-track"><i style="width:${item.percentual}%"></i></div><span>${item.percentual}%</span></div>`).join("")}</article></div>`;
      return true;
    }
    if(["kanban","vehicles","locations","history","reports"].includes(view)){
      const result=await window.AutoPositionAPI.request("/api/veiculos?per_page=100");
      const stageMap={entrada:"Entrada de veículos",aguardando_diagnostico:"Aguardando diagnóstico",em_manutencao:"Em manutenção",aguardando_revisao:"Aguardando revisão",finalizado:"Serviços finalizados"};
      db.vehicles=(result.items||[]).map(v=>({id:"V"+v.id,numericId:v.id,plate:v.placa,model:v.modelo,brand:v.marca,year:v.ano||"",client:v.cliente?.nome||"",clientId:v.cliente?.id||null,phone:v.cliente?.telefone||"",entry:v.data_entrada,due:v.previsao_entrega,service:v.descricao_problema||"",responsible:v.responsavel||"",responsibleId:v.responsavel_id||null,location:v.localizacao||"Recepção",locationId:v.localizacao_id||null,stage:stageMap[v.etapa_atual]||"Entrada de veículos",observations:v.observacoes||"",history:[],diagnosis:{},execution:{},review:{}}));
    }
    if(["kanban","vehicles","locations","history","reports"].includes(view)){
      const locationResult=await window.AutoPositionAPI.request("/api/localizacoes");
      db.locationIds=Object.fromEntries((locationResult.items||locationResult||[]).map(location=>[location.nome,location.id]));
      if(view=== "history"){
        await Promise.all(db.vehicles.map(async vehicle=>{
          const history=await window.AutoPositionAPI.request(`/api/historico/${vehicle.numericId}`);
          vehicle.history=(history||[]).map(item=>({date:item.data_evento?.slice(0,10)||iso(),type:item.tipo_evento,description:item.descricao}));
        }));
      }
    }
    if(view==="requests"){
      const requests=await window.AutoPositionAPI.request("/api/solicitacoes");
      el("#ap-content").innerHTML=`<div class="ap-card table-wrap"><table class="ap-table"><thead><tr><th>Cliente</th><th>Contato</th><th>Veículo</th><th>Serviço</th><th>Situação</th><th>Ações</th></tr></thead><tbody>${requests.map(item=>`<tr><td><strong>${escapeHtml(item.nome)}</strong><br><small>${new Date(item.data_solicitacao).toLocaleString("pt-BR")}</small></td><td>${escapeHtml(item.telefone)}</td><td>${escapeHtml(item.placa||"Não informada")}<br><small>${escapeHtml(item.modelo)}</small></td><td>${escapeHtml(item.servico)}</td><td><span class="status-pill ${item.status==="concluido"?"done":""}">${escapeHtml(item.status.replace("_"," "))}</span></td><td><select class="request-status" data-id="${item.id}"><option value="pendente" ${item.status==="pendente"?"selected":""}>Pendente</option><option value="em_atendimento" ${item.status==="em_atendimento"?"selected":""}>Em atendimento</option><option value="concluido" ${item.status==="concluido"?"selected":""}>Concluído</option><option value="cancelado" ${item.status==="cancelado"?"selected":""}>Cancelado</option></select></td></tr>`).join("")}</tbody></table></div>`;
      els(".request-status").forEach(select=>select.addEventListener("change",async()=>{try{await window.AutoPositionAPI.request(`/api/solicitacoes/${select.dataset.id}`,{method:"PATCH",body:JSON.stringify({status:select.value})});toast("Solicitação atualizada.");await navigate("requests")}catch(error){toast(error.message||"Não foi possível atualizar.")}}));
      return true;
    }
    if(["employees","vehicles","kanban","reports"].includes(view)){
      const employees=await window.AutoPositionAPI.request("/api/funcionarios");
      db.employees=employees.map(e=>({id:"E"+e.id,numericId:e.id,name:e.nome,role:e.cargo,phone:e.telefone||"",specialty:e.especialidade||"",status:e.ativo?"Ativo":"Inativo",access:e.cargo.toLowerCase().includes("gerente")?"Gerente":"Mecânico"}));
    }
    if(view==="five-s"){
      const indicators=await window.AutoPositionAPI.request("/api/5s/indicadores");
      const categories=await window.AutoPositionAPI.request("/api/5s/checklists");
      const routines=[
        ["Seiri","Separar ferramentas e materiais necessários."],
        ["Seiton","Organizar equipamentos por local de utilização."],
        ["Seiso","Manter o ambiente limpo."],
        ["Seiketsu","Padronizar identificação de ferramentas e espaços."],
        ["Shitsuke","Criar uma rotina para manter a organização."]
      ];
      el("#ap-content").innerHTML=`<div class="stats-grid" style="grid-template-columns:repeat(2,1fr)"><article class="ap-card stat-card"><span>Conformidade geral</span><strong>${indicators.percentual}%</strong></article><article class="ap-card stat-card"><span>Tarefas concluídas</span><strong>${indicators.concluido}</strong></article></div><div class="five-grid">${routines.map(([category,description])=>{const item=categories.find(check=>check.categoria===category&&check.descricao===description);return `<article class="ap-card five-card" data-category="${category}" data-description="${escapeHtml(description)}"><header class="five-card-head"><div><small>5S</small><h2>${category}</h2></div><strong class="status-pill ${item?.concluido?"done":""}">${item?.concluido?"Concluído":"Pendente"}</strong></header><p>${escapeHtml(description)}</p><label class="five-task"><input type="checkbox" class="five-complete" ${item?.concluido?"checked":""} ${item?.id?`data-id="${item.id}"`:""}><span>Atividade concluída</span></label></article>`}).join("")}</div>`;
      els(".five-card").forEach(card=>{card.querySelector(".five-complete").addEventListener("change",async event=>{const checkbox=event.target;try{if(checkbox.dataset.id){await window.AutoPositionAPI.request(`/api/5s/checklists/${checkbox.dataset.id}/concluir`,{method:"PATCH",body:JSON.stringify({concluido:checkbox.checked})})}else{await window.AutoPositionAPI.request("/api/5s/checklists",{method:"POST",body:JSON.stringify({categoria:card.dataset.category,descricao:card.dataset.description,concluido:checkbox.checked})})}toast("Organização 5S atualizada.");await navigate("five-s")}catch(error){checkbox.checked=!checkbox.checked;toast(error.message||"Não foi possível atualizar o 5S.")}})});
      return true;
    }
  }catch(error){toast(error.message||"Falha ao carregar dados da API.")}
  return false;
}

function setSession(user){ localStorage.setItem(SESSION_KEY,JSON.stringify(user)); }
function getSession(){ try{return JSON.parse(localStorage.getItem(SESSION_KEY))}catch{return null} }
function clearSession(){ localStorage.removeItem(SESSION_KEY); }
function showApp(){
  const s=getSession();
  if(s){
    if(el("#ap-user-name"))el("#ap-user-name").textContent=s.name;
    if(el("#ap-user-role"))el("#ap-user-role").textContent=s.role;
  }
}
async function apiSaveVehicle(v, vehicleId=null){
  if(!window.AutoPositionAPI?.getToken()) throw new Error("Faça login novamente.");
  let clientId=v.clientId||null;
  if(!clientId&&v.client){
    const clients=await window.AutoPositionAPI.request("/api/clientes?per_page=100");
    const existing=(clients.items||[]).find(client=>client.nome.toLowerCase()===v.client.toLowerCase());
    if(existing)clientId=existing.id;
    else{
      const created=await window.AutoPositionAPI.request("/api/clientes",{method:"POST",body:JSON.stringify({nome:v.client,telefone:v.phone})});
      clientId=created.id;
    }
  }
  if(!clientId)throw new Error("Informe o nome do cliente.");
  const employee=db.employees.find(e=>e.name===v.responsible);
  const payload={placa:v.plate,marca:v.brand,modelo:v.model,ano:v.year,cliente_id:clientId,data_entrada:v.entry,previsao_entrega:v.due,etapa_atual:stageApi(v.stage),responsavel_id:employee?.numericId||null,localizacao_id:db.locationIds?.[v.location]||null,descricao_problema:v.service,observacoes:v.observations};
  if(vehicleId)return window.AutoPositionAPI.request(`/api/veiculos/${vehicleId}`,{method:"PUT",body:JSON.stringify(payload)});
  return window.AutoPositionAPI.request("/api/veiculos",{method:"POST",body:JSON.stringify(payload)});
}
async function apiDeleteVehicle(vehicleId){return window.AutoPositionAPI.request(`/api/veiculos/${vehicleId}`,{method:"DELETE"});}
async function apiChangeStage(vehicleId,stage){return window.AutoPositionAPI.request(`/api/kanban/veiculo/${vehicleId}/etapa`,{method:"PATCH",body:JSON.stringify({etapa:stageApi(stage)})});}
async function apiChangeLocation(vehicleId,locationId){return window.AutoPositionAPI.request(`/api/veiculos/${vehicleId}/localizacao`,{method:"PATCH",body:JSON.stringify({localizacao_id:locationId})});}
async function apiSaveTechnical(v, diagnosis, execution, review){
  const employee=db.employees.find(e=>e.name===execution.responsible);
  const payload={veiculo_id:v.numericId,descricao:execution.services||diagnosis.technical||"Atendimento técnico",diagnostico:diagnosis.technical||diagnosis.problems||"",pecas_utilizadas:diagnosis.parts||execution.parts||"",materiais_utilizados:diagnosis.materials||execution.materials||"",responsavel_id:employee?.numericId||v.responsibleId||null,status:review.result&&review.result.toLowerCase().includes("aprov")?"concluido":"em_andamento",observacoes:[execution.observations,review.items,review.pendings,review.approver].filter(Boolean).join(" | ")};
  const existing=await window.AutoPositionAPI.request(`/api/servicos?veiculo_id=${v.numericId}&per_page=100`);
  const item=(existing.items||[])[0];
  if(item)return window.AutoPositionAPI.request(`/api/servicos/${item.id}`,{method:"PUT",body:JSON.stringify(payload)});
  return window.AutoPositionAPI.request("/api/servicos",{method:"POST",body:JSON.stringify(payload)});
}
async function apiSaveEmployee(employee,employeeId=null){
  const payload={nome:employee.name,cargo:employee.role,telefone:employee.phone,especialidade:employee.specialty,ativo:employee.status==="Ativo"};
  return window.AutoPositionAPI.request(employeeId?`/api/funcionarios/${employeeId}`:"/api/funcionarios",{method:employeeId?"PUT":"POST",body:JSON.stringify(payload)});
}
function stageApi(stage){return ({"Entrada de veículos":"entrada","Aguardando diagnóstico":"aguardando_diagnostico","Em manutenção":"em_manutencao","Aguardando revisão":"aguardando_revisao","Serviços finalizados":"finalizado"}[stage]||"entrada")}
function numericId(id){return Number(String(id).replace(/^[A-Z]/,""))||null}

async function validateSession(){
  const session=getSession();
  if(!session?.token){location.replace("login.html");return false;}
  try{
    if(!window.AutoPositionAPI) throw new Error("API indisponível");
    const status=await window.AutoPositionAPI.getServerInstance();
    if(session.server_instance!==status.server_instance){clearSession();location.replace("login.html");return false;}
    showApp();
    await navigate("dashboard");
    return true;
  }catch(error){clearSession();location.replace("login.html");return false;}
}

validateSession();

el("#logout-button").addEventListener("click",()=>{clearSession();location.replace("login.html")});
el("#open-site").addEventListener("click",()=>location.href="index.html");
el("#sidebar-open").addEventListener("click",()=>el("#ap-sidebar").classList.add("open"));
el("#sidebar-close").addEventListener("click",()=>el("#ap-sidebar").classList.remove("open"));

els(".ap-nav-link").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.view)));

async function navigate(view){
  els(".ap-nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  el("#ap-sidebar").classList.remove("open");
  const titles={dashboard:"Dashboard",kanban:"Kanban de serviços",vehicles:"Cadastro de veículos",locations:"Localização dos veículos",history:"Histórico de manutenção","five-s":"Organização 5S",requests:"Solicitações de atendimento",employees:"Funcionários e responsáveis",reports:"Relatórios",settings:"Configurações"};
  el("#ap-page-title").textContent=titles[view];el("#ap-breadcrumb").textContent=`AutoPosition / ${titles[view]}`;
  const handled=await syncApiView(view);
  const fn={dashboard:renderDashboard,kanban:renderKanban,vehicles:renderVehicles,locations:renderLocations,history:renderHistory,"five-s":renderFiveS,employees:renderEmployees,reports:renderReports,settings:renderSettings}[view]; if(fn&&!handled)fn();
}

function countStage(stage){return db.vehicles.filter(v=>v.stage===stage).length}
function renderDashboard(){
  const cards=[
    ["Total de veículos",db.vehicles.length,"fa fa-car"],["Aguardando diagnóstico",countStage("Aguardando diagnóstico"),"fa fa-stethoscope"],["Em manutenção",countStage("Em manutenção"),"fa fa-wrench"],["Aguardando revisão",countStage("Aguardando revisão"),"fa fa-magnifying-glass"],["Serviços finalizados",countStage("Serviços finalizados"),"fa fa-circle-check"],["Prazo atrasado",db.vehicles.filter(overdue).length,"fa fa-triangle-exclamation"]
  ];
  const stats=cards.map(c=>`<article class="ap-card stat-card"><div class="stat-card-top"><span>${escapeHtml(c[0])}</span><i class="${c[2]}"></i></div><strong>${c[1]}</strong><span>Atualizado agora</span></article>`).join("");
  const max=Math.max(...stages.map(countStage),1);
  const bars=stages.map(s=>{const n=countStage(s);return `<div class="bar-item"><b style="height:${Math.max(12,n/max*170)}px"></b><span>${n}</span></div>`}).join("");
  const productivity=db.employees.map(e=>{const n=db.vehicles.filter(v=>v.responsible===e.name&&v.stage==="Serviços finalizados").length;const pct=Math.min(100,20+n*20);return `<div class="productivity-row"><strong>${escapeHtml(e.name)}</strong><div class="progress-track"><i style="width:${pct}%"></i></div><span>${n}</span></div>`}).join("");
  el("#ap-content").innerHTML=`<div class="stats-grid">${stats}</div><div class="dashboard-grid"><article class="ap-card chart-card"><div class="card-title"><h2>Veículos por etapa</h2></div><div class="bar-chart">${bars}</div></article><article class="ap-card chart-card"><div class="card-title"><h2>Produtividade da oficina</h2></div>${productivity}</article></div>`;
}

function vehicleCard(v){return `<article class="vehicle-card ${overdue(v)?"overdue":""}" draggable="true" data-id="${v.id}"><div class="vehicle-card-head"><strong>${escapeHtml(v.model)}</strong><span class="plate">${escapeHtml(v.plate)}</span></div><p>${escapeHtml(v.service||"Serviço não informado")}</p><div class="vehicle-card-meta"><span><i class="fa fa-user"></i>${escapeHtml(v.responsible||"Sem responsável")}</span><span><i class="fa fa-location-dot"></i>${escapeHtml(v.location)}</span><span><i class="fa fa-calendar"></i>${formatDate(v.entry)} → ${formatDate(v.due)}${overdue(v)?" • ATRASADO":""}</span></div></article>`}
function formatDate(d){if(!d)return "—";const [y,m,day]=d.split("-");return `${day}/${m}/${y}`}
function renderKanban(){
  el("#ap-content").innerHTML=`<div class="ap-toolbar"><div class="filter-bar"><div class="ap-search"><i class="fa fa-magnifying-glass"></i><input id="kanban-search" placeholder="Placa ou modelo"></div><select id="kanban-responsible"><option value="">Todos os responsáveis</option>${db.employees.map(e=>`<option>${escapeHtml(e.name)}</option>`).join("")}</select><select id="kanban-status"><option value="">Todas as situações</option><option>Em atraso</option><option>No prazo</option></select></div><button class="ap-button ap-button-primary" id="kanban-add"><i class="fa fa-plus"></i> Novo veículo</button></div><div class="kanban-board" id="kanban-board">${stages.map(s=>`<section class="kanban-column" data-stage="${s}"><header class="kanban-head"><h2>${s}</h2><span class="kanban-count">0</span></header><div class="kanban-list"></div></section>`).join("")}</div>`;
  el("#kanban-add").addEventListener("click",()=>openVehicleModal());
  const apply=()=>{const q=el("#kanban-search").value.toLowerCase();const r=el("#kanban-responsible").value;const status=el("#kanban-status").value;els(".kanban-column").forEach(col=>{const list=col.querySelector(".kanban-list");const arr=db.vehicles.filter(v=>v.stage===col.dataset.stage&&(q===""||v.plate.toLowerCase().includes(q)||v.model.toLowerCase().includes(q))&&(r===""||v.responsible===r)&&(!status||(status==="Em atraso"?overdue(v):!overdue(v))));list.innerHTML=arr.map(vehicleCard).join("");col.querySelector(".kanban-count").textContent=arr.length});bindCards();bindDrag()};
  [el("#kanban-search"),el("#kanban-responsible"),el("#kanban-status")].forEach(i=>i.addEventListener("input",apply));apply();
}
function bindCards(){els(".vehicle-card").forEach(c=>c.addEventListener("click",()=>openVehicleModal(c.dataset.id,true)))}
function bindDrag(){els(".kanban-list").forEach(list=>{list.addEventListener("dragover",e=>e.preventDefault());list.addEventListener("drop",async e=>{e.preventDefault();const id=e.dataTransfer.getData("text/plain");const v=db.vehicles.find(x=>x.id===id);if(!v)return;const stage=list.closest(".kanban-column").dataset.stage;try{await apiChangeStage(v.numericId,stage);v.stage=stage;if(stage==="Serviços finalizados")v.location="Área de veículos finalizados";v.history=v.history||[];v.history.push({date:iso(),type:"Mudança de etapa",description:`Movido para ${stage}`});await navigate("kanban");toast(`${v.plate} movido para ${stage}.`)}catch(error){toast(error.message||"Não foi possível mover o veículo.")}})});els(".vehicle-card").forEach(card=>card.addEventListener("dragstart",e=>{card.classList.add("dragging");e.dataTransfer.setData("text/plain",card.dataset.id)}));els(".vehicle-card").forEach(card=>card.addEventListener("dragend",()=>card.classList.remove("dragging")))}

function renderVehicles(){
  el("#ap-content").innerHTML=`<div class="ap-toolbar"><div class="ap-search"><i class="fa fa-magnifying-glass"></i><input id="vehicle-search" placeholder="Buscar placa, modelo ou cliente"></div><button class="ap-button ap-button-primary" id="vehicle-add"><i class="fa fa-plus"></i> Cadastrar veículo</button></div><div class="ap-card table-wrap"><table class="ap-table"><thead><tr><th>Placa</th><th>Veículo</th><th>Cliente</th><th>Responsável</th><th>Etapa</th><th>Local</th><th>Entrega</th><th>Ações</th></tr></thead><tbody id="vehicle-tbody"></tbody></table></div>`;
  el("#vehicle-add").addEventListener("click",()=>openVehicleModal());const render=()=>{const q=el("#vehicle-search").value.toLowerCase();const arr=db.vehicles.filter(v=>[v.plate,v.model,v.client,v.brand].join(" ").toLowerCase().includes(q));el("#vehicle-tbody").innerHTML=arr.map(v=>`<tr><td><strong>${escapeHtml(v.plate)}</strong></td><td>${escapeHtml(v.brand)} ${escapeHtml(v.model)} ${escapeHtml(v.year)}</td><td>${escapeHtml(v.client)}<br><small>${escapeHtml(v.phone)}</small></td><td>${escapeHtml(v.responsible)}</td><td><span class="status-pill ${overdue(v)?"overdue":""} ${v.stage==="Serviços finalizados"?"done":""}">${escapeHtml(v.stage)}</span></td><td>${escapeHtml(v.location)}</td><td>${formatDate(v.due)}</td><td><div class="table-actions"><button class="ap-button ap-button-small vehicle-detail" data-id="${v.id}" title="Detalhes"><i class="fa fa-eye"></i></button><button class="ap-button ap-button-small vehicle-edit" data-id="${v.id}" title="Editar"><i class="fa fa-pen"></i></button><button class="ap-button ap-button-small ap-button-danger vehicle-delete" data-id="${v.id}" title="Excluir"><i class="fa fa-trash"></i></button></div></td></tr>`).join("");els(".vehicle-detail").forEach(b=>b.addEventListener("click",()=>openVehicleModal(b.dataset.id,true)));els(".vehicle-edit").forEach(b=>b.addEventListener("click",()=>openVehicleModal(b.dataset.id,false)));els(".vehicle-delete").forEach(b=>b.addEventListener("click",()=>{const v=db.vehicles.find(x=>x.id===b.dataset.id);if(confirm(`Excluir o cadastro do veículo ${v.plate}?`)){apiDeleteVehicle(v.numericId).then(()=>{db.vehicles=db.vehicles.filter(x=>x.id!==v.id);render();toast("Cadastro excluído.")}).catch(error=>toast(error.message||"Não foi possível excluir o veículo."))}}))};el("#vehicle-search").addEventListener("input",render);render();
}

function openVehicleModal(id=null,details=false){
  const v=id?db.vehicles.find(x=>x.id===id):{id:"V"+Date.now().toString().slice(-6),plate:"",model:"",brand:"",year:"",client:"",phone:"",entry:iso(),due:iso(3),service:"",responsible:"",location:"Recepção",stage:"Entrada de veículos",observations:"",diagnosis:{},execution:{},review:{},history:[]};
  el("#ap-modal-kicker").textContent=details?"Ficha do veículo":"Cadastro";el("#ap-modal-title").textContent=details?`${v.plate} • ${v.model}`:(id?"Editar veículo":"Cadastrar veículo");
  const employeeOptions=db.employees.map(e=>`<option ${v.responsible===e.name?"selected":""}>${escapeHtml(e.name)}</option>`).join("");
  el("#ap-modal-body").innerHTML=details?renderVehicleDetails(v):`<form class="vehicle-form" id="vehicle-form"><div class="ap-field"><label>Placa *</label><input name="plate" value="${escapeHtml(v.plate)}" required></div><div class="ap-field"><label>Modelo *</label><input name="model" value="${escapeHtml(v.model)}" required></div><div class="ap-field"><label>Marca *</label><input name="brand" value="${escapeHtml(v.brand)}" required></div><div class="ap-field"><label>Ano *</label><input name="year" value="${escapeHtml(v.year)}" required></div><div class="ap-field"><label>Nome do cliente *</label><input name="client" value="${escapeHtml(v.client)}" required></div><div class="ap-field"><label>Telefone *</label><input name="phone" value="${escapeHtml(v.phone)}" required></div><div class="ap-field"><label>Data de entrada *</label><input type="date" name="entry" value="${v.entry}" required></div><div class="ap-field"><label>Previsão de entrega *</label><input type="date" name="due" value="${v.due}" required></div><div class="ap-field full"><label>Serviço solicitado *</label><input name="service" value="${escapeHtml(v.service)}" required></div><div class="ap-field"><label>Responsável</label><select name="responsible"><option value="">Selecione</option>${employeeOptions}</select></div><div class="ap-field"><label>Localização</label><select name="location">${locations.map(l=>`<option ${v.location===l?"selected":""}>${l}</option>`).join("")}</select></div><div class="ap-field full"><label>Etapa atual</label><select name="stage">${stages.map(s=>`<option ${v.stage===s?"selected":""}>${s}</option>`).join("")}</select></div><div class="ap-field full"><label>Observações</label><textarea name="observations">${escapeHtml(v.observations)}</textarea></div><footer class="form-footer"><button type="button" class="ap-button" id="modal-cancel">Cancelar</button><button type="submit" class="ap-button ap-button-primary">${id?"Salvar alterações":"Cadastrar veículo"}</button></footer></form>`;
  el("#ap-modal-backdrop").hidden=false;
  el("#modal-cancel")?.addEventListener("click",closeModal);
  el("#vehicle-form")?.addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(e.target);const oldStage=v.stage;["plate","model","brand","year","client","phone","entry","due","service","responsible","location","stage","observations"].forEach(k=>v[k]=fd.get(k));v.plate=v.plate.toUpperCase().replace(/\s/g,"");if(oldStage!==v.stage){v.history=v.history||[];v.history.push({date:iso(),type:"Mudança de etapa",description:`${oldStage} → ${v.stage}`})}if(!v.history||!v.history.length)v.history=[{date:v.entry,type:"Entrada",description:"Veículo recebido na oficina"}];try{const saved=await apiSaveVehicle(v,id?v.numericId:null);v.numericId=saved.id||v.numericId;v.clientId=saved.cliente?.id||v.clientId;const exists=db.vehicles.some(x=>x.id===v.id);if(!exists)db.vehicles.push(v);closeModal();await navigate("vehicles");toast(id?"Veículo atualizado.":"Veículo cadastrado.")}catch(error){toast(error.message||"Não foi possível salvar o veículo.")}});
}
function closeModal(){el("#ap-modal-backdrop").hidden=true}
el("#ap-modal-close").addEventListener("click",closeModal);el("#ap-modal-backdrop").addEventListener("click",e=>{if(e.target.id==="ap-modal-backdrop")closeModal()});

function renderVehicleDetails(v){
  const d=v.diagnosis||{},x=v.execution||{},r=v.review||{};
  return `<div class="detail-grid"><section class="detail-section"><h3>Dados do atendimento</h3><p><strong>Cliente:</strong> ${escapeHtml(v.client)} • ${escapeHtml(v.phone)}</p><p><strong>Entrada:</strong> ${formatDate(v.entry)}</p><p><strong>Entrega:</strong> ${formatDate(v.due)}</p><p><strong>Localização:</strong> ${escapeHtml(v.location)}</p><p><strong>Etapa:</strong> ${escapeHtml(v.stage)}</p></section><section class="detail-section"><h3>Diagnóstico</h3><div class="ap-field"><label>Problemas identificados</label><textarea id="diag-problems">${escapeHtml(d.problems||"")}</textarea></div><div class="ap-field"><label>Observações técnicas</label><textarea id="diag-technical">${escapeHtml(d.technical||"")}</textarea></div></section><section class="detail-section"><h3>Diagnóstico técnico</h3><div class="ap-field"><label>Peças necessárias</label><input id="diag-parts" value="${escapeHtml(d.parts||"")}"></div><div class="ap-field"><label>Materiais necessários</label><input id="diag-materials" value="${escapeHtml(d.materials||"")}"></div><div class="ap-field"><label>Data</label><input type="date" id="diag-date" value="${d.diagnosisDate||iso()}"></div><div class="ap-field"><label>Mecânico responsável</label><input id="diag-mechanic" value="${escapeHtml(d.mechanic||v.responsible||"")}"></div></section><section class="detail-section"><h3>Execução</h3><div class="ap-field"><label>Serviços realizados</label><textarea id="exec-services">${escapeHtml(x.services||"")}</textarea></div><div class="ap-field"><label>Peças utilizadas</label><input id="exec-parts" value="${escapeHtml(x.parts||"")}"></div><div class="ap-field"><label>Materiais utilizados</label><input id="exec-materials" value="${escapeHtml(x.materials||"")}"></div></section><section class="detail-section"><h3>Datas e responsável</h3><div class="ap-field"><label>Responsável pela execução</label><input id="exec-responsible" value="${escapeHtml(x.responsible||v.responsible||"")}"></div><div class="ap-field"><label>Data de início</label><input type="date" id="exec-start" value="${x.start||""}"></div><div class="ap-field"><label>Data de conclusão</label><input type="date" id="exec-finish" value="${x.finish||""}"></div><div class="ap-field"><label>Observações</label><textarea id="exec-observations">${escapeHtml(x.observations||"")}</textarea></div></section><section class="detail-section"><h3>Revisão</h3><div class="ap-field"><label>Itens verificados</label><textarea id="review-items">${escapeHtml(r.items||"")}</textarea></div><div class="ap-field"><label>Pendências</label><textarea id="review-pendings">${escapeHtml(r.pendings||"")}</textarea></div><div class="ap-field"><label>Resultado</label><input id="review-result" value="${escapeHtml(r.result||"")}"></div><div class="ap-field"><label>Responsável pela aprovação</label><input id="review-approver" value="${escapeHtml(r.approver||"")}"></div></section><footer class="form-footer"><button class="ap-button" id="detail-history">Consultar histórico</button><button class="ap-button ap-button-primary" id="detail-save">Salvar registros</button></footer></div>`;
}

el("#ap-modal-body").addEventListener("click",async e=>{if(e.target.closest("#detail-save")){const title=el("#ap-modal-title").textContent;const plate=title.split(" • ")[0];const v=db.vehicles.find(x=>x.plate===plate);if(!v)return;v.diagnosis={problems:el("#diag-problems")?.value,technical:el("#diag-technical")?.value,parts:el("#diag-parts")?.value,materials:el("#diag-materials")?.value,diagnosisDate:el("#diag-date")?.value,mechanic:el("#diag-mechanic")?.value};v.execution={services:el("#exec-services")?.value,parts:el("#exec-parts")?.value,materials:el("#exec-materials")?.value,responsible:el("#exec-responsible")?.value,start:el("#exec-start")?.value,finish:el("#exec-finish")?.value,observations:el("#exec-observations")?.value};v.review={items:el("#review-items")?.value,pendings:el("#review-pendings")?.value,result:el("#review-result")?.value,approver:el("#review-approver")?.value};v.history=v.history||[];v.history.push({date:iso(),type:"Atualização técnica",description:"Diagnóstico, execução ou revisão atualizados"});try{await apiSaveTechnical(v,v.diagnosis,v.execution,v.review);toast("Registros técnicos salvos.")}catch(error){toast(error.message||"Não foi possível salvar os registros técnicos.")}}if(e.target.closest("#detail-history")){closeModal();navigate("history");setTimeout(()=>{const input=el("#history-search");if(input){input.value=e.target.closest(".detail-section")?.textContent||""}} ,20)}});

function renderLocations(){
  el("#ap-content").innerHTML=`<div class="ap-toolbar"><div><strong>${db.vehicles.length}</strong> veículos em movimento na oficina</div></div><div class="location-grid">${locations.map(loc=>{const arr=db.vehicles.filter(v=>v.location===loc);return `<article class="ap-card location-zone"><h2>${loc} <span class="status-pill">${arr.length}</span></h2>${arr.map(v=>`<div class="location-vehicle"><strong>${escapeHtml(v.plate)} • ${escapeHtml(v.model)}</strong><select class="location-select" data-id="${v.id}">${locations.map(l=>`<option ${v.location===l?"selected":""}>${l}</option>`).join("")}</select></div>`).join("")}</article>`}).join("")}</div>`;
  els(".location-select").forEach(s=>s.addEventListener("change",async ()=>{const v=db.vehicles.find(x=>x.id===s.dataset.id);const old=v.location;v.location=s.value;v.history=v.history||[];v.history.push({date:iso(),type:"Localização",description:`${old} → ${v.location}`});try{await apiChangeLocation(v.numericId,db.locationIds[v.location]);await navigate("locations");toast(`${v.plate} movido para ${v.location}.`)}catch(error){toast(error.message||"Não foi possível mudar a localização.")}}));
}
function renderHistory(){
  el("#ap-content").innerHTML=`<div class="ap-toolbar"><div class="ap-search"><i class="fa fa-magnifying-glass"></i><input id="history-search" placeholder="Pesquisar pela placa"></div></div><div id="history-result"></div>`;
  const render=()=>{const q=el("#history-search").value.trim().toUpperCase();const arr=q?db.vehicles.filter(v=>v.plate.includes(q)):[];el("#history-result").innerHTML=arr.map(v=>`<article class="ap-card" style="padding:18px;margin-bottom:12px"><div class="card-title"><h2>${escapeHtml(v.plate)} • ${escapeHtml(v.brand)} ${escapeHtml(v.model)}</h2><button class="ap-button ap-button-small history-open" data-id="${v.id}">Abrir ficha</button></div><div class="history-timeline">${(v.history||[]).slice().reverse().map(h=>`<div class="timeline-item"><time>${formatDate(h.date)}</time><strong>${escapeHtml(h.type)}</strong><p>${escapeHtml(h.description)}</p></div>`).join("")}</div></article>`).join("")||`<div class="ap-card" style="padding:30px;text-align:center;color:#7d8489">Digite uma placa para consultar o histórico.</div>`;els(".history-open").forEach(b=>b.addEventListener("click",()=>openVehicleModal(b.dataset.id,true)))};el("#history-search").addEventListener("input",render);render();
}

const fiveDefinitions=[
 ["util","SEIRI","Utilização","Separar ferramentas e materiais necessários.","Identificar itens sem utilização.","Registrar itens para descarte ou substituição."],
 ["org","SEITON","Organização","Organizar ferramentas conforme utilização.","Definir espaços para equipamentos.","Criar identificação visual."],
 ["clean","SEISO","Limpeza","Executar checklist de limpeza.","Registrar responsável pela limpeza.","Acompanhar as atividades."],
 ["standard","SEIKETSU","Padronização","Padronizar identificação de ferramentas.","Padronizar espaços de armazenamento.","Criar padrões visuais."],
 ["discipline","SHITSUKE","Disciplina","Criar rotina diária.","Criar tarefas semanais.","Acompanhar o cumprimento."]
];
function renderFiveS(){
  el("#ap-content").innerHTML=`<div class="stats-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:12px"><article class="ap-card stat-card"><span>Conformidade geral</span><strong id="five-score">0%</strong></article><article class="ap-card stat-card"><span>Tarefas concluídas</span><strong id="five-count">0</strong></article></div><div class="five-grid">${fiveDefinitions.map(d=>{const tasks=d.slice(3);const saved=db.fiveS[d[0]]||[];return `<article class="ap-card five-card" data-five="${d[0]}"><header class="five-card-head"><div><small>${d[1]}</small><h2>${d[2]}</h2></div><strong class="five-progress">0%</strong></header>${tasks.map((t,i)=>`<label class="five-task"><input type="checkbox" data-index="${i}" ${saved[i]?"checked":""}><span>${t}</span></label>`).join("")}<label class="ap-field"><span>Responsável</span><input class="five-owner" value="${escapeHtml(saved.owner||"")}" placeholder="Nome do responsável"></label></article>`}).join("")}</div>`;
  els(".five-card").forEach(card=>{card.querySelectorAll("input[type=checkbox]").forEach(c=>c.addEventListener("change",updateFive));card.querySelector(".five-owner").addEventListener("change",updateFive)});updateFive();
}
function updateFive(){let total=0,done=0;els(".five-card").forEach(card=>{const key=card.dataset.five;const checks=[...card.querySelectorAll("input[type=checkbox]")];const vals=checks.map(c=>c.checked);vals.owner=card.querySelector(".five-owner").value;db.fiveS[key]=vals;checks.forEach(c=>{total++;if(c.checked)done++});const pct=Math.round(checks.filter(c=>c.checked).length/checks.length*100);card.querySelector(".five-progress").textContent=pct+"%"});el("#five-score").textContent=Math.round(done/total*100)+"%";el("#five-count").textContent=done}

function renderEmployees(){
  el("#ap-content").innerHTML=`<div class="ap-toolbar"><div class="ap-search"><i class="fa fa-magnifying-glass"></i><input id="employee-search" placeholder="Buscar funcionário"></div><button class="ap-button ap-button-primary" id="employee-add"><i class="fa fa-plus"></i> Novo funcionário</button></div><div class="employee-grid" id="employee-grid"></div>`;
  el("#employee-add").addEventListener("click",()=>openEmployeeModal());const render=()=>{const q=el("#employee-search").value.toLowerCase();el("#employee-grid").innerHTML=db.employees.filter(e=>[e.name,e.role,e.specialty].join(" ").toLowerCase().includes(q)).map(e=>`<article class="ap-card employee-card"><div class="card-title"><h2>${escapeHtml(e.name)}</h2><span class="status-pill ${e.status==="Ativo"?"done":""}">${escapeHtml(e.status)}</span></div><p><strong>Cargo:</strong> ${escapeHtml(e.role)}</p><p><strong>Especialidade:</strong> ${escapeHtml(e.specialty)}</p><p><strong>Telefone:</strong> ${escapeHtml(e.phone)}</p><p><strong>Acesso:</strong> ${escapeHtml(e.access)}</p><button class="ap-button ap-button-small employee-edit" data-id="${e.id}"><i class="fa fa-pen"></i> Editar</button></article>`).join("");els(".employee-edit").forEach(b=>b.addEventListener("click",()=>openEmployeeModal(b.dataset.id)))};el("#employee-search").addEventListener("input",render);render();
}
function openEmployeeModal(id=null){const e=id?db.employees.find(x=>x.id===id):{id:"E"+Date.now().toString().slice(-6),name:"",role:"",phone:"",specialty:"",status:"Ativo",access:"Mecânico"};el("#ap-modal-kicker").textContent="Equipe";el("#ap-modal-title").textContent=id?"Editar funcionário":"Novo funcionário";el("#ap-modal-body").innerHTML=`<form class="vehicle-form" id="employee-form"><div class="ap-field"><label>Nome *</label><input name="name" value="${escapeHtml(e.name)}" required></div><div class="ap-field"><label>Cargo *</label><input name="role" value="${escapeHtml(e.role)}" required></div><div class="ap-field"><label>Telefone</label><input name="phone" value="${escapeHtml(e.phone)}"></div><div class="ap-field"><label>Especialidade</label><input name="specialty" value="${escapeHtml(e.specialty)}"></div><div class="ap-field"><label>Situação</label><select name="status"><option ${e.status==="Ativo"?"selected":""}>Ativo</option><option ${e.status==="Inativo"?"selected":""}>Inativo</option></select></div><div class="ap-field"><label>Nível de acesso</label><select name="access"><option ${e.access==="Administrador"?"selected":""}>Administrador</option><option ${e.access==="Gerente"?"selected":""}>Gerente</option><option ${e.access==="Mecânico"?"selected":""}>Mecânico</option></select></div><footer class="form-footer"><button type="button" class="ap-button" id="employee-cancel">Cancelar</button><button type="submit" class="ap-button ap-button-primary">Salvar</button></footer></form>`;el("#ap-modal-backdrop").hidden=false;el("#employee-cancel").addEventListener("click",closeModal);el("#employee-form").addEventListener("submit",async ev=>{ev.preventDefault();const fd=new FormData(ev.target);["name","role","phone","specialty","status","access"].forEach(k=>e[k]=fd.get(k));try{await apiSaveEmployee(e,id?e.numericId:null);closeModal();await navigate("employees");toast("Funcionário salvo.")}catch(error){toast(error.message||"Não foi possível salvar o funcionário.")}}) }

function renderReports(){
  const received=db.vehicles.length;const finished=countStage("Serviços finalizados");const active=db.vehicles.filter(v=>v.stage!=="Serviços finalizados").length;const late=db.vehicles.filter(overdue).length;
  el("#ap-content").innerHTML=`<div class="ap-toolbar"><div class="filter-bar"><input type="date" id="report-start" value="${iso(-30)}"><input type="date" id="report-end" value="${iso()}"></div><div class="ap-toolbar-actions"><button class="ap-button" id="export-excel"><i class="fa fa-file-excel"></i> Excel</button><button class="ap-button ap-button-primary" id="export-pdf"><i class="fa fa-file-pdf"></i> PDF</button></div></div><div class="report-grid"><article class="ap-card report-card"><i class="fa fa-arrow-down"></i><h2>${received}</h2><p>Veículos recebidos</p></article><article class="ap-card report-card"><i class="fa fa-circle-check"></i><h2>${finished}</h2><p>Veículos finalizados</p></article><article class="ap-card report-card"><i class="fa fa-screwdriver-wrench"></i><h2>${active}</h2><p>Serviços em andamento</p></article><article class="ap-card report-card"><i class="fa fa-clock"></i><h2>${late}</h2><p>Serviços atrasados</p></article><article class="ap-card report-card"><i class="fa fa-users"></i><h2>${db.employees.filter(e=>e.status==="Ativo").length}</h2><p>Funcionários ativos</p></article><article class="ap-card report-card"><i class="fa fa-clipboard-check"></i><h2>${fiveScore()}%</h2><p>Conformidade 5S</p></article></div><div class="ap-card" style="margin-top:12px;padding:18px"><div class="card-title"><h2>Produtividade por funcionário</h2></div>${db.employees.map(e=>{const n=db.vehicles.filter(v=>v.responsible===e.name&&v.stage==="Serviços finalizados").length;return `<div class="productivity-row"><strong>${escapeHtml(e.name)}</strong><div class="progress-track"><i style="width:${Math.min(100,n*25)}%"></i></div><span>${n}</span></div>`}).join("")}</div>`;
  el("#export-excel").addEventListener("click",exportExcel);el("#export-pdf").addEventListener("click",()=>window.print());
}
function fiveScore(){let total=0,done=0;Object.values(db.fiveS||{}).forEach(v=>{if(Array.isArray(v)){v.forEach(x=>{total++;if(x)done++})}});return total?Math.round(done/total*100):0}
function exportExcel(){const rows=[["Placa","Modelo","Marca","Cliente","Responsável","Etapa","Local","Entrada","Entrega"],...db.vehicles.map(v=>[v.plate,v.model,v.brand,v.client,v.responsible,v.stage,v.location,v.entry,v.due])];const csv=rows.map(r=>r.map(v=>`"${String(v||"").replace(/"/g,'""')}"`).join(";")).join("\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="relatorio-autoposition.csv";a.click();URL.revokeObjectURL(a.href);toast("Relatório Excel exportado.")}

function renderSettings(){
  el("#ap-content").innerHTML=`<div class="settings-grid"><article class="ap-card settings-panel"><h2>Dados do sistema</h2><p>Os registros são persistidos no banco SQLite do servidor.</p><button class="ap-button ap-button-danger" id="reset-db"><i class="fa fa-arrow-rotate-left"></i> Restaurar dados iniciais</button></article><article class="ap-card settings-panel"><h2>Perfis de acesso</h2><p><strong>Administrador:</strong> acesso completo.</p><p><strong>Gerente:</strong> gestão e relatórios.</p><p><strong>Mecânico:</strong> veículos e serviços atribuídos.</p><p>Usuários de demonstração: <strong>admin</strong>, <strong>gerente</strong> e <strong>mecanico</strong>. Senha: <strong>mdb2026</strong>.</p></article><article class="ap-card settings-panel"><h2>Exportação e backup</h2><p>Baixe o cadastro atual de veículos diretamente do banco SQLite.</p><button class="ap-button ap-button-primary" id="backup-db"><i class="fa fa-download"></i> Baixar backup</button></article></div>`;
  el("#reset-db").addEventListener("click",()=>{toast("Use o banco SQLite; este painel não possui dados locais para restaurar.")});el("#backup-db").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="mdb-autoposition-backup.json";a.click();URL.revokeObjectURL(a.href);toast("Backup criado.")});
}


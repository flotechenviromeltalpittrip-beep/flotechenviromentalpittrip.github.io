// ===== admin.js: usuarios + registros + merge WO =====
(function(NS){
  const E = id => document.getElementById(id);

  // ===== Usuarios =====
  function renderUsers(){
    const users = NS.getUsers();
    const tbody = document.querySelector('#adUsersTable tbody'); tbody.innerHTML='';
    const prod = NS.read(NS.keys.prod, []);
    for(const u of users){
      const recs = prod.filter(r=>r.username===u.username).length;
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${u.username}</td><td>${u.fullName||'-'}</td>
        <td><span class="role ${u.role}">${u.role.toUpperCase()}</span></td>
        <td>${u.team||'-'}</td><td><strong>${recs}</strong></td>
        <td>${userActions(u)}</td>`;
      tbody.appendChild(tr);
    }
  }
  function userActions(u){
    const me = NS.getSession && NS.getSession();
    const canDelete = (me && me.role==='admin' && me.username!==u.username); // admins secundarios pueden eliminar otros, no a sí mismos
    return `<button class='btn ghost' onclick='FLOTECH.admin.toggleAdmin(\"${u.username}\")'>Toggle Admin</button>
            <button class='btn ghost' onclick='FLOTECH.admin.resetPass(\"${u.username}\")'>Reset Pass</button>
            ${canDelete?`<button class='btn danger' onclick='FLOTECH.admin.deleteUser(\"${u.username}\")'>Eliminar</button>`:''}`;
  }
  function createUser(){
    const username=E('adNewUser').value.trim(), password=E('adNewPass').value,
          fullName=E('adNewFull').value.trim(), role=E('adNewRole').value, team=E('adNewTeam').value.trim();
    if(!username||!password||!fullName||!role) return alert('Completa todos los campos');
    const users=NS.getUsers(); if(users.some(x=>x.username===username)) return alert('Usuario ya existe');
    users.push({username,password,fullName,role,team}); NS.saveUsers(users);
    E('adNewUser').value=E('adNewPass').value=E('adNewFull').value=E('adNewTeam').value='';
    renderUsers();
  }
  function toggleAdmin(username){
    const users = NS.getUsers();
    const u = users.find(x=>x.username===username); if(!u) return;
    u.role = (u.role==='admin')?'diver':'admin';
    NS.saveUsers(users);
    if(!NS.getUsers().some(x=>x.role==='admin')){ u.role='admin'; NS.saveUsers(users); alert('Debe existir al menos un administrador'); }
    renderUsers();
  }
  function resetPass(username){
    const pass = prompt('Nueva contraseña para '+username); if(!pass) return;
    const users = NS.getUsers(); const u = users.find(x=>x.username===username);
    u.password = pass; NS.saveUsers(users); alert('Contraseña actualizada');
  }
  function deleteUser(username){
    if(!confirm('Eliminar usuario y sus registros?')) return;
    const users=NS.getUsers(); const after = users.filter(x=>x.username!==username);
    if(!after.some(x=>x.role==='admin')){ alert('Debe quedar al menos 1 admin'); return; }
    NS.saveUsers(after);
    const pr = NS.read(NS.keys.prod, []).filter(r=>r.username!==username); NS.write(NS.keys.prod, pr);
    renderUsers(); renderRecords();
  }

  // ===== Registros (admin) =====
  function renderRecords(){
    const tbody=document.querySelector('#recTable tbody'); tbody.innerHTML='';
    const users=NS.getUsers(); let rec=NS.read(NS.keys.prod, []);
    const uSel=E('recUser'), cSel=E('recClient'), woIn=E('recWO'), fSel=E('recFrom'), tSel=E('recTo');
    // opciones
    uSel.innerHTML='<option value=\"\">Todos</option>'+users.map(u=>`<option value='${u.username}'>${u.fullName||u.username}</option>`).join('');
    const clients=[...new Set(rec.map(r=>r.client).filter(Boolean))];
    cSel.innerHTML='<option value=\"\">Todos</option>'+clients.map(c=>`<option>${c}</option>`).join('');
    // filtros
    if(uSel.value) rec=rec.filter(r=>r.username===uSel.value);
    if(cSel.value) rec=rec.filter(r=>r.client===cSel.value);
    if(woIn.value) rec=rec.filter(r=> (r.workOrder||'').includes(woIn.value));
    if(fSel.value) rec=rec.filter(r=> r.workDate>=fSel.value);
    if(tSel.value) rec=rec.filter(r=> r.workDate<=tSel.value);
    for(const r of rec){
      const name=(users.find(x=>x.username===r.username)||{}).fullName||r.username;
      const tr=document.createElement('tr');
      tr.innerHTML=`<td>${name}</td><td>${r.workDate||'-'}</td><td>${r.client||'-'}</td><td>${r.jobSite||'-'}</td>
                    <td>${r.supervisor||'-'}</td><td>${r.workOrder||'-'}</td><td>${r.employeeName||'-'}</td>
                    <td>${r.workType||'-'}</td><td><strong>${r.inspectedFeet||0}</strong></td>
                    <td>${r.vehicles||'-'}</td><td>${r.waterPump||'-'}</td>
                    <td><button class='btn danger' onclick='FLOTECH.admin.delRecord(${NS.read(NS.keys.prod,[]).indexOf(r)})'>Eliminar</button></td>`;
      tbody.appendChild(tr);
    }
    document.getElementById('recExportXLS').onclick=()=>{
      if(!rec.length) return alert('No hay datos');
      const ws=XLSX.utils.json_to_sheet(rec); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'AllRecords');
      XLSX.writeFile(wb,`AllRecords_${new Date().toISOString().slice(0,10)}.xlsx`);
    };
  }
  function delRecord(i){
    const d = NS.read(NS.keys.prod, []); d.splice(i,1); NS.write(NS.keys.prod, d); renderRecords(); NS.produccion.render();
  }

  // ===== Merge WO =====
  function buildWOIndex(){
    const idx={};
    const ap = NS.read(NS.keys.wo, []);
    for(const w of ap){ const k=(w.name||'').trim(); if(!k) continue; if(!idx[k]) idx[k]={fromAir:null,fromProd:null}; idx[k].fromAir={wo:w,pinCount:(w.pins||[]).length}; }
    const pr = NS.read(NS.keys.prod, []); const grouped={};
    for(const r of pr){ const k=(r.workOrder||'').trim(); if(!k) continue; grouped[k]=grouped[k]||{records:[],feet:0}; grouped[k].records.push(r); grouped[k].feet+=(parseInt(r.inspectedFeet)||0); }
    for(const k of Object.keys(grouped)){ idx[k]=idx[k]||{fromAir:null,fromProd:null}; idx[k].fromProd=grouped[k]; }
    return idx;
  }
  function renderMerge(){
    const tbody=document.querySelector('#mgTable tbody'); tbody.innerHTML='';
    const idx=buildWOIndex(); const names=Object.keys(idx).sort();
    for(const name of names){
      const ap=idx[name].fromAir, pr=idx[name].fromProd, w=ap?ap.wo:null, any=pr&&pr.records[0];
      const tr=document.createElement('tr');
      tr.innerHTML = `<td><strong>${name}</strong></td><td>${ap&&pr?'Ambas':ap?'AirPlug':'Producción'}</td>
        <td>${any?.client||w?.client||'-'}</td><td>${w?.site||any?.jobSite||'-'}</td><td>${w?.leader||'-'}</td>
        <td>${w?.date||any?.workDate||'-'}</td><td>${ap?ap.pinCount:0}</td><td>${pr?pr.feet:0}</td>
        <td><button class='btn ghost' onclick='FLOTECH.admin.openMerge(\"${name.replace(/\"/g,'&quot;')}\")'>Abrir</button></td>`;
      tbody.appendChild(tr);
    }
  }
  function openMerge(name){
    const e = buildWOIndex()[name]; if(!e) return alert('No encontrada');
    E('mgWO').value = name;
    E('mgClient').value = e.fromProd?.records[0]?.client || e.fromAir?.wo?.client || '';
    E('mgLeader').value = e.fromAir?.wo?.leader || '';
    E('mgSite').value   = e.fromAir?.wo?.site   || e.fromProd?.records[0]?.jobSite || '';
    E('mgDate').value   = e.fromAir?.wo?.date   || e.fromProd?.records[0]?.workDate || '';
    E('mgNotes').value  = e.fromAir?.wo?.notes  || '';
    alert(`WO ${name}\nPines: ${e.fromAir?e.fromAir.pinCount:0}\nRegistros: ${e.fromProd?e.fromProd.records.length:0}`);
  }
  function applyMerge(){
    const name=E('mgWO').value.trim(); if(!name) return alert('Indica WO');
    const ap = NS.read(NS.keys.wo, []);
    let w = ap.find(x=> (x.name||'').trim()===name);
    if(!w){ w={id:NS.uuid(), name, date:'', site:'', leader:'', notes:'', pins:[]}; ap.push(w); }
    const client=E('mgClient').value.trim(), site=E('mgSite').value.trim(),
          leader=E('mgLeader').value.trim(), date=E('mgDate').value.trim(), notes=E('mgNotes').value.trim();
    if(client) w.client=client; if(site) w.site=site; if(leader) w.leader=leader; if(date) w.date=date; if(notes) w.notes=notes;
    NS.write(NS.keys.wo, ap);
    // Propagar a producción (solo campos vacíos)
    const d = NS.read(NS.keys.prod, []);
    for(const r of d){ if((r.workOrder||'').trim()===name){ if(!r.client && client) r.client=client; if(!r.jobSite && site) r.jobSite=site; if(!r.workDate && date) r.workDate=date; } }
    NS.write(NS.keys.prod, d);
    alert('WO unificada'); renderMerge(); renderRecords();
  }

  // Eventos
  window.addEventListener('DOMContentLoaded',()=>{
    document.getElementById('adBtnCreate').onclick = createUser;
    document.querySelector('[data-subtab="users"]').onclick = ()=> setSub('users');
    document.querySelector('[data-subtab="records"]').onclick = ()=> setSub('records');
    document.querySelector('[data-subtab="merge"]').onclick = ()=> setSub('merge');
    document.getElementById('mgRefresh').onclick = renderMerge;
    document.getElementById('mgApply').onclick = applyMerge;
  });

  function setSub(id){
    document.getElementById('ad-users').classList.toggle('hidden', id!=='users');
    document.getElementById('ad-records').classList.toggle('hidden', id!=='records');
    document.getElementById('ad-merge').classList.toggle('hidden', id!=='merge');
    if(id==='users') renderUsers();
    if(id==='records') renderRecords();
    if(id==='merge') renderMerge();
  }

  // Expose
  NS.admin = { renderUsers, renderRecords, renderMerge, openMerge, deleteUser, toggleAdmin, resetPass, delRecord };
})(window.FLOTECH);

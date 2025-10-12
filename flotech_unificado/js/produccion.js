// ===== produccion.js: registros de producción =====
(function(NS){
  const E = id => document.getElementById(id);
  function get(){ return NS.read(NS.keys.prod, []); }
  function set(v){ NS.write(NS.keys.prod, v||[]); }

  function render(){
    const u = NS.getSession && NS.getSession();
    const tbody = document.querySelector('#prTable tbody'); tbody.innerHTML='';
    const data = get().filter(r=> u && (u.role==='admin' || r.username===u.username));
    for(const r of data){
      const tr=document.createElement('tr');
      tr.innerHTML=`<td>${r.workDate||'-'}</td><td>${r.client||'-'}</td><td>${r.jobSite||'-'}</td><td>${r.supervisor||'-'}</td>
        <td>${r.workOrder||'-'}</td><td>${r.employeeName||'-'}</td><td>${r.workType||'-'}</td>
        <td><strong>${r.inspectedFeet||0}</strong></td><td>${r.linkMaps?`<a target='_blank' href='${r.linkMaps}'>Mapa</a>`:'-'}</td>
        <td>${r.vehicles||'-'}</td><td>${r.waterPump||'-'}</td><td><button class='btn ghost' onclick='FLOTECH.produccion.del(${get().indexOf(r)})'>Eliminar</button></td>`;
      tbody.appendChild(tr);
    }
  }

  function add(){
    const u = NS.getSession && NS.getSession();
    const r = {
      username: u?u.username:'usuario',
      workDate: E('prDate').value, client: E('prClient').value,
      jobSite: E('prSite').value, supervisor: E('prSupervisor').value,
      workOrder: E('prWO').value, employeeName: E('prEmployees').value,
      workType: E('prType').value, inspectedFeet: parseInt(E('prFeet').value||0),
      linkMaps: E('prLink').value, waterPump: E('prPump').value,
      vehicles:'', vehicleIDs:'', plugs:[]
    };
    const d = get(); d.push(r); set(d); alert('Registro agregado'); render();
  }
  function del(i){ const d=get(); if(i>=0){ d.splice(i,1); set(d); render(); } }
  function exportXLS(){
    const u = NS.getSession && NS.getSession();
    const d = get().filter(r=> u && (u.role==='admin' || r.username===u.username));
    if(!d.length) return alert('No hay registros');
    const ws=XLSX.utils.json_to_sheet(d); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Produccion');
    XLSX.writeFile(wb,`Produccion_${new Date().toISOString().slice(0,10)}.xlsx`);
  }

  window.addEventListener('DOMContentLoaded',()=>{
    document.getElementById('prBtnAdd').onclick = add;
    document.getElementById('prBtnExportXLS').onclick = exportXLS;
  });

  NS.produccion = { render, del };
})(window.FLOTECH);

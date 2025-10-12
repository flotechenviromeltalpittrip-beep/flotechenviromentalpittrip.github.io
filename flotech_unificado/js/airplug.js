// ===== airplug.js: mapa Leaflet + WOs =====
(function(NS){
  const E = id => document.getElementById(id);
  let map=null, AP_WOs = NS.read(NS.keys.wo, []);
  function save(){ NS.write(NS.keys.wo, AP_WOs); }
  function reload(){ AP_WOs = NS.read(NS.keys.wo, []); }

  function ensureMap(){
    if(map) return;
    map = L.map('map').setView([28.4,-81.5],10);
    const calle=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:22});
    const sat=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:22});
    calle.addTo(map); L.control.layers({"🗺️ Calle":calle,"🛰️ Satélite":sat},{},{position:'topright'}).addTo(map);
    map.on('click',e=>openCreatePin({lat:e.latlng.lat,lng:e.latlng.lng,display_name:`${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`}));
    render();
  }

  async function geocode(q){
    q=q.trim(); const m=q.match(/^\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*$/);
    if(m){ const lat=+m[1],lng=+m[2];
      try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);const j=await r.json();return {lat,lng,display_name:j.display_name||`${lat},${lng}`} }catch{return {lat,lng,display_name:`${lat},${lng}`}}
    }
    try{const r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=1`); const j=await r.json(); if(!j[0]) return null; return {lat:+j[0].lat,lng:+j[0].lon,display_name:j[0].display_name}; }catch{return null}
  }
  async function doSearch(){ const q=E('apSearch').value, info=E('apSearchInfo'); if(!q) return; info.textContent='...'; const res=await geocode(q); if(!res){info.textContent='No encontrado';return;} map.setView([res.lat,res.lng],18); if(window._tmp) map.removeLayer(window._tmp); window._tmp = L.marker([res.lat,res.lng]).addTo(map).bindPopup(res.display_name).openPopup(); info.innerHTML = `<strong>${res.display_name}</strong><br><span class='muted'>${res.lat.toFixed(6)}, ${res.lng.toFixed(6)}</span>`; }
  function geolocate(){ const info=E('apSearchInfo'); if(!navigator.geolocation) return alert('Sin soporte'); info.textContent='...'; navigator.geolocation.getCurrentPosition(async p=>{ const lat=p.coords.latitude,lng=p.coords.longitude; let display=`${lat.toFixed(6)}, ${lng.toFixed(6)}`; try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`); const j=await r.json(); display=j.display_name||display;}catch{} map.setView([lat,lng],19); if(window._tmp) map.removeLayer(window._tmp); window._tmp=L.marker([lat,lng]).addTo(map).bindPopup('📍').openPopup(); info.innerHTML = `<strong>Tu ubicación:</strong><br>${display}<br><span class='muted'>${lat.toFixed(6)}, ${lng.toFixed(6)}</span>`; }, ()=>{ info.textContent='Error ubicación'; }); }

  function openCreatePin(loc){
    const active = E('apActiveWO').value.trim();
    let w = AP_WOs.find(x=>x.name===active);
    if(!w){ w = { id:NS.uuid(), name: active||`WO-${new Date().toISOString().slice(0,10)}`, date:'', site:'', leader:'', pins:[] }; AP_WOs.push(w); }
    w.pins.push({ id:NS.uuid(), lat:+loc.lat, lng:+loc.lng, size:'12-24', type:'Regular', comments:'', place_name:loc.display_name||'' });
    save(); render();
  }
  function editWO(id){
    const w = AP_WOs.find(x=>x.id===id); if(!w) return;
    const name = prompt('Nombre de la WO', w.name)||w.name;
    const date = prompt('Fecha (YYYY-MM-DD)', w.date||'')||w.date;
    const site = prompt('Job Site', w.site||'')||w.site;
    const leader = prompt('Team Leader', w.leader||'')||w.leader;
    Object.assign(w,{name,date,site,leader}); save(); render();
  }
  function editPin(woId, pinId){
    const w = AP_WOs.find(x=>x.id===woId); if(!w) return; const p = w.pins.find(x=>x.id===pinId); if(!p) return;
    const size = prompt('Tamaño', p.size||'')||p.size;
    const type = prompt('Tipo', p.type||'')||p.type;
    const comments = prompt('Comentarios', p.comments||'')||p.comments;
    Object.assign(p,{size,type,comments}); save(); render();
  }

  function rebuildMarkers(){
    if(!map) return;
    if(window._apMarkers) { Object.values(window._apMarkers).forEach(m=>{try{map.removeLayer(m)}catch{}}); }
    window._apMarkers = {};
    for(const w of AP_WOs){
      const c = NS.colorFor(w.name);
      for(const p of (w.pins||[])){
        const popup = `<div style='min-width:220px'><strong style='color:${c}'>${w.name}</strong>
            <div style='margin-top:6px'><strong>📏</strong> ${p.size} &nbsp; <strong>🔧</strong> ${p.type}</div>
            ${p.comments?`<div style='margin-top:6px;color:#6b7280'>💬 ${p.comments}</div>`:''}
            <div style='margin-top:8px;font-size:12px;color:#9ca3af'>${p.place_name?`📌 ${p.place_name}<br>`:''}${(+p.lat).toFixed(5)}, ${(+p.lng).toFixed(5)}</div>`;
        const m = L.circleMarker([+p.lat,+p.lng],{radius:7,fillColor:c,fillOpacity:.95,color:'#fff',weight:2})
                  .addTo(map).bindPopup(popup).on('click',()=>editPin(w.id,p.id));
        window._apMarkers[p.id]=m;
      }
    }
  }

  function render(){
    ensureMap(); reload();
    const list = document.getElementById('apWOlist');
    list.innerHTML='';
    for(const w of AP_WOs){
      const item=document.createElement('div'); item.className='wo'; item.style.borderLeftColor = NS.colorFor(w.name);
      item.innerHTML = `<div class='head'>
          <div><div style='font-weight:700'>${w.name}</div>
            <div class='meta'>📅 ${w.date||'-'} · 🏢 ${w.site||'-'} · 👷 ${w.leader||'-'}</div></div>
          <div class='fx gap'>
            <button class='btn ghost' onclick="centerWO('${w.id}')">Ir</button>
            <button class='btn ghost' onclick="editWO('${w.id}')">Editar</button>
          </div>
        </div>`;
      const pinsDiv=document.createElement('div');
      for(const p of (w.pins||[])){
        const line=document.createElement('div'); line.className='pin';
        line.innerHTML = `<div><strong>${p.type||'Regular'}</strong> ${p.size||''}<br><span class='muted'>${(+p.lat).toFixed(5)}, ${(+p.lng).toFixed(5)}</span></div>`;
        const b=document.createElement('button'); b.className='btn ghost'; b.textContent='✏️'; b.onclick=()=>editPin(w.id,p.id);
        line.appendChild(b); pinsDiv.appendChild(line);
      }
      item.appendChild(pinsDiv); list.appendChild(item);
    }
    rebuildMarkers();
  }

  window.centerWO = function(id){
    const w = AP_WOs.find(x=>x.id===id); if(!w||!w.pins||!w.pins.length) return;
    const p = w.pins[0]; map.setView([+p.lat,+p.lng],18,{animate:true});
  };

  function exportAirplug(){
    const rows=[]; for(const w of AP_WOs){ if(!w.pins||!w.pins.length){ rows.push({WO:w.name,Date:w.date,Site:w.site,Leader:w.leader,Lat:'',Lng:'',Size:'',Type:'',Comments:'',Place:''}); continue;}
      for(const p of w.pins){ rows.push({WO:w.name,Date:w.date,Site:w.site,Leader:w.leader,Lat:p.lat,Lng:p.lng,Size:p.size,Type:p.type,Comments:p.comments||'',Place:p.place_name||''}); } }
    if(!rows.length) return alert('No hay datos');
    const ws=XLSX.utils.json_to_sheet(rows); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'AirPlug');
    XLSX.writeFile(wb,`AirPlug_${new Date().toISOString().slice(0,10)}.xlsx`);
  }

  // Eventos UI
  window.addEventListener('DOMContentLoaded',()=>{
    document.getElementById('apBtnSearch').onclick = doSearch;
    document.getElementById('apBtnGeo').onclick = geolocate;
    document.getElementById('apBtnCreatePin').onclick = ()=>{ const c = map.getCenter(); openCreatePin({lat:c.lat,lng:c.lng,display_name:`${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`}); };
    document.getElementById('apBtnExport').onclick = exportAirplug;
  });

  // Expose
  NS.airplug = { render, ensureMap };
})(window.FLOTECH);

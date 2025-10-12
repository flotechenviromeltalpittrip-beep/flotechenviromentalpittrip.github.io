// ===== app.js: tabs + arranque =====
(function(NS){
  const tabs = document.querySelectorAll('[data-tab]');
  window.setActiveTab = function(id){
    tabs.forEach(t=>t.classList.remove('active'));
    const b=document.querySelector(`[data-tab="${id}"]`); if(b) b.classList.add('active');
    document.getElementById('tab-airplug').classList.toggle('hidden', id!=='airplug');
    document.getElementById('tab-produccion').classList.toggle('hidden', id!=='produccion');
    document.getElementById('tab-admin').classList.toggle('hidden', id!=='admin');
    if(id==='airplug') NS.airplug.ensureMap();
    if(id==='produccion') NS.produccion.render();
    if(id==='admin') { NS.admin.renderUsers(); NS.admin.renderRecords(); NS.admin.renderMerge(); }
  };
  tabs.forEach(b=> b.addEventListener('click', ()=> window.setActiveTab(b.dataset.tab)) );
})(window.FLOTECH);

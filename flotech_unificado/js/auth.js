// ===== auth.js: login + roles =====
(function(NS){
  const E = id => document.getElementById(id);

  // Usuarios por defecto (admin + ejemplos)
  function defaultUsers(){
    return [
      {username:'admin',password:'1234',fullName:'Administrator',role:'admin',team:'Management'},
      {username:'leader',password:'leader123',fullName:'Team Leader',role:'leader',team:'Team A'},
      {username:'diver',password:'diver123',fullName:'Diver',role:'diver',team:'Team B'},
      // compat con tus credenciales antiguas
      {username:'field',password:'vactor123',fullName:'Field Operator',role:'diver',team:'Ops'},
      {username:'inspector',password:'pipe2024',fullName:'Inspector',role:'leader',team:'Ops'}
    ];
  }

  function getUsers(){
    let u = NS.read(NS.keys.users, []);
    if(!Array.isArray(u) || !u.length){ u = defaultUsers(); NS.write(NS.keys.users,u); }
    return u;
  }
  function saveUsers(u){ NS.write(NS.keys.users, u); }

  // Idioma
  function applyLang(){
    E('loginTitle').textContent = NS.tr('login');
    E('lblUser').textContent = NS.tr('user');
    E('lblPass').textContent = NS.tr('pass');
    E('btnLogin').textContent = NS.tr('enter');
    E('lblSearch').textContent = NS.tr('search');
    E('apSearch').placeholder = NS.tr('search');
    E('apBtnGeo').textContent = NS.tr('geo');
    E('lblActiveWO').textContent = NS.tr('active');
    E('apBtnCreatePin').textContent = NS.tr('create');
    E('apBtnExport').textContent = NS.tr('export');
    E('prTitle').textContent = NS.tr('prod');
    E('lDate').textContent = NS.tr('date');
    E('lClient').textContent = NS.tr('client');
    E('lSite').textContent = NS.tr('site');
    E('lSupervisor').textContent = NS.tr('sup');
    E('lWO').textContent = NS.tr('wo');
    E('lEmp').textContent = NS.tr('emp');
    E('lType').textContent = NS.tr('type');
    E('lFeet').textContent = NS.tr('feet');
    E('lLink').textContent = NS.tr('link');
    E('lPump').textContent = NS.tr('pump');
    E('btnLang').textContent = (NS.lang==='es'?'EN':'ES');
  }
  window.addEventListener('DOMContentLoaded',applyLang);
  E('btnLang').onclick = ()=>{ NS.lang = (NS.lang==='es')?'en':'es'; localStorage.setItem('flotech_lang',NS.lang); applyLang(); };

  // Login
  function setSession(u){ sessionStorage.setItem('flotech_user', JSON.stringify(u)); }
  function getSession(){ try{ return JSON.parse(sessionStorage.getItem('flotech_user')||'null'); }catch{return null} }
  function clearSession(){ sessionStorage.removeItem('flotech_user'); }

  function showApp(user){
    E('secLogin').classList.add('hidden');
    E('secApp').classList.remove('hidden');
    E('btnLogout').classList.remove('hidden');
    // Tabs por rol
    const showAir=true, showProd=(user.role!=='diver'), showAdmin=(user.role==='admin');
    document.querySelector('[data-tab="airplug"]').classList.toggle('hidden',!showAir);
    document.querySelector('[data-tab="produccion"]').classList.toggle('hidden',!showProd);
    document.querySelector('[data-tab="admin"]').classList.toggle('hidden',!showAdmin);
    // redirección
    window.setActiveTab(user.role==='admin'?'admin':(user.role==='leader'?'produccion':'airplug'));
  }
  function showLogin(){
    E('secLogin').classList.remove('hidden');
    E('secApp').classList.add('hidden');
    E('btnLogout').classList.add('hidden');
  }

  E('btnLogin').onclick = ()=>{
    const u=E('inUser').value.trim(), p=E('inPass').value;
    const users=getUsers();
    const found = users.find(x=>x.username===u && x.password===p);
    if(found){ E('loginError').classList.add('hidden'); setSession(found); showApp(found); NS.onLogin && NS.onLogin(found); }
    else E('loginError').classList.remove('hidden');
  };
  E('btnLogout').onclick = ()=>{ clearSession(); showLogin(); };

  // Arranque
  window.addEventListener('DOMContentLoaded',()=>{
    const u = getSession();
    if(u) showApp(u);
  });

  // Expose in namespace (admin module needs this)
  NS.getUsers = getUsers;
  NS.saveUsers = saveUsers;
  NS.getSession = getSession;
})(window.FLOTECH);

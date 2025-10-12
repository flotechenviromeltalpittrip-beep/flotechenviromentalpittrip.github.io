// ===== common.js: idioma + almacenamiento + util =====
window.FLOTECH = window.FLOTECH || {};
(function(NS){
  // Idiomas
  NS.lang = localStorage.getItem('flotech_lang') || 'es';
  const T={
    es:{login:'Iniciar sesión',user:'Usuario',pass:'Contraseña',enter:'Entrar',search:"Buscar dirección o 'lat,lng'",
        geo:'📍 Mi ubicación',active:'WO activa (opcional)',create:'📍 Crear pin aquí',export:'Exportar Excel',
        prod:'Registro de Producción',date:'Fecha',client:'Cliente',site:'Job Site',sup:'Supervisor',wo:'Work Order',
        emp:'Empleados',type:'Tipo de trabajo',feet:'Pies inspeccionados',link:'Link Maps',pump:'Bomba de agua'},
    en:{login:'Sign in',user:'Username',pass:'Password',enter:'Enter',search:"Search address or exact 'lat,lng'",
        geo:'📍 My location',active:'Active WO (optional)',create:'📍 Create pin here',export:'Export Excel',
        prod:'Production Record',date:'Date',client:'Customer',site:'Job Site',sup:'Supervisor',wo:'Work Order',
        emp:'Employees',type:'Type of work',feet:'Inspected Feet',link:'Maps Link',pump:'Water pump'}
  };
  NS.tr = k => (T[NS.lang] && T[NS.lang][k]) || k;

  // Storage
  NS.keys = { users:'flotech_users', prod:'produccionMulti', wo:'ap_wo_v2' };
  NS.read = (k,def)=>{ try{ const v=JSON.parse(localStorage.getItem(k) || 'null'); return (v==null?def:v); }catch{ return def; } }
  NS.write = (k,v)=> localStorage.setItem(k, JSON.stringify(v));

  NS.uuid = ()=>'id-'+Math.random().toString(36).slice(2)+Date.now().toString(36);
  NS.colorFor = s => { let sum=0; for(const c of (s||'')) sum+=c.charCodeAt(0); return `hsl(${sum%360} 80% 45%)`; };
})(window.FLOTECH);

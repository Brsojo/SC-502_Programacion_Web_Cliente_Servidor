async function peticionCuenta(url, datos) {
  const respuesta = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)});
  const resultado = await respuesta.json().catch(()=>({}));
  if (!respuesta.ok) throw new Error(resultado.error || 'No se pudo completar la operación');
  return resultado;
}
document.addEventListener('DOMContentLoaded', async () => {
  const formCuenta = document.getElementById('formCuenta');
  if (formCuenta) formCuenta.addEventListener('submit',async e=>{
    e.preventDefault();
    const registro = location.pathname.endsWith('registro.html');
    try { await peticionCuenta(registro?'/api/registro':'/api/login',Object.fromEntries(new FormData(formCuenta))); location.href=registro?'/login.html':'/index.html'; }
    catch(error){alert(error.message);}
  });
  const salir = document.querySelector('header .fa-sign-out-alt')?.closest('form');
  if(salir) salir.closest('li').classList.add('d-none');
  let usuario = {rol:'visitante'};
  try { const r=await fetch('/api/sesion'); if(r.ok) usuario=await r.json(); } catch(e){console.error(e);}
  if(usuario.rol !== 'visitante') {
    const enlace=document.querySelector('header a[href$="login.html"]');
    if(enlace) {enlace.textContent=usuario.username+' ('+usuario.rol+')'; enlace.removeAttribute('href');}
    if(salir){salir.closest('li').classList.remove('d-none'); salir.addEventListener('submit',async e=>{e.preventDefault();try{await peticionCuenta('/api/logout',{});location.href='/index.html';}catch(error){alert(error.message);}});}
    else if(enlace){const b=document.createElement('button');b.className='btn btn-outline-secondary btn-sm';b.textContent='Cerrar sesión';b.onclick=async()=>{try{await peticionCuenta('/api/logout',{});location.href='/index.html';}catch(error){alert(error.message);}};enlace.after(b);}
  }
  if(usuario.rol !== 'admin') return;
  document.querySelectorAll('[data-admin]').forEach(e=>e.classList.remove('d-none'));
  const form=document.getElementById('formCrear'); if(!form)return;
  const select=document.getElementById('nuevaColeccion');
  if(select){try{const r=await fetch('/api/colecciones');if(!r.ok)throw Error();for(const c of await r.json())select.add(new Option(c.nombre,c.idColeccion));}catch(e){document.getElementById('errorCrear').textContent='No se pudieron cargar las colecciones';}}
  form.addEventListener('submit',async e=>{e.preventDefault();const datos=Object.fromEntries(new FormData(form));for(const k of ['idCategoria','idColeccion','precio','existencias'])if(k in datos)datos[k]=Number(datos[k]);try{await peticionCuenta(form.dataset.api,datos);location.reload();}catch(error){document.getElementById('errorCrear').textContent=error.message;}});
});

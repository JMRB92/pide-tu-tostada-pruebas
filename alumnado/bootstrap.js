import {db,getDocsFromServer,collection,query,where} from './firebase.js';
const main=document.getElementById('main');
const hash=new URLSearchParams(location.hash.slice(1));
async function start(){if(hash.has('centro')){await import('./student.js');return}const centers=(await getDocsFromServer(query(collection(db,'centerDirectory'),where('active','==',true)))).docs.filter(d=>d.data().active===true);main.replaceChildren();const section=document.createElement('section');section.className='card';const h=document.createElement('h2');h.textContent='Selecciona tu cafetería';section.append(h);for(const d of centers){const b=document.createElement('button');b.textContent=d.data().name;b.onclick=()=>{location.hash=new URLSearchParams({centro:d.id}).toString();location.reload()};section.append(b)}main.append(section)}
start().catch(e=>{main.textContent='No se pudo cargar el servicio. '+e.message});

import {initializeApp,deleteApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {initializeAuth,browserSessionPersistence,inMemoryPersistence,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,onAuthStateChanged,sendPasswordResetEmail,updatePassword,updateProfile,EmailAuthProvider,reauthenticateWithCredential,connectAuthEmulator} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {initializeAppCheck,ReCaptchaV3Provider} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js';
import {connectFirestoreEmulator} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import {getFirestore,doc,collection,getDocFromServer,getDocsFromServer,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import {resolveFirebaseConfig} from '../shared/firebase-config.js';
const localDevelopment=['localhost','127.0.0.1'].includes(location.hostname);
const APP_CHECK_SITE_KEY=window.__TPT_APP_CHECK_SITE_KEY__||'';
export const config=resolveFirebaseConfig({
 localDevelopment,
 localConfig:{apiKey:'emulator-only-key',authDomain:'localhost',projectId:'demo-tostada-v2',storageBucket:'demo-tostada-v2.appspot.com',messagingSenderId:'0',appId:'1:0:web:local-gestion'},
 remoteConfig:window.__TPT_FIREBASE_CONFIG__,
 environment:window.__TPT_FIREBASE_ENV__,
 appCheckSiteKey:APP_CHECK_SITE_KEY
});
export const SUPER='YvonyUCyvEbBs18WWf8MiAUwWYu2';
export const SANTA='tostada-pruebas-v129';
export const INITIAL=[{id:SANTA,name:'IES Santa Eulalia',username:'iessantaeulalia'},{id:'ies-extremadura',name:'IES Extremadura',username:'iesextremadura'},{id:'ies-albarregas',name:'IES Albarregas',username:'iesalbarregas'}];
export const app=initializeApp(config,'tostada-gestion-pruebas-v129');
if(!localDevelopment)initializeAppCheck(app,{provider:new ReCaptchaV3Provider(APP_CHECK_SITE_KEY),isTokenAutoRefreshEnabled:true});
export const auth=initializeAuth(app,{persistence:browserSessionPersistence}),db=getFirestore(app);
if(localDevelopment){
 connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 connectFirestoreEmulator(db,'127.0.0.1',8080);
}
export {signInWithEmailAndPassword,signOut,onAuthStateChanged,sendPasswordResetEmail,updatePassword,updateProfile,EmailAuthProvider,reauthenticateWithCredential};
export const globalRef=(...p)=>doc(db,...p);
export const listCenters=async()=> (await getDocsFromServer(collection(db,'centerDirectory'))).docs.map(x=>({id:x.id,...x.data()}));
export const profile=async uid=>{const s=await getDocFromServer(globalRef('staffAccounts',uid));return s.exists()?s.data():null};
export const usernameOf=s=>{const v=String(s).trim().toLowerCase();if(!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(v))throw Error('Usuario: 3–40 letras, números, punto, guion o guion bajo');return v};
export const route=(u,p,requested)=>u?.uid===SUPER?requested||null:p?.active===true&&p.role==='admin'&&(!requested||requested===p.center)?p.center:null;
const checkSuper=()=>{if(auth.currentUser?.uid!==SUPER)throw Error('Operación reservada al superadministrador')};
export async function registerCenter(id,data){checkSuper();await runTransaction(db,async tx=>{const r=globalRef('centerDirectory',id),s=await tx.get(r);if(s.exists())throw Error('Centro existente');tx.set(r,{name:data.name,active:false,demo:false,city:data.city||'Mérida',province:data.province||'Badajoz'});tx.set(globalRef('centerDetails',id),{address:data.address||'',phone:data.phone||'',commercialName:data.commercialName||'',createdAt:serverTimestamp()});});}
export async function provision(id,email,username,name){checkSuper();username=usernameOf(username);email=String(email||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Introduce un correo electrónico válido.');const secondary=initializeApp(config,'provision-'+crypto.randomUUID());if(!localDevelopment&&APP_CHECK_SITE_KEY)initializeAppCheck(secondary,{provider:new ReCaptchaV3Provider(APP_CHECK_SITE_KEY),isTokenAutoRefreshEnabled:true});let account;try{const a=initializeAuth(secondary,{persistence:inMemoryPersistence});if(localDevelopment)connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true});const temporary=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');account=(await createUserWithEmailAndPassword(a,email,temporary)).user;await updateProfile(account,{displayName:username});await sendPasswordResetEmail(a,email);await assign(id,account.uid,email,username,String(name||'').trim());return {uid:account.uid,email,username,activationEmailSent:true};}catch(e){if(account)try{await account.delete()}catch{}throw e;}finally{await deleteApp(secondary)}}
async function assign(id,uid,email,username,name){await runTransaction(db,async tx=>{const c=globalRef('centerDirectory',id),detail=globalRef('centerDetails',id),p=globalRef('staffAccounts',uid),alias=globalRef('staffAliases',username);const [cs,ds,ps,as]=await Promise.all([tx.get(c),tx.get(detail),tx.get(p),tx.get(alias)]);if(!cs.exists()||ps.exists()||as.exists()||ds.data()?.adminUid)throw Error('Centro, usuario o administrador no disponible');tx.set(p,{center:id,role:'admin',active:true,email,username,name,mustChange:true});tx.set(alias,{uid,email});tx.set(detail,{adminUid:uid},{merge:true});});}
export async function changeAlias(u,p,next){next=usernameOf(next);if(next===p.username)return;await runTransaction(db,async tx=>{const n=globalRef('staffAliases',next),o=globalRef('staffAliases',p.username),r=globalRef('staffAccounts',u.uid);const [ns,os,rs]=await Promise.all([tx.get(n),tx.get(o),tx.get(r)]);if(ns.exists()||os.data()?.uid!==u.uid||rs.data()?.username!==p.username)throw Error('Usuario ocupado o modificado');tx.set(n,{uid:u.uid,email:u.email});tx.delete(o);tx.update(r,{username:next});});}
export async function login(identifier,pass){const email=identifier.trim();if(!email.includes('@'))throw Error('Introduce el correo de tu cuenta. El usuario se muestra en el panel pero no se utiliza para acceder.');return signInWithEmailAndPassword(auth,email,pass)}
export async function changeInitialPassword(u,old,next){if(next.length<12)throw Error('Usa al menos 12 caracteres');await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,old));await updatePassword(u,next);await runTransaction(db,async tx=>{const r=globalRef('staffAccounts',u.uid);const s=await tx.get(r);if(s.exists())tx.update(r,{mustChange:false})});}

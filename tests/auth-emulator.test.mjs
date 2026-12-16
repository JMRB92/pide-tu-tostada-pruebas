import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendPasswordResetEmail,verifyPasswordResetCode,confirmPasswordReset,signInWithEmailAndPassword,signOut,deleteUser} from 'firebase/auth';

const projectId='demo-tostada-v2';
const app=initializeApp({apiKey:'emulator-only-key',authDomain:'localhost',projectId},'tostada-auth-emulator-test');
const auth=getAuth(app);
connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
after(async()=>deleteApp(app));

test('un responsable establece su contraseña mediante el correo de recuperación',async()=>{
  const email='invite-'+Date.now()+'@test.example';
  const temporaryPassword='unlisted-temporary-'+Date.now()+'-Aa1!';
  const newPassword='Responsable-Nueva-2026-Aa1!';
  const created=await createUserWithEmailAndPassword(auth,email,temporaryPassword);
  assert.ok(created.user.uid);
  await signOut(auth);
  await sendPasswordResetEmail(auth,email);
  const response=await fetch('http://127.0.0.1:9099/emulator/v1/projects/'+projectId+'/oobCodes');
  assert.equal(response.ok,true);
  const body=await response.json();
  const reset=[...(body.oobCodes||[])].reverse().find(x=>x.email===email&&x.requestType==='PASSWORD_RESET');
  assert.ok(reset?.oobCode,'El emulador debe emitir un código de restablecimiento');
  assert.equal(await verifyPasswordResetCode(auth,reset.oobCode),email);
  await confirmPasswordReset(auth,reset.oobCode,newPassword);
  await assert.rejects(signInWithEmailAndPassword(auth,email,temporaryPassword));
  const signed=await signInWithEmailAndPassword(auth,email,newPassword);
  assert.equal(signed.user.email,email);
  await deleteUser(signed.user);
});

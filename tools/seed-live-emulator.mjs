// Integration tests only. Never seed a production Firebase project.
import {readFileSync} from 'node:fs';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';

const projectId='demo-crodyto';
if(!['127.0.0.1:9099','localhost:9099'].includes(process.env.FIREBASE_AUTH_EMULATOR_HOST||'')) {
 throw Error('Refusing to seed: FIREBASE_AUTH_EMULATOR_HOST must be loopback.');
}
if(!process.env.FIREBASE_DATABASE_EMULATOR_HOST?.includes(':9000')) {
 throw Error('Refusing to seed: RTDB emulator is not configured.');
}
const users=[
 {uid:'e2e-alex',email:'alex@crodyto.test',name:'Launch Alex',username:'launchalex'},
 {uid:'e2e-bella',email:'bella@crodyto.test',name:'Launch Bella',username:'launchbella'},
 {uid:'e2e-eve',email:'eve@crodyto.test',name:'Launch Eve',username:'launcheve'}
];
const password='EmulatorOnly!2937';
const app=initializeApp({projectId});
try {
 for(const user of users) {
  await getAuth(app).createUser({uid:user.uid,email:user.email,password,emailVerified:true,displayName:user.name});
 }
 const env=await initializeTestEnvironment({
  projectId,database:{host:'127.0.0.1',port:9000,
   rules:readFileSync(new URL('../database.rules.json',import.meta.url),'utf8')}
 });
 try {
  const profiles=Object.fromEntries(users.map(user=>[user.uid,{
   uid:user.uid,name:user.name,username:user.username,createdAt:Date.now(),
   bio:'',avatarPath:'',discoverable:false
  }]));
  const usernames=Object.fromEntries(users.map(user=>[user.username,user.uid]));
  await env.withSecurityRulesDisabled(async ctx=>{
   await ctx.database().ref('/').update({profiles,usernames});
  });
  console.log('E2E seed: 3 verified local Auth accounts + RTDB profiles (emulators only)');
 }finally{await env.cleanup();}
}finally{await deleteApp(app);}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import {parseError} from '../src/lib/utils.js';
import {emailServiceUrl,explainStatus} from '../tools/check-email-service.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const realRequire=createRequire(path.join(here,'../functions/index.cjs'));
const source=readFileSync(path.join(here,'../functions/index.cjs'),'utf8');

function makeBackend({configured=true,resendFails=false,dbFails=false}={}) {
 const data=new Map();const sent=[];const logs=[];const users=new Map();
 const secrets={
  OTP_SECRET:configured?'x'.repeat(64):'',
  RESEND_API_KEY:'re_'+'x'.repeat(40),
  RESEND_FROM:'Crodyto Chats <login@example.net>'
 };
 function clone(value){return value===undefined?null:JSON.parse(JSON.stringify(value));}
 const db={ref(key=''){
  const ref={
   async transaction(fn){
    if(dbFails)throw new Error('Simulated database unavailable');
    const old=clone(data.get(key));const next=fn(old);
    if(next===undefined)return {committed:false,snapshot:{val:()=>old}};
    data.set(key,clone(next));return {committed:true,snapshot:{val:()=>clone(next)}};
   },
   async get(){if(dbFails)throw new Error('Simulated database unavailable');const value=clone(data.get(key));return {val:()=>value,exists:()=>value!==null};},
   async remove(){data.delete(key);},
   async set(value){data.set(key,clone(value));},
   async update(value){data.set(key,clone(value));}
  };return ref;
 }};
 const admin={
  initializeApp(){},database:()=>db,firestore:()=>({doc:()=>({set:async()=>{}})}),
  auth:()=>({
   async getUserByEmail(email){if(users.has(email))return users.get(email);const err=new Error('Not found');err.code='auth/user-not-found';throw err;},
   async createUser({email,emailVerified}){const user={uid:'test-account',email,emailVerified};users.set(email,user);return user;},
   async updateUser(uid,data){const user=[...users.values()].find(u=>u.uid===uid);Object.assign(user,data);},
   async createCustomToken(uid){return 'token-for-'+uid;}
  })
 };
 class HttpsError extends Error{constructor(code,message){super(message);this.code=code;}}
 const overrides={
  'firebase-functions/v2/https':{onCall:(_config,handler)=>handler,HttpsError},
  'firebase-functions/params':{defineSecret:name=>({value:()=>secrets[name]})},
  'firebase-admin':admin,
  './lib/email.cjs':{sendOtpEmail:async message=>{if(resendFails)throw Error('Simulated Resend unavailable');sent.push({...message,text:'Your sign-in code is '+message.code});return 'email_test_1';}}
 };
 const sandbox={exports:{},require:id=>overrides[id]||realRequire(id),process:{env:{}},console:{error:(...args)=>logs.push(args)},Buffer};
 vm.runInNewContext(source,sandbox,{filename:'functions/index.cjs'});
 const email='member@example.com';
 const requestOtp=()=>sandbox.exports.requestOtp({data:{email},rawRequest:{ip:'192.0.2.1'}});
 const verifyOtp=code=>sandbox.exports.verifyOtp({data:{email,code},rawRequest:{ip:'192.0.2.1'}});
 return {requestOtp,verifyOtp,sent,logs,data,secrets};
}

async function rejectCode(promise,code){await assert.rejects(promise,e=>e.code===code,`Expected ${code}`);}

test('unconfigured OTP secret returns actionable failed-precondition, not internal',async()=>{
 const b=makeBackend({configured:false});
 await rejectCode(b.requestOtp(),'failed-precondition');
 await rejectCode(b.verifyOtp('123456'),'failed-precondition');
 assert.equal(b.sent.length,0);
});
test('OTP delivery uses Resend and returns safe response, never the code',async()=>{
 const b=makeBackend();const result=await b.requestOtp();
 assert.equal(result.ok,true);assert.equal(result.expiresIn,300);
 assert.equal(b.sent.length,1);assert.match(b.sent[0].text,/\b\d{6}\b/);
 assert.ok(!JSON.stringify(result).includes(b.sent[0].text.match(/\d{6}/)[0]));
});
test('wrong code denied, correct code works once, replay denied',async()=>{
 const b=makeBackend();await b.requestOtp();
 const code=b.sent[0].text.match(/\b\d{6}\b/)[0];
 await rejectCode(b.verifyOtp(code==='111111'?'222222':'111111'),'permission-denied');
 const result=await b.verifyOtp(code);assert.equal(result.token,'token-for-test-account');
 await rejectCode(b.verifyOtp(code),'permission-denied');
});
test('Resend failure returns unavailable and releases pending OTP for immediate retry',async()=>{
 const b=makeBackend({resendFails:true});
 await rejectCode(b.requestOtp(),'unavailable');
 assert.ok(![...b.data.keys()].filter(x=>x.startsWith('otp/')).some(x=>b.data.has(x)));
});
test('database errors are translated to unavailable instead of generic internal',async()=>{
 const b=makeBackend({dbFails:true});await rejectCode(b.requestOtp(),'unavailable');
});
test('invalid Resend API key gives an actionable configuration error',async()=>{
 const b=makeBackend();b.secrets.RESEND_API_KEY='wrong';await rejectCode(b.requestOtp(),'failed-precondition');
});
test('client displays more helpful Firebase callable errors',()=>{
 assert.match(parseError({code:'functions/internal',message:'INTERNAL'}),/Cloud Functions deployment/i);
 assert.match(parseError({code:'functions/not-found'}),/not deployed/i);
 assert.match(parseError({code:'functions/failed-precondition',message:'Email login is not configured on this server.'}),/not configured/i);
});

test('non-destructive OTP endpoint checker classifies deployment failures',()=>{
 assert.match(emailServiceUrl,/asia-southeast1-crodytolaunchingsoon\.cloudfunctions\.net\/requestOtp/);
 assert.match(explainStatus(404),/NOT DEPLOYED/);
 assert.match(explainStatus(403),/ACCESS DENIED/);
 assert.match(explainStatus(500),/SERVER ERROR/);
 assert.match(explainStatus(204),/ENDPOINT RESPONDED/);
});

test('expired verification code is denied',async()=>{
 const b=makeBackend();await b.requestOtp();
 const code=b.sent[0].text.match(/\b\d{6}\b/)[0];
 const key=[...b.data.keys()].find(x=>x.startsWith('otp/'));
 b.data.get(key).expiresAt=Date.now()-1;
 await rejectCode(b.verifyOtp(code),'permission-denied');
});
test('OTP locks after five wrong guesses',async()=>{
 const b=makeBackend();await b.requestOtp();
 const code=b.sent[0].text.match(/\b\d{6}\b/)[0];
 const bad=code==='123456'?'654321':'123456';
 for(let i=0;i<5;i++)await rejectCode(b.verifyOtp(bad),'permission-denied');
 await rejectCode(b.verifyOtp(code),'permission-denied');
});

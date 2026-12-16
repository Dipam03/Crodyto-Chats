import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {sendOtpEmail}=require('../functions/lib/email.cjs');
const input={apiKey:'re_dummy_for_test',from:'Crodyto Chats <noreply@example.com>',to:'test@example.net',code:'123456'};
test('Resend request uses Bearer auth, from, recipient, and OTP without exposing the key in the body',async()=>{
 let got;
 const id=await sendOtpEmail({...input,request:async(url,options)=>{got={url,options};return {ok:true,status:200,json:async()=>({id:'email_123'})};}});
 assert.equal(id,'email_123');
 assert.equal(got.url,'https://api.resend.com/emails');
 assert.equal(got.options.headers.Authorization,'Bearer re_dummy_for_test');
 const data=JSON.parse(got.options.body);
 assert.equal(data.from,input.from);assert.deepEqual(data.to,[input.to]);
 assert.match(data.text,/123456/);assert.match(data.html,/123456/);
 assert.doesNotMatch(got.options.body,/re_dummy_for_test/);
});
test('Resend provider rejection is handled without leaking key or OTP',async()=>{
 await assert.rejects(sendOtpEmail({...input,request:async()=>({ok:false,status:403,json:async()=>({name:'validation_error',message:'domain not verified'})})}),err=>{
  assert.equal(err.status,403);assert.equal(err.providerCode,'validation_error');
  assert.doesNotMatch(err.message,/123456|re_dummy_for_test/);
  return true;
 });
});
test('Resend validates delivery configuration and OTP format',async()=>{
 await assert.rejects(sendOtpEmail({...input,apiKey:''}),/not configured/);
 await assert.rejects(sendOtpEmail({...input,code:'<script>'}),/Invalid OTP/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {sendOtpEmail}=createRequire(import.meta.url)('../functions/lib/email.cjs');
test('Resend email request uses HTTPS and does not put API key in message body',async()=>{
 let called;const id=await sendOtpEmail({apiKey:'re_test_fake123',from:'OTP <otp@example.net>',to:'member@example.net',code:'123456',request:async(url,config)=>{called={url,config};return {ok:true,status:200,json:async()=>({id:'email-ok'})};}});
 assert.equal(id,'email-ok');assert.equal(called.url,'https://api.resend.com/emails');
 assert.equal(called.config.headers.Authorization,'Bearer re_test_fake123');
 assert.equal(JSON.parse(called.config.body).to[0],'member@example.net');
 assert.doesNotMatch(called.config.body,/re_test_fake123/);
});
test('Resend rejection is a safe provider error',async()=>{
 await assert.rejects(sendOtpEmail({apiKey:'re_test_fake123',from:'OTP <otp@example.net>',to:'member@example.net',code:'123456',request:async()=>({ok:false,status:403,json:async()=>({name:'validation_error',message:'domain not verified'})})}),err=>{
  assert.equal(err.status,403);assert.equal(err.providerCode,'validation_error');assert.doesNotMatch(err.message,/123456/);return true;
 });
});

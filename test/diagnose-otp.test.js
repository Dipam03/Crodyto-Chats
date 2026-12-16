import test from 'node:test';
import assert from 'node:assert/strict';
import {checkEndpoint,classifyResponse,endpoint} from '../tools/diagnose-otp.mjs';
test('diagnostic never sends a real OTP or API key',async()=>{
 let args=null;
 const output=await checkEndpoint(async(url,opts)=>{
  args={url,opts};return {status:400,json:async()=>({error:{status:'INVALID_ARGUMENT',message:'Enter a valid email address.'}})};
 });
 assert.equal(output.state,'callable-ready');
 assert.equal(args.url,endpoint);
 assert.equal(args.opts.method,'POST');
 const data=JSON.parse(args.opts.body);
 assert.equal(data.data.email,'invalid-email-not-a-real-address');
 assert.doesNotMatch(JSON.stringify(data),/apiKey|code|RESEND_API_KEY|password/i);
});
test('diagnostic classifies unconfigured / inaccessible backend',()=>{
 assert.equal(classifyResponse(404,{}).state,'not-deployed');
 assert.equal(classifyResponse(403,{}).state,'access-denied');
 assert.equal(classifyResponse(500,{}).state,'backend-error');
 assert.equal(classifyResponse(400,{error:{status:'INVALID_ARGUMENT',message:'Bad request'}}).state,'unexpected');
});

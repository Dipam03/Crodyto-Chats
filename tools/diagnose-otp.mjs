import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
// Safe deployment check: this calls requestOtp with an INVALID email to avoid sending email.
// It cannot validate Resend sender configuration or actual email deliverability.
export const endpoint='https://asia-southeast1-crodytolaunchingsoon.cloudfunctions.net/requestOtp';
export function classifyResponse(status,body) {
 const code=String(body?.error?.status||'').toUpperCase();
 const detail=String(body?.error?.message||'');
 if(status===400 && code==='INVALID_ARGUMENT' && detail.includes('Enter a valid email address')) {
  return {state:'callable-ready',message:'The deployed requestOtp callable is responding to validated requests. Resend delivery still needs a real-inbox test.'};
 }
 if(status===404)return {state:'not-deployed',message:'requestOtp is not deployed at asia-southeast1. Deploy Firebase Cloud Functions.'};
 if(status===401||status===403)return {state:'access-denied',message:'Request was denied. Check callable invoker permissions / App Check.'};
 if(status>=500)return {state:'backend-error',message:'Backend failed before validation. Inspect Cloud Functions logs and secret permissions.'};
 return {state:'unexpected',message:`Unexpected HTTP ${status}, code ${code||'none'}. Inspect Firebase Function deployment and logs.`};
}
export async function checkEndpoint(fetchImpl=fetch) {
 const response=await fetchImpl(endpoint,{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({data:{email:'invalid-email-not-a-real-address'}}),
  signal:AbortSignal.timeout(12000)
 });
 let body=null;try{body=await response.json();}catch{}
 return {status:response.status,...classifyResponse(response.status,body)};
}
const executed=process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href;
if(executed){
 console.log('Probing Crodyto Chats requestOtp (invalid email; no OTP will be sent).');
 try{
  const result=await checkEndpoint();
  console.log(`HTTP ${result.status} [${result.state}] — ${result.message}`);
  if(result.state!=='callable-ready')process.exitCode=1;
 }catch(error){
  console.error('Network/error while checking callable:',error?.cause?.code||error?.message||'unknown');
  process.exitCode=1;
 }
}

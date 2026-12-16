import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export const endpoint='https://asia-southeast1-crodytolaunchingsoon.cloudfunctions.net/requestOtp';
export function classifyResponse(status,body) {
 const code=String(body?.error?.status||'').toUpperCase();
 const detail=String(body?.error?.message||'');
 if(status===400 && code==='INVALID_ARGUMENT' && detail.includes('Enter a valid email address'))return {state:'callable-ready',message:'The deployed callable validates requests. Email delivery still needs a real-inbox test.'};
 if(status===404)return {state:'not-deployed',message:'requestOtp is not deployed in asia-southeast1. Deploy Firebase Cloud Functions.'};
 if(status===401||status===403)return {state:'access-denied',message:'Request denied. Check invoker and App Check permissions.'};
 if(status>=500)return {state:'backend-error',message:'Backend failed before validation. Inspect Cloud Functions logs.'};
 return {state:'unexpected',message:`Unexpected HTTP ${status}, code ${code||'none'}. Inspect deployment and logs.`};
}
export async function checkEndpoint(fetchImpl=fetch){
 const res=await fetchImpl(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:{email:'invalid-email-not-a-real-address'}}),signal:AbortSignal.timeout(12000)});
 let body=null;try{body=await res.json();}catch{}
 return {status:res.status,...classifyResponse(res.status,body)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 console.log('Probing Crodyto Chats requestOtp (invalid email: no message will be sent).');
 try{const result=await checkEndpoint();console.log(`HTTP ${result.status} [${result.state}] — ${result.message}`);if(result.state!=='callable-ready')process.exitCode=1;}
 catch(e){console.error('Network or callable error:',e?.cause?.code||e?.message||'unknown');process.exitCode=1;}
}

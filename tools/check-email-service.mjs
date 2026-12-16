/* Safe, read-only connectivity check. Never submits an OTP request or exposes secrets. */
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const projectId='crodytolaunchingsoon';
export const region='asia-southeast1';
export const emailServiceUrl=`https://${region}-${projectId}.cloudfunctions.net/requestOtp`;
export function explainStatus(status){
 if(status===404)return 'NOT DEPLOYED: requestOtp is missing from the expected region. Deploy Firebase Functions.';
 if(status===401||status===403)return 'ACCESS DENIED: check Cloud Functions invoker permissions and App Check configuration.';
 if(status>=500)return 'SERVER ERROR: check requestOtp logs, Secret Manager permissions and backend health.';
 if(status>=200&&status<500)return 'ENDPOINT RESPONDED: this only checks reachability; Resend Email API credentials and delivery still need testing.';
 return 'UNKNOWN RESULT: check Firebase Functions logs and network access.';
}

if(process.argv[1] && fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),12000);
 console.log(`Checking callable function: ${emailServiceUrl}`);
 console.log('(No email address or verification code is sent.)');
 try{
  const res=await fetch(emailServiceUrl,{method:'OPTIONS',headers:{'Origin':'https://dipam03.github.io','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'},signal:controller.signal});
  console.log(`HTTP ${res.status}: ${explainStatus(res.status)}`);
  if(res.status!==200&&res.status!==204)process.exitCode=1;
 }catch(err){console.error('NETWORK ERROR:',err.cause?.code||err.message);process.exitCode=1;}
 finally{clearTimeout(timer);}
 console.log('For real OTP delivery, deploy both Functions and set the three server secrets.');
}

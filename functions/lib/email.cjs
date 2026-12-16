'use strict';
/** Resend REST API: never exposes the API key to browser clients. */
async function sendOtpEmail({apiKey,from,to,code,request=fetch}){
 if(!apiKey||!from)throw Error('Missing email provider configuration');
 if(!/^\d{6}$/.test(String(code)))throw new TypeError('Invalid code format');
 const mail={from,to:[to],subject:'Crodyto Chats — sign-in verification',
  text:`Your Crodyto Chats sign-in code is ${code}. It expires in 5 minutes. Never share it.`,
  html:`<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px"><h2>Crodyto Chats</h2><p>Enter this code to sign in:</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p><p>Expires in 5 minutes. Never share it.</p></div>`};
 const response=await request('https://api.resend.com/emails',{
  method:'POST',headers:{Authorization:`Bearer ${apiKey}`,'Content-Type':'application/json'},
  body:JSON.stringify(mail),signal:AbortSignal.timeout(12000)
 });
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data?.id){const e=new Error('Email provider rejected the message');e.status=response.status;e.providerCode=String(data?.name||data?.code||'unknown').slice(0,50);throw e;}
 return data.id;
}
module.exports={sendOtpEmail};

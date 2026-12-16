'use strict';
async function sendOtpEmail({apiKey,from,to,code,request=fetch}) {
 if (!apiKey || !from) throw new Error('Resend email service is not configured');
 if (!/^\d{6}$/.test(String(code))) throw new TypeError('Invalid OTP format');
 const payload={
  from,to:[to],subject:'Crodyto Chats — your sign-in code',
  text:`Your Crodyto Chats verification code is ${code}. It expires in 5 minutes. Never share this code.`,
  html:`<div style="font-family:Arial,sans-serif;max-width:440px;margin:auto;padding:28px"><h2 style="color:#192a49">Crodyto Chats</h2><p>Your one-time sign-in code is:</p><p style="font-size:32px;font-weight:800;letter-spacing:8px;color:#155ee7">${code}</p><p>Valid for 5 minutes. Do not share it with anyone.</p><small>If you did not request this, ignore this email.</small></div>`
 };
 const response=await request('https://api.resend.com/emails',{
  method:'POST',headers:{Authorization:`Bearer ${apiKey}`,'Content-Type':'application/json'},
  body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)
 });
 const data=await response.json().catch(()=>null);
 if(!response.ok || typeof data?.id!=='string'){
  const err=new Error('Resend rejected OTP email');
  err.status=response.status;
  err.providerCode=String(data?.name||data?.code||'unknown').slice(0,80);
  throw err;
 }
 return data.id;
}
module.exports={sendOtpEmail};

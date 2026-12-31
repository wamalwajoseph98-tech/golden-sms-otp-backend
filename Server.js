
const http=require('http');
const PORT=process.env.PORT||3000;
function send(res,code,obj){res.writeHead(code,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});res.end(JSON.stringify(obj));}
const server=http.createServer((req,res)=>{
 if(req.method==='OPTIONS')return send(res,200,{ok:true});
 if(req.method==='GET'&&(req.url==='/'||req.url==='/health'))return send(res,200,{ok:true,service:'Golden SMS OTP Backend'});
 if(req.method==='POST'&&(req.url==='/send-otp'||req.url==='/send-sms')){
  let body='';req.on('data',c=>body+=c);req.on('end',async()=>{
   try{
    const d=JSON.parse(body||'{}');
    let phone=String(d.phone||d.to||d.phoneNumber||'').trim().replace(/\s+/g,'');
    if(phone.startsWith('0'))phone='+254'+phone.slice(1);
    if(phone.startsWith('254'))phone='+'+phone;
    const otp=d.otp||d.code||'';
    const message=d.message||(otp?`Your Golden SMS verification code is ${otp}. It expires in 10 minutes.`:'');
    if(!phone||!message)return send(res,400,{ok:false,error:'Phone and message/otp are required'});
    const username=process.env.AT_USERNAME, apiKey=process.env.AT_API_KEY, sender=process.env.AT_SENDER_ID;
    if(!username||!apiKey)return send(res,500,{ok:false,error:'AT_USERNAME or AT_API_KEY missing in Render'});
    const form=new URLSearchParams({username,to:phone,message});
    if(sender)form.set('from',sender);
    const r=await fetch('https://api.africastalking.com/version1/messaging',{method:'POST',headers:{apiKey,Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:form});
    const text=await r.text(); let data; try{data=JSON.parse(text)}catch{data={raw:text}}
    console.log('AT response',r.status,text);
    return send(res,r.ok?200:502,{ok:r.ok,status:r.status,data});
   }catch(e){console.error(e);return send(res,500,{ok:false,error:e.message});}
  }); return;
 }
 send(res,404,{ok:false,error:'Not found'});
});
server.listen(PORT,()=>console.log('Listening on',PORT));

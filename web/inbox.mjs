import {ImapFlow} from 'imapflow';

// One personal mailbox, fixed Google endpoint, no message fetches or disk storage.
export function inboxSession(Client=ImapFlow){
 let account=null, snapshot=null, due=0, working=false, error='', epoch=0;
 async function count(credentials){
  const client=new Client({host:'imap.gmail.com',port:993,secure:true,
   tls:{rejectUnauthorized:true,minVersion:'TLSv1.2'},auth:credentials,
   logger:false,disableAutoIdle:true,connectionTimeout:12000,greetingTimeout:12000,socketTimeout:20000});
  client.on('error',()=>{});
  try{
   await client.connect();
   const result=await client.status('INBOX',{unseen:true});
   if(!Number.isInteger(result.unseen)||result.unseen<0)throw Error('status');
   return {count:result.unseen,at:Date.now(),vip:[],important:0}
  }finally{client.close()}
 }
 function disconnect(){epoch++;account=snapshot=null;due=0;error=''}
 async function update(input){
  if(working)return 'busy';
  if(!input&&(!account||Date.now()<due))return;
  const credentials=input||account;
  if(typeof credentials.user!=='string'||!/^\S+@[^\s@]+\.[^\s@]+$/.test(credentials.user)||typeof credentials.pass!=='string'||!/^[a-z]{16}$/i.test(credentials.pass))return 'format';
  const version=epoch;working=true;
  try{
   const next=await count(credentials);
   if(epoch!==version)return 'cancelled';
   account=credentials;snapshot=next;due=Date.now()+300000;error='';
   return 'connected'
  }catch(e){
   if(epoch!==version)return 'cancelled';
   const reason=e.authenticationFailed?'denied':'unavailable';
   if(!input){
    if(reason==='denied')disconnect();
    error=reason;due=Date.now()+600000;
   }
   return reason
  }finally{working=false}
 }
 return {update,disconnect,get mail(){return snapshot},get status(){return error||(account?'connected':'off')}}
}

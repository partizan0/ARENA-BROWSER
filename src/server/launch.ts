import {networkInterfaces} from 'node:os';
import {spawn} from 'node:child_process';
import {setTimeout as wait} from 'node:timers/promises';

const port=Number(process.env.PORT??10000);
const loopback='http://127.0.0.1:'+port+'/';
async function ready(base:string){
  try{
    const res=await fetch(base+'health',{signal:AbortSignal.timeout(1200),redirect:'error'});
    return res.ok&&await res.text()==='Browser Arena OK';
  }catch{return false}
}
// A second launch should reopen the existing game, not compete for the port.
if(!await ready(loopback)){
  const {server}=await import('./index.ts');
  server.on('error',(error:NodeJS.ErrnoException)=>{
    if(error.code!=='EADDRINUSE')throw error;
  });
  for(let n=0;n<25&&!await ready(loopback);n++)await wait(150);
}
if(!await ready(loopback))throw Error('No se pudo iniciar Browser Arena en el puerto '+port);
const ips=Object.values(networkInterfaces()).flat().filter(n=>n&&!n.internal&&n.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address));
let url=loopback;
for(const ip of ips){
  const base='http://'+ip!.address+':'+port+'/';
  if(await ready(base)){url=base;break}
}
console.log('Browser Arena: '+url);
if(!process.argv.includes('--no-open')){
  spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'}).unref();
}


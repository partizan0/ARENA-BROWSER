import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {WebSocketServer} from 'ws';
import {matches} from './matches.ts';

export const server=createServer(async (req,res)=>{
  const path=req.url?.split('?')[0]??'';
  if(path==='/health'){res.end('Browser Arena OK');return}
  const file=path==='/'?'index.html':path.slice(1);
  if(!/^(index\.html|assets\/[\w.-]+\.(js|css|ogg|png))$/.test(file)){
    res.writeHead(404);res.end();return;
  }
  try{
    const bytes=await readFile('dist/'+file);
    const mime=file.endsWith('.png')?'image/png':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
    res.setHeader('Content-Type',file.endsWith('.ogg')?'audio/ogg':mime+'; charset=utf-8');
    res.end(bytes);
  }catch{res.writeHead(503);res.end('Ejecuta npm run build')}
});
matches(new WebSocketServer({server,path:'/ws',maxPayload:4096}));
server.listen(Number(process.env.PORT??10000),process.env.HOST??'0.0.0.0',()=>console.log('Browser Arena en puerto '+(process.env.PORT??10000)));


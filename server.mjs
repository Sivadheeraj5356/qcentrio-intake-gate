import express from 'express';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

// Synthetic integration intake. In-memory only, not a production datastore.
export function createApp() {
  const app = express(), records = new Map();
  let seq = 0;
  app.use(express.json({limit:'8kb'}));
  app.post('/requests', (req,res) => {
    const {client,system,goal,evidence} = req.body || {};
    if (![client,system,goal,evidence].every(v=>typeof v==='string' && v.trim() && v.length<=300))
      return res.status(422).json({error:'Four non-empty strings, at most 300 characters each, are required.'});
    if (Object.keys(req.body).some(k=>!['client','system','goal','evidence'].includes(k)))
      return res.status(422).json({error:'Unknown fields rejected.'});
    const id=String(++seq), value={id,client:client.trim(),system:system.trim(),goal:goal.trim(),evidence:evidence.trim(),state:'review',version:1};
    records.set(id,value);return res.status(201).json(value);
  });
  app.get('/requests/:id',(req,res)=>records.has(req.params.id)?res.json(records.get(req.params.id)):res.status(404).json({error:'Not found'}));
  app.post('/requests/:id/approve',(req,res)=>{
    const value=records.get(req.params.id);
    if(!value) return res.status(404).json({error:'Not found'});
    const {version,reviewer}=req.body||{};
    if (!Number.isInteger(version) || typeof reviewer!=='string' || !reviewer.trim() || reviewer.length>80)
      return res.status(422).json({error:'Version and reviewer label required.'});
    if(version!==value.version) return res.status(409).json({error:'Stale review'});
    if(value.state!=='review') return res.status(409).json({error:'Already approved'});
    const next={...value,state:'approved',version:value.version+1,reviewer:reviewer.trim()};
    records.set(value.id,next);return res.json(next);
  });
  app.use((err,req,res,next)=>res.status(err.status===413?413:400).json({error:'Invalid JSON or request size'}));
  return app;
}

async function test(){
 const server=createApp().listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const root=`http://127.0.0.1:${server.address().port}`;let passed=0;
 async function call(path,body,expected){const r=await fetch(root+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});assert.equal(r.status,expected);passed++;return r.json();}
 const valid={client:'Synthetic Clinic',system:'Legacy SQL export',goal:'Review integration scope',evidence:'Synthetic schema sample'};
 try{
 await call('/requests',{},422);
 await call('/requests',{...valid,client:' '},422);
 await call('/requests',{...valid,goal:4},422);
 await call('/requests',{...valid,evidence:'x'.repeat(301)},422);
 await call('/requests',{...valid,secret:'not accepted'},422);
 const row=await call('/requests',valid,201);assert.equal(row.state,'review');
 await call('/requests/999',undefined,404);
 await call('/requests/999/approve',{version:1,reviewer:'Demo reviewer'},404);
 await call('/requests/'+row.id+'/approve',{version:1},422);
 await call('/requests/'+row.id+'/approve',{version:0,reviewer:'Demo reviewer'},409);
 const done=await call('/requests/'+row.id+'/approve',{version:1,reviewer:'Demo reviewer'},200);assert.equal(done.version,2);
 await call('/requests/'+row.id+'/approve',{version:1,reviewer:'Demo reviewer'},409);
 await call('/requests/'+row.id+'/approve',{version:2,reviewer:'Demo reviewer'},409);
 const saved=await call('/requests/'+row.id,undefined,200);assert.equal(saved.state,'approved');
 console.log(`${passed} HTTP fixture checks passed`);
 } finally {await new Promise(r=>server.close(r));}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.includes('--test'))await test();else createApp().listen(8788,'127.0.0.1',()=>console.log('Local synthetic intake on http://127.0.0.1:8788'));
}

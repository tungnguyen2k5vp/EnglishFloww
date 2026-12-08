import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { localServices } from '../server/local-services.mjs';

async function listen(server) {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return 'http://127.0.0.1:'+server.address().port;
}
let captured;
const testProvider=createServer(async(req,res)=>{
  const chunks=[];
  for await(const chunk of req)chunks.push(chunk);
  captured=JSON.parse(Buffer.concat(chunks));
  res.writeHead(200,{'content-type':'application/x-ndjson'});
  res.write(JSON.stringify({message:{content:'Could you describe '},done:false})+'\n');
  res.end(JSON.stringify({message:{content:'the route?'},done:true})+'\n');
});
const provider=await listen(testProvider);
const enabled=localServices({model:'test-model',ollama:provider});
const disabled=localServices();
try {
  const endpoint=await listen(enabled), unconfigured=await listen(disabled);
  const request={persona:'An',language:'vi',translate:true,level:'A2',scenario:'Travel',messages:[{role:'user',content:'I need directions.'}]};
  const post=(base, value,origin)=>fetch(base+'/api/tutor',{method:'POST',headers:{'content-type':'application/json',...(origin?{origin}:{})},body:JSON.stringify(value)});
  assert.deepEqual(await (await fetch(unconfigured+'/api/capabilities')).json(),{tutor:false,rooms:true});
  assert.equal((await post(unconfigured,request)).status,503);
  assert.equal((await post(endpoint,{...request,messages:[]})).status,400);
  assert.equal((await post(endpoint,request,'https://example.com')).status,403);
  const response=await post(endpoint,request);
  assert.equal(response.status,200);
  const events=(await response.text()).trim().split('\n').map(row=>JSON.parse(row));
  assert.equal(events.filter(e=>e.text).map(e=>e.text).join(''),'Could you describe the route?');
  assert.equal(events.at(-1).done,true);
  assert.equal(captured.model,'test-model');
  assert.equal(captured.messages.at(-1).content,'I need directions.');
  assert.match(captured.messages[0].content,/Vietnamese/);
  console.log('PASS: local capabilities, disabled tutor, request limits, origin check and streamed Ollama adapter contract.');
} finally {
  enabled.close(); disabled.close(); testProvider.close();
}

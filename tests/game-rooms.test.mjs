import assert from 'node:assert/strict';import{createServer}from'node:http';import{createGameRoomHandler}from'../server/game-rooms.mjs';
import{chainCandidates,chainVariants,newChainGame,playChainMove,chooseChainBot,expireChainGame}from'../src/word-chain.ts';
let now=100000;const handle=createGameRoomHandler(()=>now);const server=createServer(async(req,res)=>{if(!await handle(req,res,new URL(req.url,'http://localhost'))){res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
async function call(path,method='GET',data,token){const r=await fetch(base+'/api/rooms'+path,{method,headers:{...(data?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined});return {status:r.status,...await r.json()};}
try{
 assert.deepEqual(chainVariants.map(r=>[r.id,r.target]),[['basic',40],['slow',40],['no-plurals',50],['sprint',50],['highscore',50]]);
 assert.ok(playChainMove({...newChainGame('slow',now),history:['apple']},'elephant',now).error);
 assert.ok(playChainMove({...newChainGame('no-plurals',now),history:['tree']},'eggs',now,['tree','eggs']).error);
 assert.equal(playChainMove(newChainGame('basic',now),'EAR',now).game.scores[0],3);
 assert.equal(expireChainGame(newChainGame('sprint',now),now+10000).reason,'timeout');
 const botGame={...newChainGame('basic',now),history:['apple']};const bank=['ear','east','rabbit','red','tree'];assert.notEqual(chooseChainBot(botGame,'easy',bank),chooseChainBot(botGame,'hard',bank));
 assert.equal((await call('','POST',{ruleId:'bad'})).status,400);
 const a=await call('','POST',{ruleId:'sprint'});assert.equal(a.status,201);assert.match(a.token,/^[a-f0-9]{48}$/);assert.equal(a.players,1);
 assert.equal((await call('/'+a.roomId)).status,401);
 assert.equal((await call('/'+a.roomId+'/move','POST',{word:'ear',version:a.version},a.token)).status,409);
 const b=await call('/'+a.roomId+'/join','POST',{});assert.equal(b.player,1);assert.notEqual(a.token,b.token);
 assert.equal((await call('/'+a.roomId+'/join','POST',{})).status,409);
 assert.equal((await call('/'+a.roomId+'/move','POST',{word:'ear',version:b.version},b.token)).status,409);
 const first=await call('/'+a.roomId+'/move','POST',{word:' EAR ',version:b.version},a.token);assert.equal(first.game.history.at(-1),'ear');assert.equal(first.game.turn,1);
 const resumed=await call('/'+a.roomId,'GET',undefined,b.token);assert.deepEqual(resumed.game,first.game);assert.equal(resumed.token,undefined);
 assert.equal((await call('/'+a.roomId+'/move','POST',{word:'rabbit',version:b.version},b.token)).status,409);
 const second=await call('/'+a.roomId+'/move','POST',{word:'rabbit',version:first.version},b.token);assert.equal(second.game.turn,0);
 assert.equal((await call('/'+a.roomId+'/move','POST',{word:'ear',version:second.version},a.token)).status,422);
 now+=10001;const timed=await call('/'+a.roomId,'GET',undefined,a.token);assert.equal(timed.game.winner,1);assert.equal(timed.game.reason,'timeout');
 now+=21600001;assert.equal((await call('/'+a.roomId,'GET',undefined,a.token)).status,404);
 console.log('PASS: five rules, scoring, bot difficulty, two authenticated clients, authoritative turns/versions, reconnection, repeat rejection, timeout and room expiry.');
}finally{await new Promise(r=>server.close(r));}

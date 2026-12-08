import {randomBytes,timingSafeEqual} from 'node:crypto';
import {newChainGame,playChainMove,expireChainGame,chainVariants} from '../src/word-chain.ts';
const send=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(value));};
async function body(req){if(!String(req.headers['content-type']??'').startsWith('application/json'))throw Object.assign(Error('Cần gửi JSON.'),{status:415});const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>4096)throw Object.assign(Error('Yêu cầu quá lớn.'),{status:413});chunks.push(chunk);}try{const value=JSON.parse(Buffer.concat(chunks).toString());if(!value||typeof value!=='object'||Array.isArray(value))throw Error();return value;}catch{throw Object.assign(Error('JSON không hợp lệ.'),{status:400});}}
const token=()=>randomBytes(24).toString('hex');
const equal=(a,b)=>typeof a==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
/** In-memory local rooms: restarting this service ends its rooms; tokens never enter shared app state. */
export function createGameRoomHandler(clock=Date.now){
 const rooms=new Map();
 const view=(room,player)=>({protocol:1,roomId:room.id,player,players:room.tokens.length,version:room.version,game:room.game,serverNow:clock()});
 return async function handle(req,res,url){
  if(!url.pathname.startsWith('/api/rooms'))return false;
  try{
   const now=clock();for(const[id,r]of rooms)if(now-r.updated>21600000)rooms.delete(id);
   if(url.pathname==='/api/rooms'&&req.method==='POST'){
    if(rooms.size>=200){send(res,503,{error:'Máy chủ đã đủ phòng. Hãy thử lại sau.'});return true;}
    const data=await body(req);if(!chainVariants.some(r=>r.id===data.ruleId)){send(res,400,{error:'Luật chơi không hợp lệ.'});return true;}
    const id=randomBytes(6).toString('hex'),playerToken=token();const room={id,tokens:[playerToken],game:newChainGame(data.ruleId,now),version:0,updated:now};rooms.set(id,room);send(res,201,{...view(room,0),token:playerToken});return true;
   }
   const match=url.pathname.match(/^\/api\/rooms\/([a-f0-9]{12})(?:\/(join|move|leave))?$/);
   const room=match&&rooms.get(match[1]);if(!room){send(res,404,{error:'Phòng không tồn tại hoặc đã hết hạn.'});return true;}
   const action=match[2];
   if(action==='join'&&req.method==='POST'){
    await body(req);if(room.tokens.length!==1||room.game.status!=='active'){send(res,409,{error:'Phòng đã đủ hai người hoặc đã kết thúc.'});return true;}
    const playerToken=token();room.tokens.push(playerToken);room.game=newChainGame(room.game.ruleId,now);room.updated=now;room.version++;send(res,200,{...view(room,1),token:playerToken});return true;
   }
   const credential=String(req.headers.authorization??'').replace(/^Bearer /,'');const player=room.tokens.findIndex(t=>equal(credential,t));
   if(player<0){send(res,401,{error:'Thiếu quyền truy cập phòng. Dùng phiên đã tạo hoặc tham gia phòng.'});return true;}
   if(room.tokens.length===2){const expired=expireChainGame(room.game,now);if(expired!==room.game){room.game=expired;room.version++;}}
   if(!action&&req.method==='GET'){send(res,200,view(room,player));return true;}
   if(action==='move'&&req.method==='POST'){
    const data=await body(req);if(room.tokens.length!==2){send(res,409,{error:'Đang đợi người thứ hai.'});return true;}
    if(room.game.status!=='active'){send(res,409,{error:'Ván đã kết thúc.',...view(room,player)});return true;}
    if(room.game.turn!==player){send(res,409,{error:'Chưa đến lượt của bạn.',...view(room,player)});return true;}
    if(!Number.isInteger(data.version)||data.version!==room.version){send(res,409,{error:'Trạng thái đã thay đổi. Hãy cập nhật phòng.',...view(room,player)});return true;}
    if(typeof data.word!=='string'||data.word.length>30){send(res,400,{error:'Từ không hợp lệ.'});return true;}
    const result=playChainMove(room.game,data.word,now);if(result.error){send(res,422,{error:result.error,...view(room,player)});return true;}
    room.game=result.game;room.version++;room.updated=now;send(res,200,view(room,player));return true;
   }
   if(action==='leave'&&req.method==='POST'){
    await body(req);if(room.game.status==='active'){room.game={...room.game,status:'finished',winner:player===0?1:0,reason:'quit'};room.version++;room.updated=now;}send(res,200,view(room,player));return true;
   }
   send(res,405,{error:'Phương thức không được hỗ trợ.'});return true;
  }catch(error){send(res,error.status??400,{error:error.status?error.message:'Không xử lý được yêu cầu phòng.'});return true;}
 };
}
export const handleGameRequest=createGameRoomHandler();

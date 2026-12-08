// ponytail: a small offline word bank; add a licensed dictionary for open-ended play.
export const chainWords = ("apple ant art air animal arm ask answer age airport bag ball banana bank bed bee bird book box boy bread bridge bus baby beach blue boat bottle brother cake camera car card cat chair change child city class clock cloud coffee cold color come cook country cup dance day desk dog door dream drink duck ear earth east eat egg eight elephant end energy enjoy evening eye face family fan farm fast father feel find fire fish floor flower fly food foot forest four friend frog fruit fun game garden girl give glass go gold good grape grass green ground grow hair hand happy hat head hear heart help here hill home honey horse hot house ice idea island jacket jar job juice jump keep key kind king kite kitchen lake lamp land last late leaf learn left leg lemon letter life light like line lion listen little live long look love lunch make man map market milk mind minute money monkey month moon morning mother mountain mouse mouth move music name nature near need nest net new news nice night nine nose note ocean office old one open orange owl page paint paper park part party pen pencil people person phone photo piano pig place plane plant plate play point pool potato price question queen quick quiet rabbit rain read red rice ride right ring river road rock room rose run sad salt same sand school sea seat second seed see seven shape sheep shoe shop short show sing sister sit six sky sleep small smile snow soap sock song sound south space speak spoon spring star start stay step stone stop story street strong student study summer sun sweet table take talk tea teach team ten test thank thing think three tiger time today tomato top town train tree trip try turn two under unit use usual valley vegetable very video village voice walk wall want warm water watch wave way week well west whale white wind window winter wish woman wood word work world write year yellow yes young zebra zero").split(" ");

export function chainTurn(history: string[], input: string, bank = chainWords, withBot = true): { history: string[]; error?: string; won?: boolean } {
  const word = input.trim().toLowerCase();
  const previous = history.at(-1);
  if (!/^[a-z]{2,30}$/.test(word) || !bank.includes(word)) return { history, error: "Từ chưa có trong bộ từ ngoại tuyến. Hãy chọn từ khác hoặc dùng gợi ý." };
  if (history.includes(word)) return { history, error: "Từ này đã được dùng." };
  if (previous && word[0] !== previous.at(-1)) return { history, error: `Từ phải bắt đầu bằng chữ ${previous.at(-1)!.toUpperCase()}.` };
  const next = [...history, word];
  const reply = bank.find(w => w[0] === word.at(-1) && !next.includes(w));
  if (!withBot) return { history: next, won: !reply };
  return reply ? { history: [...next, reply] } : { history: next, won: true };
}

export const chainVariants = [
  {id:'basic',name:'Cơ bản',target:40,seconds:30,maxLength:30,noEndingS:false},
  {id:'slow',name:'Bắt đầu chậm rãi',target:40,seconds:45,maxLength:6,noEndingS:false},
  {id:'no-plurals',name:'Nói không với số nhiều',target:50,seconds:30,maxLength:30,noEndingS:true},
  {id:'sprint',name:'Chạy nước rút',target:50,seconds:10,maxLength:30,noEndingS:false},
  {id:'highscore',name:'Cao điểm',target:50,seconds:20,maxLength:30,noEndingS:false},
] as const;
export type ChainVariantId=typeof chainVariants[number]['id'];
export type ChainDifficulty='easy'|'medium'|'hard';
export type ChainGame={ruleId:ChainVariantId;history:string[];scores:[number,number];turn:0|1;deadline:number;status:'active'|'finished';winner:0|1|null;reason?:'target'|'timeout'|'blocked'|'quit'};
export const chainRule=(id:string)=>chainVariants.find(r=>r.id===id)??chainVariants[0];
export function chainCandidates(game:ChainGame,bank:readonly string[]=chainWords){const rule=chainRule(game.ruleId);return bank.filter(w=>w[0]===game.history.at(-1)?.at(-1)&&!game.history.includes(w)&&w.length<=rule.maxLength&&(!rule.noEndingS||!w.endsWith('s')));}
export function newChainGame(ruleId:ChainVariantId='basic',now=Date.now()):ChainGame{return {ruleId,history:['apple'],scores:[0,0],turn:0,deadline:now+chainRule(ruleId).seconds*1000,status:'active',winner:null};}
export function expireChainGame(game:ChainGame,now=Date.now()):ChainGame{return game.status==='active'&&now>=game.deadline?{...game,status:'finished',winner:game.turn===0?1:0,reason:'timeout'}:game;}
export function playChainMove(game:ChainGame,input:string,now=Date.now(),bank:readonly string[]=chainWords):{game:ChainGame;error?:string}{
  const current=expireChainGame(game,now);if(current.status!=='active')return {game:current,error:'Ván đã kết thúc.'};
  const word=input.trim().toLowerCase(),rule=chainRule(current.ruleId);
  if(!/^[a-z]{2,30}$/.test(word)||!bank.includes(word))return {game:current,error:'Từ chưa có trong bộ từ ngoại tuyến.'};
  if(current.history.includes(word))return {game:current,error:'Từ này đã được dùng.'};
  if(word.length>rule.maxLength)return {game:current,error:`Chế độ này chỉ nhận từ tối đa ${rule.maxLength} chữ cái.`};
  if(rule.noEndingS&&word.endsWith('s'))return {game:current,error:'Chế độ này không nhận từ kết thúc bằng S.'};
  if(word[0]!==current.history.at(-1)!.at(-1))return {game:current,error:`Từ phải bắt đầu bằng ${current.history.at(-1)!.at(-1)!.toUpperCase()}.`};
  // ponytail: EnglishFlow awards one point per letter; change this rule only with a versioned room protocol.
  const scores:[number,number]=[...current.scores];scores[current.turn]+=word.length;
  const next:ChainGame={...current,history:[...current.history,word],scores,turn:current.turn===0?1:0,deadline:now+rule.seconds*1000};
  if(scores[current.turn]>=rule.target)return {game:{...next,status:'finished',winner:current.turn,reason:'target'}};
  if(!chainCandidates(next,bank).length)return {game:{...next,status:'finished',winner:current.turn,reason:'blocked'}};
  return {game:next};
}
export function chooseChainBot(game:ChainGame,difficulty:ChainDifficulty,bank:readonly string[]=chainWords){
  const candidates=chainCandidates(game,bank).map(word=>({word,replies:chainCandidates({...game,history:[...game.history,word]},bank).length}));
  candidates.sort((a,b)=>a.replies-b.replies||a.word.localeCompare(b.word));
  return difficulty==='hard'?candidates[0]?.word:difficulty==='easy'?candidates.at(-1)?.word:candidates[Math.floor(candidates.length/2)]?.word;
}

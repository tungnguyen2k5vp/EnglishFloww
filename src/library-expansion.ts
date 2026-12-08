import vocabulary from '../public/content/vocabulary-expansion.json' with {type:'json'};
import type {Word, Level, Question} from './model.ts';

export const expansionWords=vocabulary.words as Word[];
/** Additional memberships only: callers keep the published pack and every existing ID. */
export const expansionPackWordIds=vocabulary.packWordIds as Record<string,string[]>;
export type StoryKind='bilingual'|'mixed'|'news';
export type LibraryStory={
  id:string;contentType:StoryKind;title:string;titleVi:string;topic:string;level:Level;levelSource:string;
  tags:string[];createdAt:string;publishedAt:string;updatedAt:string;minutes:number;
  paragraphs:{en:string;vi:string}[];targetSenseIds:string[];
  targets?:{term:string;meaning:string;senseId:string}[];
  questions:(Question&{id:string;tokens?:string[]})[];
  provenance:{author:string;license:string;licenseUrl:string;sourceUrl:string;review:string;reviewNote:string;version:number};
  provider?:string;sourceUrl?:string;retrievedAt?:string|null;rightsMode?:string;
  sourceCheck?:{status:string;checkedAt:string;error?:string;sha256?:string};
};
export type LibraryExpansion={version:number;stories:LibraryStory[];mixed:LibraryStory[];news:LibraryStory[]};
let pending:Promise<LibraryExpansion>|undefined;
export function loadLibraryExpansion(){
  return pending??=(fetch('/content/library-expansion.json',{signal:AbortSignal.timeout(15000)}).then(async response=>{
    if(!response.ok)throw Error('Library request failed');
    const data=await response.json() as LibraryExpansion;
    if(data.version!==1||![data.stories,data.mixed,data.news].every(Array.isArray))throw Error('Invalid library format');
    return data;
  }).catch(error=>{pending=undefined;throw error;}));
}
export function storyItems(data:LibraryExpansion,kind:StoryKind){return kind==='bilingual'?data.stories:data[kind];}
export function orderIsCorrect(tokens:string[],answer:string){return tokens.join(' ').replace(/[.!?]+$/,'').trim()===answer.replace(/[.!?]+$/,'').trim();}

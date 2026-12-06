import catalog from "../public/content/learning-catalog.json" with { type: "json" };
import photos from "../public/content/photo-manifest.json" with { type: "json" };
import audio from "../public/content/audio-manifest.json" with {type:"json"};
import type { Article, Collection, GrammarLesson, MediaLesson, Word } from "./model.ts";

export const curatedWords = catalog.words as Word[];
export const curatedPacks = catalog.packs as Collection[];
export const curatedArticles = catalog.articles as Article[];
export const curatedMedia = catalog.media as MediaLesson[];
export const curatedGrammar = catalog.grammar as GrammarLesson[];
export type ContentCredit={id:string;title:string;author:string;provider:string;url:string;license:string;licenseUrl:string;changes:string;retrieved:string;translationLicense?:string;translationUrl?:string};
export const curatedCredits=(catalog as {credits?:ContentCredit[]}).credits??[];
export type PhotoAsset = { id:string; path:string; width:number; height:number; sha256:string; bytes:number; creator:string; license:string; licenseUrl:string; sourcePage:string; changes:string; review: {kind:string;note:string} };
export const photoAssets = new Map((photos.assets as PhotoAsset[]).map(a => [a.id,a]));
export type AudioAsset={id:string;path:string;sha256:string;bytes:number;creator:string;license:string;licenseUrl:string;sourcePage:string;changes:string;retrievedAt:string;kind:string;title?:string;provider?:string;textSource?:string;translationLicense?:string};
export const audioAssets = new Map((audio.assets as AudioAsset[]).map(a=>[a.id,a]));

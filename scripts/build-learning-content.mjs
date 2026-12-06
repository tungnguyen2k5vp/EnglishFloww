import { readFile, writeFile } from 'node:fs/promises';
import { buildGrammar } from './grammar-content.mjs';
import { validateGrammar } from './check-grammar-content.mjs';
const path='public/content/learning-catalog.json',catalog=JSON.parse(await readFile(path,'utf8'));
catalog.grammar=buildGrammar();
validateGrammar(catalog.grammar);
await writeFile(path,JSON.stringify(catalog,null,2)+'\n');
console.log('Built',catalog.grammar.length,'grammar lessons and',catalog.grammar.reduce((n,l)=>n+l.questions.length,0),'explained questions.');

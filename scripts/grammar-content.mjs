import baseline from '../content/source/grammar-baseline.json' with { type: 'json' };
import { banks, additions } from '../content/source/grammar-expansion.mjs';
import { bilingual, contrasts } from '../content/source/grammar-teaching.mjs';
import { createHash } from 'node:crypto';

const editorial = { version: 1, author: 'EnglishFlow (AI-assisted authoring)', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', review: 'editorial' };
const shuffled = (options,key) => [...options].map(option=>({option,rank:createHash('sha256').update(key+'\0'+option).digest('hex')})).sort((a,b)=>a.rank.localeCompare(b.rank)).map(item=>item.option);
const parse = sentence => {
  const match = sentence.match(/\[([^/\]]+)\/([^\]]+)\]/);
  if (!match || sentence.match(/\[/g).length !== 1) throw Error('Invalid grammar source: ' + sentence);
  return { prompt: sentence.replace(match[0], '___'), correct: sentence.replace(match[0], match[1]), incorrect: sentence.replace(match[0], match[2]), answer: match[1], distractor: match[2] };
};

export function buildGrammar() {
  const added = additions.map(([id,title,level,formula,explanation,example1,example2,prerequisite,bank]) => ({ id,title,category:'Ngữ pháp mở rộng',level,formula,explanation,examples:[example1,example2],questions:[],prerequisite,bank }));
  return [...baseline,...added].map(original => {
    const { bank, prerequisite, ...lesson } = original;
    const source = bank ?? banks[lesson.id];
    const comparison = contrasts[lesson.id]?.[1] ?? `${lesson.explanation} Hãy đối chiếu cấu trúc ${lesson.formula} với các cách dùng trong bài tiên quyết trước khi chọn đáp án.`;
    const prerequisites = lesson.id === 'nouns' ? [] : [prerequisite ?? contrasts[lesson.id]?.[0]].filter(Boolean);
    const cases = source?.split('|').map(parse);
    const questions = cases ? cases.map((item,index) => ({
      id:`${lesson.id}-practice-${index+1}`,lessonId:lesson.id,type:'choice',prompt:item.prompt,
      answer:item.answer,acceptedAnswers:[item.answer],
      options:shuffled([item.answer,item.distractor],`${lesson.id}-practice-${index+1}\0${item.prompt}`),
      explanation:`Dùng “${item.answer}”: ${item.correct} Không dùng “${item.distractor}” trong cấu trúc này. ${lesson.explanation}`,
    })) : lesson.questions.map((q,index)=>({...q,id:`${lesson.id}-practice-${index+1}`,lessonId:lesson.id,type:'choice',acceptedAnswers:[q.answer],options:shuffled(q.options,`${lesson.id}-practice-${index+1}\0${q.prompt}`)}));
    // Retry a lesson salt only when chance produces a constant or alternating answer run.
    for(let salt=1;questions.every((q,index)=>q.options.indexOf(q.answer)===questions[index%2].options.indexOf(questions[index%2].answer));salt++) {
      if(salt>100) throw Error('Cannot distribute grammar answers: '+lesson.id);
      for(const q of questions) q.options=shuffled(q.options,`${q.id}\0${q.prompt}\0${salt}`);
    }
    return {...lesson,examples:bilingual[lesson.id] ?? lesson.examples,prerequisites,comparison,editorial,questions,
      commonErrors:cases ? cases.slice(0,2).map(error=>({incorrect:error.incorrect,correct:error.correct,why:`${comparison} ${lesson.explanation}`})):lesson.commonErrors,
    };
  });
}

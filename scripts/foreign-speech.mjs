// Node-only catalogue of the public speech controls in the foreign bank.
// Use the same source rows and generated tutorials as the browser. No user text.
import {foreignSpeech} from '../modules/foreignSpeech.js';
import {readFileSync} from 'node:fs';
import {publicQuestions} from '../modules/access.js';
import {workbookQuestions} from '../modules/workbook.js';
import {attachTutorials} from '../modules/tutorials.js';

const read = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url),'utf8'));
const bank = read('foreign');
const lessons = ['01','11','21'].flatMap(part => read('workbook/' + part));
bank.questions.push(...workbookQuestions(lessons));
const primary = publicQuestions(bank).map(q => ({kind:'full',...q,market:'foreign'}));
const sources = new Map(bank.sources.map(s => [s.id,s]));
const guides = Object.fromEntries(read('guides/index').map(part => [part,read('guides/' + part)]));
attachTutorials(primary,'foreign',guides,sources,bank.contentNoticeZh);

process.stdout.write(JSON.stringify([...foreignSpeech(primary)]));

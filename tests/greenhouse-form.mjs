// Local fixtures only. Never call an employer or post a real application.
import assert from 'node:assert/strict';
import {greenhouseForm,greenhouseAnswers} from '../modules/greenhouseForm.js';

const field=(name,type='input_text',values=[])=>({type,name,values});
const q=(name,required=true,type='input_text')=>({label:name,description:null,required,fields:[field(name,type)]});
const answers=[{value:1,label:'Yes'},{value:0,label:'No'}];
const form={
  id:101,title:'Data Analyst &amp; BI',company_name:'ABC',internal_job_id:22,
  data_compliance:[{type:'gdpr',requires_consent:false,requires_processing_consent:false,
    requires_retention_consent:false,retention_period:null,demographic_data_consent_applies:false}],
  location_questions:[],compliance:[],demographic_questions:null,application_deadline:null,
  questions:[
    q('first_name'),q('last_name'),q('preferred_name',false),q('email'),q('phone',false),
    {...q('resume'),fields:[field('resume','input_file'),field('resume_text','textarea')]},
    {...q('cover_letter',false),fields:[field('cover_letter','input_file'),field('cover_letter_text','textarea')]},
    {label:'Can you travel?',description:'<p>Up to 10%.</p><p>China&nbsp;&amp; Europe.</p>',required:true,
      fields:[field('question_123','multi_value_single_select',answers)]},
    {label:'Areas of interest',required:true,fields:[field('question_124[]','multi_value_multi_select',
      [{value:'42',label:'Analytics'},{value:38844204810,label:'Product'}])]},
    q('question_125',false,'textarea'),q('question_126',false),
  ]
};
const original=JSON.stringify(form);
const parsed=greenhouseForm(form);
assert.equal(JSON.stringify(form),original);
assert.equal(parsed.title,'Data Analyst & BI');
assert.equal(parsed.id,'101');
assert.equal(parsed.company,'ABC');
assert(!parsed.extra&&!parsed.blocked);
assert.deepEqual(parsed.questions.map(q=>q.type),
  ['text','text','text','email','tel','resume','textarea','single','multi','textarea','text']);
assert.equal(parsed.questions[6].name,'cover_letter_text');
assert.equal(parsed.questions[7].description,'Up to 10%.\nChina & Europe.');
assert.equal(parsed.questions[7].options[1].value,'0');
assert.equal(parsed.questions[8].name,'question_124');
const base={first_name:'Example',last_name:'Person',email:'sample@example.org',
  question_123:'0',question_124:['38844204810','42']};
const payload=greenhouseAnswers(parsed,{...base,phone:'+1 (555) 555-5544',
  question_125:'Line 1\nLine 2',question_126:'  ',preferred_name:'  Em ',cover_letter_text:'Sample letter'});
assert.deepEqual(payload,{...base,question_123:0,question_124:[38844204810,42],
  phone:'+1 (555) 555-5544',question_125:'Line 1\nLine 2',preferred_name:'Em',cover_letter_text:'Sample letter'});
assert.equal(greenhouseAnswers(parsed,{...base,question_123:0}).question_123,0);
assert.deepEqual(base.question_124,['38844204810','42']);

function reject(changes){
  assert.throws(()=>greenhouseAnswers(parsed,{...base,...changes}),/Invalid application answers/);
}
for(const name of ['first_name','last_name','email','question_123','question_124']){
  for(const invalid of [null,{},undefined,'','   ',[]])reject({[name]:invalid});
}
reject({first_name:'X'.repeat(256)});
reject({last_name:'https://example.org'});
for(const wrong of ['00','yes',false,'42',1.5,99,'0.0',[1]])reject({question_123:wrong});
for(const wrong of ['42',42,['42','42'],[42,'42'],['1'],['42',null],['42','43']])reject({question_124:wrong});
for(const wrong of ['hi','test@','test@example','a@b@c.com','line\nbreak@site.org'])reject({email:wrong});
for(const wrong of ['22','no-phone','5551234\r\nbasic','1'.repeat(61)])reject({phone:wrong});
reject({last_name:'Name\u0000foo'});
reject({question_125:'x'.repeat(16001)});
reject({question_126:'x'.repeat(1001)});
for(const key of ['__proto__','constructor','prototype','resume','resume_text','resume_url',
  'resume_content','resume_content_filename','cover_letter','question_124[]','question_999',
  'mapped_url_token','applicant_ip','data_compliance','id','first_name[]'])reject({[key]:'untrusted'});
for(const v of [null,'',[],false])assert.throws(()=>greenhouseAnswers(parsed,v));

function blocked(changes,extra=false){
  const view=greenhouseForm({...form,...changes});
  assert.equal(view.blocked,true);
  if(extra)assert.equal(view.extra,true);
  assert.throws(()=>greenhouseAnswers(view,base));
}
for(const key of ['location_questions','compliance','demographic_questions','education','employment','question_groups'])
  blocked({[key]:[{label:'Other question'}]},true);
for(const key of ['requires_consent','requires_processing_consent','requires_retention_consent','demographic_data_consent_applies'])
  blocked({data_compliance:[{type:'gdpr',[key]:true}]},true);
blocked({data_compliance:[{type:'unknown'}]},true);
for(const entry of [
  q('question_555',false,'input_file'),q('applicant_ip'),q('email'),q('constructor'),q('resume_content'),
  {...q('question_444'),label:'I agree to the candidate privacy policy'},
  {...q('question_444'),label:'Please read',description:'<a href="https://example.org">Terms</a>'},
  {...q('question_444'),fields:[field('question_444','multi_value_single_select',[])]},
  {...q('question_444'),fields:[field('question_444','multi_value_single_select',[...answers,answers[0]])]},
  {...q('question_444'),fields:[field('question_444','multi_value_single_select',[{value:'x',label:'Choice'}])]},
  {...q('question_444'),fields:[field('question_444'),field('question_777')]},
  {...q('question_444'),required:'no'},
])blocked({questions:[...form.questions,entry]},true);
for(const changes of [{closed:true},{expired:true},{published:false},{active:false},{internal_job_id:null},
  {application_deadline:'2020-01-01T09:00:00Z'},{application_deadline:'not a date'},
  {include_ai_disclaimer:true},{ai_disclaimer:'AI terms'},{ai_opt_out_request_url:'https://example.org/optout'},
  {questions:form.questions.filter(q=>q.label!=='resume')},
  {questions:form.questions.filter(q=>q.label!=='first_name')},
])blocked(changes);
for(const changes of [{id:0},{id:'invalid'},{id:1.5},{id:1e20},{title:' '},{questions:[]},{questions:null}])
  assert.throws(()=>greenhouseForm({...form,...changes}));
console.log('Greenhouse local fixtures passed: text, attachment alternatives, option IDs including zero, exclusions and consent gates.');

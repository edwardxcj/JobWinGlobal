// Build and browser enumerate the same public text in the same order. Only
// 16-character audio IDs need to travel with the bank, never a second copy
// of all the questions and answers.
export function foreignSpeech(primary){
  const clips = new Map();
  function add(text, voice='af_heart'){
    if(typeof text !== 'string' || !text.trim())throw Error('Missing speech text for ' + voice);
    if(clips.has(text) && clips.get(text)!==voice)throw Error('Ambiguous voice for ' + text);
    clips.set(text,voice);
  }
  for(const q of primary)add(q.questionEn);
  for(const q of primary)add(q.sampleAnswerEn,'am_michael');
  for(const q of primary){
    const lesson = q.lesson || q.tutorial;
    const follows = lesson.follows || [lesson.follow];
    // In practice the prompt comes from the parent row. In the guide it comes
    // from the lesson. Keep their order and corresponding audio identical.
    if(lesson.en !== q.questionEn || lesson.sampleEn !== q.sampleAnswerEn ||
      follows.length !== q.followUpsZh.length || follows.length !== q.followUpsEn.length ||
      follows.some(([prompt],i) => prompt !== q.followUpsEn[i])){
      throw Error('Practice and guide speech differ for ' + q.id);
    }
    for(const [prompt,,answer] of follows){
      add(prompt);
      add(answer,'am_michael');
    }
  }
  for(const q of primary){
    for(const [prompt] of (q.lesson || q.tutorial).variants)add(prompt);
    if(q.shortAnswerEn){
      add(q.shortAnswerEn,'am_michael');
      add(q.advancedAnswerEn,'am_michael');
    }
  }
  return clips;
}

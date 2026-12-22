// Keep diagnostics free of item text, positions and keys.
export function validateForms(forms, blueprint, draft) {
  const fail = message => { throw new Error(message); };
  const codes = new Set(blueprint.modules.flatMap(m => m.lessons.map(l => l.code)));
  const normalized = text => {
    if (typeof text !== 'string') fail('Missing translation');
    const value = text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
    if (!value) fail('Empty translation');
    return value;
  };
  const seen = new Set(draft.questions.flatMap(q => Object.values(q.prompt).map(normalized)));
  for (const phase of ['pretest','posttest']) {
    const items = forms[phase];
    if (!Array.isArray(items) || items.length !== 24) fail('Expected 24 items per form');
    const used = new Set();
    for (const [i,q] of items.entries()) {
      if (!codes.has(q.lesson) || used.has(q.lesson) || q.lesson !== forms.pretest[i].lesson ||
          Number(q.lesson.split('.')[1]) !== 1 + Math.floor(i/2)) fail('Incorrect lesson pairing');
      used.add(q.lesson);
      if (![0,1,2].includes(q.correct_option_index) || !Array.isArray(q.options) || q.options.length !== 3)
        fail('Invalid choices or key');
      for (const lang of ['en','fil']) {
        const prompt = normalized(q.prompt[lang]);
        if (seen.has(prompt)) fail('Repeated or public prompt');
        seen.add(prompt);
        if (new Set(q.options.map(o => normalized(o[lang]))).size !== 3) fail('Repeated choice');
      }
    }
    // Flag any simple length or fixed-position strategy that can reach the proposed pass mark.
    for (const lang of ['en','fil']) {
      for (const strategy of ['shortest','longest',0,1,2]) {
        const matches = items.filter(q => {
          const lengths = q.options.map(o => Array.from(o[lang].trim()).length);
          const choice = strategy === 'shortest' ? lengths.indexOf(Math.min(...lengths))
            : strategy === 'longest' ? lengths.indexOf(Math.max(...lengths)) : strategy;
          return choice === q.correct_option_index;
        });
        if (matches.length * 100 >= draft.passing_percent * items.length) fail('Guessing shortcut');
      }
    }
  }
}

// IDs have to agree across both language sheets and the key before pairing rows.
export function readForms(workbook) {
  const key = workbook.getWorksheet('Reviewer key');
  if (key.rowCount !== 51) throw new Error('Unexpected key length');
  const form = (letter, offset) => {
    const en = workbook.getWorksheet(letter+' English');
    const fil = workbook.getWorksheet(letter+' Filipino');
    if (en.rowCount !== 27 || fil.rowCount !== 27) throw new Error('Unexpected form length');
    return Array.from({length:24}, (_,i) => {
      const a = en.getRow(i+4), b = fil.getRow(i+4), k = key.getRow(i+4+offset);
      const id = letter+String(i+1).padStart(2,'0');
      if ([a,b,k].some(row => row.getCell(1).value !== id)) throw new Error('Misaligned rows');
      const pair = col => ({en:a.getCell(col).value,fil:b.getCell(col).value});
      return {lesson:k.getCell(3).value, prompt:pair(2), options:[3,4,5].map(pair),
        correct_option_index:['A','B','C'].indexOf(k.getCell(2).value)};
    });
  };
  return {pretest:form('A',0),posttest:form('B',24)};
}

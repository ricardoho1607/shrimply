require('../scripts/register-typescript.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const {parseOrsonMessageBlocks}=require('./messageBlocks.ts');

test('tables keep plain values, missing values, dates and surrounding explanation',()=>{
  const blocks=parseOrsonMessageBlocks('Latest saved readings:\n\n| Pond | pH | Feed |\n| --- | ---: | --- |\n| A1 | 7.85 (2026-10-14) | 0 kg |\n| A2 | Unknown | Not recorded |\n\nCheck A2.');
  const table=blocks.find(b=>b.type==='table');
  assert.deepEqual(table.headers,['Pond','pH','Feed']);
  assert.deepEqual(table.rows,[['A1','7.85 (2026-10-14)','0 kg'],['A2','Unknown','Not recorded']]);
  assert.match(blocks[0].text,/Latest saved readings/);assert.match(blocks.at(-1).text,/Check A2/);
});
test('partial streamed tables remain text until a complete header and data row arrive',()=>{
  for(const text of ['| Pond | pH |','| Pond | pH |\n| --- | --- |','| Pond | pH |\n| --- | --- |\n| A1']) assert.deepEqual(parseOrsonMessageBlocks(text),[{type:'text',text}]);
  assert.equal(parseOrsonMessageBlocks('| Pond | pH |\n| --- | --- |\n| A1 | 7.8 |')[0].type,'table');
});
test('escaped pipes and HTML-looking cell values are text data',()=>{
  const table=parseOrsonMessageBlocks('| Pond | Note |\n| --- | --- |\n| A\\|1 | <script>alert(1)</script> |')[0];
  assert.deepEqual(table.rows,[['A|1','<script>alert(1)</script>']]);
});
test('ordinary pipe text and fenced examples are not treated as tables',()=>{
  for(const text of ['A | B\nnot a separator\n1 | 2','```\n| A | B |\n| --- | --- |\n| 1 | 2 |\n```']) assert.deepEqual(parseOrsonMessageBlocks(text),[{type:'text',text}]);
});

test('headings, bullet points and notes render as separate blocks', () => {
  const blocks = parseOrsonMessageBlocks('## Ringkasan\n\n* pH 7,8\n* DO belum tercatat\n\n> Data 12 November.');
  assert.deepEqual(blocks, [
    { type: 'heading', text: 'Ringkasan' },
    { type: 'list', ordered: false, start: 1, items: ['pH 7,8', 'DO belum tercatat'] },
    { type: 'quote', text: 'Data 12 November.' },
  ]);
});

test('consecutive labeled trends share one block, preserving the original numbers, labels and advice', () => {
  const result = parseOrsonMessageBlocks(
    'Pond A1:\n- Daily Feed: 32 kg/day → 38 kg/day (+18.8%)\n- Morning DO: 5.8 mg/L → 5.2 mg/L (-10.3%)\n- Check the tray.\n- pH: 7.5 → 7.50\n\nKeep monitoring.'
  );
  assert.deepEqual(result, [
    {type:'text', text:'Pond A1:'},
    {type:'trends', items:[
      {label:'Daily Feed', before:'32', after:'38', unit:'kg/day', change:'+18.8%', direction:'up'},
      {label:'Morning DO', before:'5.8', after:'5.2', unit:'mg/L', change:'-10.3%', direction:'down'},
    ]},
    {type:'list', ordered:false, start:1, items:['Check the tray.']},
    {type:'trends', items:[{label:'pH', before:'7.5', after:'7.50', unit:'', direction:'steady'}]},
    {type:'text', text:'\nKeep monitoring.'},
  ]);
});

test('trend comparisons respect decimal commas, local labels, a common unit and neutral changes', () => {
  const result = parseOrsonMessageBlocks(
    'DO pagi: 5,8 → 5,2 mg/L (−10,3%)\nPakan harian: 32 kg/hari -> 38 kg/hari (+18,75%)\n酸素：5 mg/L → 5 mg/L (0%)\nออกซิเจน: 0 → 1 mg/L'
  );
  assert.deepEqual(result[0].items.map(item => [item.label, item.before, item.change, item.direction]), [
    ['DO pagi', '5,8', '−10,3%', 'down'], ['Pakan harian', '32', '+18,75%', 'up'],
    ['酸素', '5', '0%', 'steady'], ['ออกซิเจน', '0', undefined, 'up'],
  ]);
});

test('ambiguous readings, mismatched units and inconsistent deltas are never promoted', () => {
  for (const line of [
    'DO: 5 →', '32 kg → 38 kg', 'Check: 32 → 38', 'Feed: 32 kg → 38', 'Feed: 2 kg → 3200 g',
    'DO: 5.8 mg/L → 5,2 mg/L', 'DO: 5.8 mg/L → 5.2 mg/L (+10.3%)', 'Feed: 32 kg → 38 kg (+17%)',
    'Feed: 32 kg → 38 kg (+18.7%)', 'DO (mg/L): 5 kg → 4 kg', 'pH: 7 kg → 8 kg',
    'Feed: 32 kg → 38 kg (18.8%)', 'Feed: 0 kg → 1 kg (+100%)', 'Feed: 1,000 kg → 1,500 kg',
    'DO: 5 mg/L → 5 mg/L (+1%)', 'DO: 5 → 6 mg/L (+20', 'DO: 5 → 6 mg/L, if confirmed',
    'Feed: 32 → 38 → 42 kg', 'Feed: 1 kg → 2 kg <b>excellent</b>', 'Note: 1 foo → 2 foo',
    'Feed: 1 kg → 2 kg (+100%) or 3 kg', 'Feed: 5 → 7 kg (−40%)', 'Feed: -10 → -5 kg',
  ]) assert.deepEqual(parseOrsonMessageBlocks(line), [{type:'text', text:line}], line);
});

test('comparisons embedded in Markdown examples and unfinished replies stay in context', () => {
  const line = 'Feed: 32 → 38 kg/day';
  for (const text of ['> ' + line, '# ' + line, '1. ' + line, '~~~\n' + line + '\n~~~', '\x60\x60\x60\n- ' + line + '\n\x60\x60\x60',
    '| Pond | Note |\n| --- | --- |\n| A1 | ' + line + ' |']) {
    assert.ok(!parseOrsonMessageBlocks(text).some(block => block.type === 'trends'), text);
  }
  assert.deepEqual(parseOrsonMessageBlocks('- ' + line, {showTrends:false}), [{type:'list',ordered:false,start:1,items:[line]}]);
});

test('parses trailing Sources / Sumber URL lists into compact sources blocks with shrimplytech.com first and 1-2 other sources', () => {
  const blocks = parseOrsonMessageBlocks(
    'Keep pre-dawn DO above 5 mg/L.\n\nSources:\n- FAO Aquaculture Guide: https://www.fao.org/4/AC210E/AC210E09.htm\n- Shrimp Water Guide: https://www.shrimplytech.com/resources/vannamei-water-quality-parameters\n- Extension Note: https://extension.example.edu/shrimp\n- Extra Source: https://other.example.org/extra\n- FAO Aquaculture Guide: https://www.fao.org/4/AC210E/AC210E09.htm'
  );
  assert.deepEqual(blocks, [
    { type: 'text', text: 'Keep pre-dawn DO above 5 mg/L.\n' },
    {
      type: 'sources',
      items: [
        { title: 'Shrimp Water Guide', url: 'https://www.shrimplytech.com/resources/vannamei-water-quality-parameters', host: 'shrimplytech.com' },
        { title: 'FAO Aquaculture Guide', url: 'https://www.fao.org/4/AC210E/AC210E09.htm', host: 'fao.org' },
        { title: 'Extension Note', url: 'https://extension.example.edu/shrimp', host: 'extension.example.edu' },
      ],
    },
  ]);
});

test('strips internal bracket source IDs from reply text and turns shrimply guides into clean website pills', () => {
  const blocks = parseOrsonMessageBlocks(
    'Target DO ideal di atas 5 mg/L [shrimply-vannamei-water-quality-v1, fao-srac-anchor].\n1. Tingkatkan aerasi [shrimply-vannamei-water-quality-v1].'
  );
  assert.deepEqual(blocks, [
    { type: 'text', text: 'Target DO ideal di atas 5 mg/L.' },
    { type: 'list', ordered: true, start: 1, items: ['Tingkatkan aerasi.'] },
    {
      type: 'sources',
      items: [
        {
          title: 'shrimplytech.com',
          url: 'https://www.shrimplytech.com/resources/vannamei-water-quality-parameters',
          host: 'shrimplytech.com',
        },
      ],
    },
  ]);
});

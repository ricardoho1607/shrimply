'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { generateGeminiModelResponse } = require('./geminiModelApi');

test('Gemini keeps web evidence and tool context when a farm lookup takes another streaming round', async () => {
  const tool = { name: 'read_sample', parameters: { type: 'object' } };
  const source = { title: 'Example result', uri: 'https://example.com/reference' };
  const modelParts = [
    { functionCall: { name: tool.name, id: 'tool-1', args: { pond: 'sample' } }, thoughtSignature: 'synthetic-thought-signature' },
  ];
  const answer = 'The saved reading is 7.';
  const requests = [];
  const streamed = [];
  const result = await generateGeminiModelResponse({
    apiKey: 'test-key', model: 'fixture-model', prompt: 'Read a sample.', useWebLookup: true,
    tools: [tool],
    executeTool: async (name, args) => {
      assert.equal(name, tool.name);
      assert.deepEqual(args, { pond: 'sample' });
      return { reading: 7 };
    },
    onTextDelta: async delta => streamed.push(delta),
    fetchImpl: async (url, opts) => {
      assert.match(url, /\/models\/fixture-model:streamGenerateContent\?alt=sse$/);
      const body = JSON.parse(opts.body);
      requests.push(body);
      assert.deepEqual(body.toolConfig, { includeServerSideToolInvocations: true });
      assert.deepEqual(body.tools, [{ functionDeclarations: [{ name: tool.name, description: '', parametersJsonSchema: tool.parameters }] }, { googleSearch: {} }]);
      const candidate = requests.length === 1
        ? { content: { parts: modelParts }, groundingMetadata: { groundingChunks: [{ web: source }] } }
        : { content: { parts: [{ text: answer }] }, finishReason: 'STOP' };
      return new Response(`data: ${JSON.stringify({ candidates: [candidate] })}\n\n`);
    },
  });
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[1].contents.slice(1), [
    { role: 'model', parts: modelParts },
    { role: 'user', parts: [{ functionResponse: { id: 'tool-1', name: tool.name, response: { reading: 7 } } }] },
  ]);
  assert.equal(result.text, answer);
  assert.equal(streamed.join(''), answer);
  assert.deepEqual(result.sources, [source]);
});

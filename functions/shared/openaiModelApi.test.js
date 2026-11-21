'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { generateOpenAiModelResponse } = require('./openaiModelApi');

test('OpenAI diagnostics preserve optional tool arguments and replay the tool response', async () => {
  const requests = [];
  const tool = { type: 'function', name: 'read_sample', parameters: { type: 'object', properties: { pond: { type: 'string' } } } };
  const functionCall = { type: 'function_call', call_id: 'tool-1', name: tool.name, arguments: '{}' };
  const result = await generateOpenAiModelResponse({
    apiKey: 'test-key', baseUrl: 'https://fixture.example/v1', model: 'fixture-model',
    prompt: 'Read a sample.', reasoningEffort: 'medium', tools: [tool],
    executeTool: async (name, args) => {
      assert.equal(name, tool.name);
      assert.deepEqual(args, {});
      return { reading: 7 };
    },
    fetchImpl: async (url, opts) => {
      assert.equal(url, 'https://fixture.example/v1/responses');
      const body = JSON.parse(opts.body);
      requests.push(body);
      assert.equal(body.model, 'fixture-model');
      assert.equal(body.store, false);
      assert.equal(body.reasoning.effort, 'medium');
      assert.deepEqual(body.tools, [{ strict: false, ...tool }]);
      const output = requests.length === 1 ? [functionCall] : [{
        type: 'message', content: [{ type: 'output_text', text: 'The sample reading is 7.' }],
      }];
      return Response.json({ status: 'completed', output });
    },
  });
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[1].input.slice(1), [functionCall, {
    type: 'function_call_output', call_id: 'tool-1', output: '{"reading":7}',
  }]);
  assert.equal(result.text, 'The sample reading is 7.');
});

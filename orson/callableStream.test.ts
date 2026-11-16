import assert from 'node:assert/strict';
import test from 'node:test';
import { consumeOrsonCallableStream } from './callableStream.ts';
import { OrsonIncompleteResponseError } from './responseCompletion.ts';
import { OrsonSessionChangedError } from './session.ts';

test('a stalled callable rejects at the client timeout even when it ignores abort', async () => {
  const callable = {
    stream: async () => new Promise<never>(() => {}),
  };

  await assert.rejects(
    consumeOrsonCallableStream({
      callable,
      request: {},
      timeoutMs: 10,
    }),
    (error: unknown) => error instanceof OrsonIncompleteResponseError && error.finishReason === 'TIMEOUT',
  );
});

test('real activity events advance independently of answer text and ignore old events', async () => {
  const activity: string[] = [], text: string[] = [];
  const callable = { stream: async () => ({
    stream: (async function* () {
      yield {type:'status_step' as const,requestId:'request-1',sequence:1,step:'pond_lookup',state:'running' as const};
      yield {type:'status_step' as const,requestId:'request-1',sequence:2,step:'sampling_lookup',state:'running' as const};
      yield {type:'status_step' as const,requestId:'request-1',sequence:1,step:'pond_lookup',state:'running' as const};
      yield {type:'text_delta' as const,text:'Answer'};
      yield {type:'status_step' as const,requestId:'request-1',sequence:3,step:'answer',state:'completed' as const};
    })(), data:Promise.resolve({text:'Answer',finishReason:'STOP'}),
  }) };
  const result=await consumeOrsonCallableStream({callable,request:{},timeoutMs:1000,onActivity:event=>activity.push(`${event.step}:${event.state}`),onPartialResponse:value=>text.push(value)});
  assert.deepEqual(activity,['pond_lookup:running','sampling_lookup:running','answer:completed']);assert.deepEqual(text,['Answer']);assert.equal(result.finishReason,'STOP');
});

test('a failed stream handles the separately rejected final response', async () => {
  const failure = new Error('Orson could not generate a response right now.');
  const callable = { stream: async () => ({
    stream: (async function* () { throw failure; yield { type: 'text_delta' as const, text: '' }; })(),
    data: Promise.reject(failure),
  }) };
  await assert.rejects(consumeOrsonCallableStream({ callable, request: {}, timeoutMs: 1000 }), failure);
  // Let Node's unhandled-rejection detection run before this test completes.
  await new Promise(resolve => setImmediate(resolve));
});

test('first text is immediate, later deltas are grouped, and the final delta is flushed', async () => {
  const rendered: string[] = [];
  const callable = { stream: async () => ({
    stream: (async function* () {
      yield { type: 'text_delta' as const, text: ' ' };
      yield { type: 'text_delta' as const, text: 'First' };
      assert.deepEqual(rendered, [' First']);
      yield { type: 'text_delta' as const, text: ' partial' };
      yield { type: 'text_delta' as const, text: ' reply.' };
      assert.deepEqual(rendered, [' First']);
    })(),
    data: Promise.resolve({ text: ' First partial reply.' }),
  }) };
  await consumeOrsonCallableStream({
    callable, request: {}, timeoutMs: 1000, onPartialResponse: text => rendered.push(text),
  });
  assert.deepEqual(rendered, [' First', ' First partial reply.']);
});

test('cancellation discards any queued render update', async () => {
  const controller = new AbortController();
  const rendered: string[] = [];
  const callable = { stream: async () => ({
    stream: (async function* () {
      yield { type: 'text_delta' as const, text: 'First' };
      yield { type: 'text_delta' as const, text: ' stale' };
      controller.abort();
    })(),
    data: Promise.resolve({ text: 'First stale' }),
  }) };
  await assert.rejects(consumeOrsonCallableStream({
    callable, request: {}, timeoutMs: 1000, signal: controller.signal, onPartialResponse: text => rendered.push(text),
  }), OrsonSessionChangedError);
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.deepEqual(rendered, ['First']);
});

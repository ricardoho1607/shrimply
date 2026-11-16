import { acceptOrsonActivity, type OrsonActivity, type OrsonOperation } from '../shared/orsonAgentContract.ts';
import { OrsonIncompleteResponseError } from './responseCompletion.ts';
import { OrsonSessionChangedError } from './session.ts';

export type OrsonTextStreamChunk = { type: 'text_delta'; text: string } | OrsonActivity | { type: 'agent_operation'; operation: OrsonOperation };
const ORSON_STREAM_UPDATE_MS = 40;

type StreamingCallable<Request, Response> = {
  stream: (
    request: Request,
    options: { signal: AbortSignal },
  ) => Promise<{
    stream: AsyncIterable<OrsonTextStreamChunk>;
    data: Promise<Response>;
  }>;
};

export const consumeOrsonCallableStream = async <Request, Response extends { text?: string }>(params: {
  callable: StreamingCallable<Request, Response>;
  request: Request;
  timeoutMs: number;
  signal?: AbortSignal;
  onPartialResponse?: (text: string) => void;
  onActivity?: (activity: OrsonActivity) => void;
  onOperation?: (operation: OrsonOperation) => void;
}): Promise<Response> => {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (params.signal?.aborted) throw new OrsonSessionChangedError();
  params.signal?.addEventListener('abort', cancel, { once: true });
  let accumulated = '';
  let presented = '';
  let activity: OrsonActivity | null = null;
  let timeout: ReturnType<typeof setTimeout>;
  let deadlineExceeded = false;
  let pendingUpdate: ReturnType<typeof setTimeout> | undefined;
  let rejectPresentation!: (error: unknown) => void;
  const presentationFailed = new Promise<never>((_, reject) => { rejectPresentation = reject; });
  const clearPendingUpdate = () => {
    if (pendingUpdate !== undefined) clearTimeout(pendingUpdate);
    pendingUpdate = undefined;
  };
  const present = (text = accumulated) => {
    clearPendingUpdate();
    if (controller.signal.aborted || text === presented || !text.trim()) return;
    presented = text;
    params.onPartialResponse?.(text);
  };

  const consume = async (): Promise<Response> => {
    const result = await params.callable.stream(params.request, { signal: controller.signal });
    // Firebase rejects both channels on a server failure. Observe the final
    // promise immediately even if iteration throws before we can await it.
    const data = result.data.then(
      response => ({ response, error: undefined }),
      error => ({ response: undefined, error }),
    );
    for await (const chunk of result.stream) {
      if (controller.signal.aborted) throw new Error('Stream interrupted');
      if (chunk?.type === 'status_step') {
        const next = acceptOrsonActivity(activity, chunk);
        if (next && next !== activity) { activity = next; params.onActivity?.(next); }
        continue;
      }
      if (chunk?.type === 'agent_operation') {
        present();
        params.onOperation?.(chunk.operation);
        continue;
      }
      if (chunk?.type !== 'text_delta' || typeof chunk.text !== 'string') continue;
      accumulated += chunk.text;
      if (!presented) present();
      else if (pendingUpdate === undefined && params.onPartialResponse) {
        pendingUpdate = setTimeout(() => {
          try {
            present();
          } catch (error) {
            rejectPresentation(error);
            controller.abort();
          }
        }, ORSON_STREAM_UPDATE_MS);
      }
    }
    present();
    const settled = await data;
    if (settled.error !== undefined) throw settled.error;
    const response = settled.response!;
    if (controller.signal.aborted) throw new Error('Stream interrupted');
    if (response.text && response.text !== accumulated) present(response.text);
    return response;
  };

  const timedOut = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => {
      deadlineExceeded = true;
      controller.abort();
      reject(new OrsonIncompleteResponseError(accumulated, 'TIMEOUT'));
    }, params.timeoutMs);
  });

  try {
    return await Promise.race([consume(), timedOut, presentationFailed]);
  } catch (error) {
    if (params.signal?.aborted) throw new OrsonSessionChangedError();
    if (error instanceof OrsonIncompleteResponseError) throw error;
    if (accumulated || deadlineExceeded) throw new OrsonIncompleteResponseError(accumulated, deadlineExceeded ? 'TIMEOUT' : 'INTERRUPTED');
    throw error;
  } finally {
    clearTimeout(timeout!);
    clearPendingUpdate();
    params.signal?.removeEventListener('abort', cancel);
  }
};

// UI 요청을 받아 처리하고 항상 Result를 돌려준다 (message-contract.md 1장).
import type { Request, RequestType, ResponseData, Result } from '@/lib/contract/messages';
import { toAppError } from './errors';
import { browserDeps, handlers, type HandlerDeps } from './handlers';

export function isRequest(message: unknown): message is Request {
  return (
    typeof message === 'object' &&
    message !== null &&
    typeof (message as { type?: unknown }).type === 'string' &&
    (message as { type: string }).type in handlers
  );
}

export async function handleRequest<T extends RequestType>(
  request: Request<T>,
  deps: HandlerDeps = browserDeps,
): Promise<Result<ResponseData<T>>> {
  try {
    const handler = handlers[request.type] as (payload: unknown, deps: HandlerDeps) => Promise<ResponseData<T>>;
    return { ok: true, data: await handler(request.payload, deps) };
  } catch (error) {
    return { ok: false, error: toAppError(error) };
  }
}

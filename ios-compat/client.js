/** Safari below 17.4 lacks AbortSignal.any and Promise.withResolvers; the gateway client needs both. */
if (typeof AbortSignal !== 'undefined' && AbortSignal.any === void 0) {
  AbortSignal.any = (signals) => {
    const controller = new AbortController();
    for (const signal of signals) {
      if (signal.aborted) {
        controller.abort(signal.reason);
        break;
      }
      signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true });
    }
    return controller.signal;
  };
}
if (typeof Promise !== 'undefined' && Promise.withResolvers === void 0) {
  Promise.withResolvers = () => {
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    return { promise, resolve, reject };
  };
}

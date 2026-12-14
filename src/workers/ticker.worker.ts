let timer: ReturnType<typeof setInterval> | undefined;

self.onmessage = (event: MessageEvent) => {
  if (event.data === "start") {
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      (self as unknown as Worker).postMessage(Date.now());
    }, 1000);
  } else if (event.data === "stop") {
    if (timer) clearInterval(timer);
    timer = undefined;
  }
};

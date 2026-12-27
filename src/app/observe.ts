/**
 * A ResizeObserver whose callback runs in the next frame. A callback that changes the layout in
 * the frame it was called in makes WebKit report "undelivered notifications".
 */
export function observeSize(callback: () => void): ResizeObserver {
  let queued = 0;
  const observer = new ResizeObserver(() => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      callback();
    });
  });
  const disconnect = observer.disconnect.bind(observer);
  observer.disconnect = () => {
    cancelAnimationFrame(queued);
    queued = 0;
    disconnect();
  };
  return observer;
}

/**
 * Antrean pembuatan chunk berdasarkan prioritas ring dan jarak pemain.
 */
export function createChunkStreamQueue({ maxBudgetMs = 4, maxPerFrame = 2 } = {}) {
  const pendingQueue = [];
  const queuedKeys = new Set();

  function enqueue(key, cx, cz, buildFn) {
    if (queuedKeys.has(key) || typeof buildFn !== 'function') return;

    queuedKeys.add(key);
    pendingQueue.push({
      key,
      cx,
      cz,
      buildFn,
      ring: 0,
      distSq: 0,
    });
  }

  function cancel(key) {
    if (!queuedKeys.delete(key)) return;

    for (let i = pendingQueue.length - 1; i >= 0; i--) {
      if (pendingQueue[i].key === key) pendingQueue.splice(i, 1);
    }
  }

  function processFrame(playerCx, playerCz) {
    if (pendingQueue.length === 0) return 0;

    const startMs = performance.now();
    for (const task of pendingQueue) {
      const dx = task.cx - playerCx;
      const dz = task.cz - playerCz;
      task.distSq = dx * dx + dz * dz;
      task.ring = Math.max(
        Math.abs(task.cx - Math.round(playerCx)),
        Math.abs(task.cz - Math.round(playerCz))
      );
    }
    pendingQueue.sort((a, b) => a.ring - b.ring || a.distSq - b.distSq);

    let builtCount = 0;
    while (pendingQueue.length > 0 && builtCount < maxPerFrame) {
      const task = pendingQueue.shift();
      queuedKeys.delete(task.key);
      task.buildFn();
      builtCount++;

      if (performance.now() - startMs >= maxBudgetMs) break;
    }

    return builtCount;
  }

  function clear() {
    pendingQueue.length = 0;
    queuedKeys.clear();
  }

  return {
    enqueue,
    cancel,
    processFrame,
    clear,
    getPendingCount: () => pendingQueue.length,
  };
}

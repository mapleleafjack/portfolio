// Loop playback for the focused Reality Pixel explore view: the full 20 s
// timeline runs forward from the exploded icosahedron and wraps seamlessly
// back to its start, so the animation always plays in its authored order.
export const LOOP_SPEED = 1; // timeline seconds per second (full loop in real time)

export function createLoopPlayback(duration, { speed = LOOP_SPEED, startAt = 0 } = {}) {
  let time = ((startAt % duration) + duration) % duration;

  return {
    get time() { return time; },

    advance(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return time;
      time = (time + dt * speed) % duration;
      return time;
    },
  };
}

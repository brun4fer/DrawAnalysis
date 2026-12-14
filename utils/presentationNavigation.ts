import type { VideoSlideContent } from "@/types/slide";
import { sourceTimeToTimeline, timelineTimeToSource } from "@/utils/videoTimeline";

/** Seek in source-video seconds, keeping presentation pauses in the correct place. */
export function seekPreviewVideo(content: Pick<VideoSlideContent, "startTime" | "endTime" | "freezeFrames">, elapsed: number, duration: number, deltaSeconds: number) {
  const start = sourceTimeToTimeline(content.startTime, content.freezeFrames);
  const currentSource = timelineTimeToSource(start + Math.max(0, elapsed), content.freezeFrames).sourceTime;
  const end = content.endTime ?? Number.POSITIVE_INFINITY;
  const targetSource = Math.max(content.startTime, Math.min(end, currentSource + deltaSeconds));
  const targetElapsed = sourceTimeToTimeline(targetSource, content.freezeFrames) - start;
  return Math.max(0, Math.min(Math.max(0, duration - .001), targetElapsed));
}

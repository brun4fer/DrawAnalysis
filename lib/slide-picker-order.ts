import type { SlideType } from "@/types/slide";
import type { ProductVariant } from "@/lib/product";

const teamOrder: SlideType[] = ["kickoff", "team-overview", "lineup", "title", "written-report", "tactical-board", "video", "image", "text"];
const playerOrder: SlideType[] = ["player-profile", "title", "written-report", "tactical-board", "video", "image", "text"];
const trainingTeamOrder: SlideType[] = ["team-overview", "title", "written-report", "tactical-board", "video", "image", "text"];

export function slidePickerOrder(variant: ProductVariant): SlideType[] | null {
  if (["individual-written-report", "our-player-performance-report", "opponent-player-video-analysis", "our-player-video-analysis", "individual-training-video-analysis"].includes(variant)) return playerOrder;
  if (variant === "collective-training-video-analysis") return trainingTeamOrder;
  if (variant === "tactidraw" || variant === "written-report") return teamOrder;
  return null;
}

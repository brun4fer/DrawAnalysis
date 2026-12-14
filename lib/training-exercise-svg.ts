import type { TrainingExerciseSlideContent } from "@/types/slide";
import { curvedZigzagPath } from "@/lib/training-exercise";
import { TRAINING_BALL_PNG } from "@/lib/training-ball";

const escapeXml = (value: string) => value.replace(/[<>&"']/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;", "'": "&apos;" })[character] ?? character);

/** Server-side snapshot used by Live Training. It deliberately serialises the
 * same portable pitch coordinates as the exercise editor, so no browser image
 * upload is needed for an imported plan. */
export function trainingExerciseToSvg(content: TrainingExerciseSlideContent) {
  const objects = content.objects.map((stored) => {
    const object = { ...stored, y: Math.min(54.25, Math.max(2, stored.y)) };
    const render = () => {
    const color = object.color || "#fff"; const showPhoto = Boolean(object.showPlayerPhoto && object.playerPhoto);
    const label = escapeXml(`${object.type === "player" && showPhoto && object.playerNumber ? `${object.playerNumber} ` : ""}${object.label || (object.type === "player" ? "PLAYER" : "")}`);
    if (object.type === "player") {
      const labelY = object.y + object.width / 2 + 2;
      const labelWidth = Math.max(5.2, (`${showPhoto && object.playerNumber ? `${object.playerNumber} ` : ""}${object.label || "PLAYER"}`).length * .98 + 1.25);
      const background = object.labelBackgroundEnabled
        ? `<rect x="${object.x - labelWidth / 2}" y="${labelY - 1.55}" width="${labelWidth}" height="2.15" rx=".38" fill="${object.labelBackgroundColor || "#111111"}"/>`
        : "";
      const photoId = `player-photo-${escapeXml(object.id)}`;
      const marker = object.showPlayerPhoto && object.playerPhoto ? `<defs><clipPath id="${photoId}"><circle cx="${object.x}" cy="${object.y}" r="${object.width / 2}"/></clipPath></defs><image href="${escapeXml(object.playerPhoto)}" x="${object.x - object.width / 2}" y="${object.y - object.width / 2}" width="${object.width}" height="${object.width}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${photoId})"/><circle cx="${object.x}" cy="${object.y}" r="${object.width / 2}" fill="none" stroke="#fff" stroke-width=".3"/>` : `<circle cx="${object.x}" cy="${object.y}" r="${object.width / 2}" fill="${color}" stroke="#fff" stroke-width=".25"/>`;
      const number = !showPhoto && object.playerNumber ? `<text x="${object.x}" y="${object.y}" text-anchor="middle" dominant-baseline="central" font-size="${object.width * .48}" font-weight="800" fill="#111111">${escapeXml(object.playerNumber)}</text>` : "";
      return `<g>${marker}${number}${background}<text x="${object.x}" y="${labelY}" text-anchor="middle" fill="${object.labelColor || "#ffffff"}" font-size="1.7" font-weight="700">${label}</text></g>`;
    }
    if (object.type === "cone") return `<ellipse cx="${object.x}" cy="${object.y}" rx="${object.width / 2}" ry="${Math.max(.75, object.height / 2)}" fill="${color}"/><ellipse cx="${object.x}" cy="${object.y}" rx="${object.width * .2}" ry="${Math.max(.2, object.height * .18)}" fill="#2f922d"/>`;
    if (object.type === "pole") return `<path d="M${object.x} ${object.y + object.height / 2}V${object.y - object.height / 2}" stroke="${color}" stroke-width="${Math.max(.6, object.width * .3)}" stroke-linecap="round"/>`;
    if (object.type === "goal") return `<rect x="${object.x - object.width / 2}" y="${object.y - object.height / 2}" width="${object.width}" height="${object.height}" fill="none" stroke="${color}" stroke-width=".4"/>`;
    if (object.type === "ball") return `<image href="${TRAINING_BALL_PNG}" x="${object.x - object.width / 2}" y="${object.y - object.width / 2}" width="${object.width}" height="${object.width}"/>`;
    if (object.type === "zone") return `<rect x="${object.x - object.width / 2}" y="${object.y - object.height / 2}" width="${object.width}" height="${object.height}" fill="none" stroke="${color}" stroke-width="${object.strokeWidth ?? .45}" ${object.dashed ? 'stroke-dasharray="2 1.5"' : ""}/>`;
    if (object.type === "text") return `<text x="${object.x}" y="${object.y}" text-anchor="middle" fill="${color}" font-size="${object.fontSize || 3}" font-weight="700">${label}</text>`;
    const x1 = object.x - object.width / 2; const x2 = object.x + object.width / 2;
    const stroke = `fill="none" stroke="${color}" stroke-width="${object.strokeWidth || 1.3}" ${object.dashed ? 'stroke-dasharray="2 1.5"' : ""}`;
    if (object.type === "zigzag-arrow") {
      return `<path d="${curvedZigzagPath(object.x, object.y, object.width, object.height)}" ${stroke} marker-end="url(#training-arrow-head)"/>`;
    }
    const marker = object.type === "arrow" ? ' marker-end="url(#training-arrow-head)"' : "";
    return `<line x1="${x1}" y1="${object.y}" x2="${x2}" y2="${object.y}" ${stroke}${marker}/>`;
    };
    return `<g transform="rotate(${object.rotation || 0} ${object.x} ${object.y})" opacity="${object.opacity ?? 1}">${render()}</g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 56.25"><defs><marker id="training-arrow-head" markerWidth="3" markerHeight="3" refX="2.45" refY="1.5" orient="auto"><path d="M0,0 L3,1.5 L0,3 z" fill="context-stroke"/></marker></defs><rect width="100" height="56.25" fill="${content.pitchColor}"/><g fill="none" stroke="${content.pitchLineColor}" stroke-width=".25" opacity=".88"><rect x="3.5" y="3.5" width="93" height="49.25"/><path d="M50 3.5v49.25"/><circle cx="50" cy="28.125" r="7"/><rect x="3.5" y="15.1" width="11" height="26"/><rect x="85.5" y="15.1" width="11" height="26"/></g>${objects}</svg>`;
}

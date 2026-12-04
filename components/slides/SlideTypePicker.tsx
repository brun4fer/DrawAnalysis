"use client";

import { AlignLeft, ClipboardList, ClipboardType, Dumbbell, Film, ImageIcon, Landmark, LayoutPanelTop, LayoutTemplate, Presentation, ShieldHalf, UserRoundSearch, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { SlideType } from "@/types/slide";
import { APP_PRODUCT, isTrainingExercisesProduct, isWrittenReportProduct, supportsPlayerProfile } from "@/lib/product";

interface Props { onSelect: (type: SlideType) => void; onClose: () => void }

const choices: Array<{ type: SlideType; label: string; description: string; icon: LucideIcon }> = [
  { type: "title", label: "Título / Momento", description: "Abertura de um momento com emblema e fundo audiovisual", icon: LayoutTemplate },
  { type: "text", label: "Conclusão", description: "Conclusão, princípio ou mensagem-chave", icon: ClipboardType },
  { type: "lineup", label: "Onze provável", description: "Clube, treinador e jogadores em formato broadcast", icon: ShieldHalf },
  { type: "team-overview", label: "Dados gerais da equipa", description: "Informações da equipa com fotografia do estádio", icon: Landmark },
  { type: "player-profile", label: "Player profile", description: "Perfil, posição no onze e estatísticas individuais", icon: UserRoundSearch },
  { type: "written-report", label: "Esquema tático + descrição", description: "Campo tático com título, subtítulo e texto lateral", icon: ClipboardList },
  { type: "video", label: "Vídeo / Jogada", description: "Vídeo local, desenhos, timeline e tracking", icon: Film },
  { type: "kickoff", label: "Apresentação de jogo", description: "Duelo entre clubes com emblemas, jornada e fundo audiovisual", icon: Presentation },
  { type: "tactical-board", label: "Quadro tático", description: "Campo livre para construir uma situação", icon: AlignLeft },
  { type: "image", label: "Imagem", description: "Fotografia ou frame externo para analisar", icon: ImageIcon },
];

const trainingChoices: Array<{ type: SlideType; label: string; description: string; icon: LucideIcon }> = [
  { type: "training-exercise", label: "Exercise", description: "Football pitch to create one training exercise", icon: Dumbbell },
  { type: "training-plan", label: "Training plan", description: "Organise selected exercises into a session plan", icon: LayoutPanelTop },
];

export function SlideTypePicker({ onSelect, onClose }: Props) {
  const isWrittenReport = isWrittenReportProduct(APP_PRODUCT.variant);
  const variant = APP_PRODUCT.variant;
  const playerReport = variant === "individual-written-report" || variant === "our-player-performance-report";
  const playerVideo = variant === "opponent-player-video-analysis" || variant === "our-player-video-analysis";
  const teamOrder: SlideType[] = ["kickoff", "team-overview", "lineup", "title", "written-report", "tactical-board", "video", "image", "text"];
  const playerOrder: SlideType[] = ["player-profile", "title", "written-report", "tactical-board", "video", "image", "text"];
  const order = playerReport || playerVideo ? playerOrder : variant === "tactidraw" || isWrittenReport ? teamOrder : null;
  const visibleChoices = (isTrainingExercisesProduct(APP_PRODUCT.variant) ? trainingChoices : (supportsPlayerProfile(APP_PRODUCT.variant)
    ? choices
    : choices.filter((choice) => choice.type !== "player-profile")))
    .filter((choice) => !(isWrittenReport || playerReport) || choice.type !== "video")
    .filter((choice) => !order || order.includes(choice.type))
    .map((choice) => choice.type === "lineup" && isWrittenReport
      ? { ...choice, label: "Starting XI / Onze Inicial", description: "Starting lineup in a broadcast format" }
      : choice)
    .sort((a, b) => order ? order.indexOf(a.type) - order.indexOf(b.type) : 0);
  return (
    <div className="modal-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="slide-type-picker" role="dialog" aria-modal="true" aria-labelledby="slide-picker-title">
        <header><div><span>NOVO SLIDE</span><h2 id="slide-picker-title">Que tipo de slide quer criar?</h2></div><button onClick={onClose}><X size={18} /></button></header>
        <div className="slide-type-grid">
          {visibleChoices.map(({ type, label, description, icon: Icon }) => (
            <button key={type} onClick={() => onSelect(type)}><i><Icon size={22} /></i><span><strong>{label}</strong><small>{description}</small></span></button>
          ))}
        </div>
      </section>
    </div>
  );
}

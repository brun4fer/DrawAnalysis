"use client";

import { ArrowLeft, Camera, Cloud, Download, Eye, FileText, FolderOpen, LogOut, Redo2, RotateCcw, Save, Undo2 } from "lucide-react";
import { useEditorStore } from "@/store/useEditorStore";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { useAreaProduct } from "@/hooks/useAreaProduct";

const PORTAL_URL = "https://ap-football-portal.vercel.app";

interface Props {
  filename: string;
  isVideoSlide: boolean;
  onOpen: () => void;
  onPreview: () => void;
  onCapture: () => void;
  onCloud: () => void;
  onProjects: () => void;
  onSave: () => void;
  onExportVideo: () => void;
  onExportPdf: () => void;
  onNewTraining?: () => void;
  onTeam?: () => void;
  onLogout: () => void;
  projectName: string;
  saveState: "idle" | "saving" | "saved" | "error";
  account?: { user: { name: string; username: string }; workspace: { name: string } } | null;
}

export function TopBar({ filename, isVideoSlide, onOpen, onPreview, onCapture, onCloud, onProjects, onSave, onExportVideo, onExportPdf, onNewTraining, onTeam, onLogout, projectName, saveState, account }: Props) {
  const { undo, redo, reset, history, future, slides } = useEditorStore();
  const product = useAreaProduct();
  return (
    <header className="topbar">
      <div className="brand"><span className="brand-mark">{product.mark}</span><span>{product.brandLead}<strong>{product.brandStrong}</strong></span></div>
      <a className="topbar-text-action" href={PORTAL_URL} target="_blank" rel="noreferrer" title="Abrir o All-in-One Football Ecosystem fora desta aplicação"><ArrowLeft size={15} /> All-in-One</a>
      <button className="project-chip" onClick={onProjects} title="Abrir projetos"><span className="status-dot ready" />{projectName} · {slides.length} slides</button>
      <div className="topbar-spacer" />
      {onNewTraining && <button className="topbar-text-action" onClick={onNewTraining}>+ New training</button>}
      {onTeam && <button className="topbar-text-action" onClick={onTeam}>Team</button>}
      <button className="topbar-text-action" onClick={onProjects}><FolderOpen size={15} /> Projetos</button>
      <button className="topbar-text-action" onClick={onSave}><Save size={15} /> {saveState === "saving" ? "A guardar…" : saveState === "saved" ? "Guardado" : saveState === "error" ? "Erro" : "Guardar"}</button>
      <button className="topbar-text-action" onClick={onExportVideo} disabled={!slides.length} title="Exportar toda a apresentação num único vídeo"><Download size={15} /> Exportar vídeo</button>
      <button className="topbar-text-action" onClick={onExportPdf} disabled={!slides.length} title="Exportar a apresentação para PDF"><FileText size={15} /> Exportar PDF</button>
      <button className="topbar-action" onClick={undo} disabled={!history.length} title="Anular (Ctrl+Z)"><Undo2 size={17} /></button>
      <button className="topbar-action" onClick={redo} disabled={!future.length} title="Refazer (Ctrl+Y)"><Redo2 size={17} /></button>
      {isVideoSlide && <button className="topbar-action" onClick={reset} title="Limpar desenhos"><RotateCcw size={16} /></button>}
      <div className="topbar-divider" />
      {isVideoSlide && <button className="capture-button cloud-button" onClick={onCloud}><Cloud size={16} /> Cloud</button>}
      {isVideoSlide && <button className="capture-button" onClick={onCapture} disabled={!filename} title="Criar slide de imagem a partir deste frame"><Camera size={16} /> Capturar frame</button>}
      {isVideoSlide && !filename && <button className="open-button secondary-open" onClick={onOpen}><FolderOpen size={16} /> Abrir vídeo</button>}
      <button className="preview-button" onClick={onPreview} disabled={!slides.length}><Eye size={16} /> Preview</button>
      <InstallAppButton />
      {account && <div className="account-chip" title={`${account.user.name} · ${account.workspace.name}`}><span>{account.user.name.slice(0, 1).toUpperCase()}</span><div><strong>{account.user.name}</strong><small>{account.workspace.name}</small></div></div>}
      <button className="topbar-action" onClick={onLogout} title="Terminar sessão"><LogOut size={16} /></button>
    </header>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Cloud, Film, RefreshCw, Upload, X } from "lucide-react";
import { useAreaProduct } from "@/hooks/useAreaProduct";
import { type CloudUploadStatus, type CloudVideoAsset, uploadCloudVideo } from "@/utils/cloudVideoUpload";
import { formatCloudDiagnostics, loadCloudDiagnostics } from "@/utils/cloudDiagnostics";
import { resolveCloudPlayback } from "@/utils/cloudPlayback";

export interface CloudAssetSelection {
  id: string;
  fileName: string;
  durationSeconds: number;
  url: string;
}

interface Props {
  onClose: () => void;
  onSelect: (asset: CloudAssetSelection) => void;
  localFile?: File | null;
  backgroundUpload?: { fileName: string; status: CloudUploadStatus };
}

const formatSize = (raw: string | number) => {
  const bytes = Number(raw);
  if (!Number.isFinite(bytes)) return "";
  return bytes >= 1_000_000_000 ? `${(bytes / 1_000_000_000).toFixed(1)} GB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
};

export function CloudLibraryModal({ onClose, onSelect, localFile, backgroundUpload }: Props) {
  const product = useAreaProduct();
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadControllerRef = useRef<AbortController | null>(null);
  const [assets, setAssets] = useState<CloudVideoAsset[]>([]);
  const [busy, setBusy] = useState(true);
  const [selecting, setSelecting] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<CloudUploadStatus | null>(null);
  const [error, setError] = useState("");
  const [diagnostic, setDiagnostic] = useState("");
  const activeUploadStatus = uploadStatus ?? backgroundUpload?.status;

  const runDiagnostics = useCallback(async () => {
    setDiagnostic("A verificar API, armazenamento e CORS…");
    try { setDiagnostic(formatCloudDiagnostics(await loadCloudDiagnostics())); }
    catch (caught) { setDiagnostic(caught instanceof Error ? caught.message : "Não foi possível executar o diagnóstico cloud."); }
  }, []);

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const libraryResponse = await fetch("/api/media-library");
      const library = await libraryResponse.json() as { assets?: CloudVideoAsset[]; error?: string };
      if (!libraryResponse.ok) throw new Error(library.error || "Não foi possível abrir a biblioteca.");
      setAssets(library.assets ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível abrir a biblioteca.");
      void runDiagnostics();
    } finally {
      setBusy(false);
    }
  }, [runDiagnostics]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function selectAsset(asset: CloudVideoAsset) {
    setSelecting(asset.id);
    setError("");
    try {
      const result = await resolveCloudPlayback(asset.id);
      onSelect({ id: result.id, fileName: result.fileName, durationSeconds: result.durationSeconds, url: result.url });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível reproduzir este vídeo.");
      setSelecting("");
      void runDiagnostics();
    }
  }

  async function upload(file?: File | null) {
    if (!file || uploading || backgroundUpload) return;
    const controller = new AbortController();
    uploadControllerRef.current = controller;
    setUploading(true);
    setUploadStatus({ phase: "preparing", progress: 0, detail: "A preparar o vídeo…" });
    setError("");
    try {
      const asset = await uploadCloudVideo(file, setUploadStatus, controller.signal);
      setAssets((current) => [asset, ...current.filter((item) => item.id !== asset.id)]);
      await selectAsset(asset);
    } catch (caught) {
      if (!(caught instanceof DOMException && caught.name === "AbortError")) {
        setError(caught instanceof Error ? caught.message : "Não foi possível guardar o vídeo na cloud.");
        void runDiagnostics();
      }
    } finally {
      uploadControllerRef.current = null;
      setUploading(false);
      setUploadStatus(null);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Biblioteca cloud">
      <section className="cloud-modal">
        <header>
          <div><span>BIBLIOTECA DESTE SOFTWARE</span><h2><Cloud size={19} /> Vídeos de {product.name}</h2><p>Esta biblioteca mostra apenas os vídeos enviados neste software, para esta conta.</p></div>
          <button onClick={onClose} title={uploading ? "Cancele o envio antes de fechar" : "Fechar"} disabled={uploading}><X size={19} /></button>
        </header>
        <input ref={inputRef} className="sr-only" type="file" accept="video/*" onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
        <div className="cloud-upload-panel">
          <div className="cloud-upload-copy">
            <strong><Upload size={15} /> Guardar vídeo na cloud</strong>
            <small>{localFile ? `${localFile.name} · ${formatSize(localFile.size)}` : "O vídeo ficará disponível neste software, para esta conta."}</small>
          </div>
          {!uploading && !backgroundUpload ? (
            <div className="cloud-upload-actions">
              {localFile && <button className="primary" onClick={() => void upload(localFile)}>Guardar vídeo atual</button>}
              <button onClick={() => inputRef.current?.click()}>{localFile ? "Escolher outro" : "Escolher vídeo"}</button>
            </div>
          ) : uploading ? (
            <button className="cloud-upload-cancel" onClick={() => uploadControllerRef.current?.abort()}>Cancelar</button>
          ) : (
            <button className="cloud-upload-cancel" disabled>A guardar automaticamente</button>
          )}
          {activeUploadStatus && (
            <div className="cloud-upload-progress">
              <div><i style={{ width: `${Math.round(activeUploadStatus.progress * 100)}%` }} /></div>
              <span>{Math.round(activeUploadStatus.progress * 100)}%</span>
              <small>{activeUploadStatus.detail}</small>
            </div>
          )}
        </div>
        {error && <div className="modal-error">{error}</div>}
        <div className="cloud-diagnostic"><button onClick={() => void runDiagnostics()} disabled={busy || uploading}>Diagnóstico cloud</button>{diagnostic && <small>{diagnostic}</small>}</div>
        <div className="cloud-assets-head"><strong>Vídeos disponíveis</strong><button onClick={() => void load()} disabled={busy || uploading}><RefreshCw size={13} /> Atualizar</button></div>
        <div className="cloud-assets">
          {busy && !assets.length ? <div className="modal-empty">A carregar biblioteca…</div> : assets.length ? assets.map((asset) => (
            <button className="cloud-asset" key={asset.id} onClick={() => void selectAsset(asset)} disabled={uploading || Boolean(backgroundUpload) || Boolean(selecting)}>
              <i><Film size={19} /></i><span><strong>{asset.fileName}</strong><small>{formatSize(asset.fileSize)} · {Math.round(asset.durationSeconds)} s</small></span><em>{selecting === asset.id ? "A abrir…" : "Usar vídeo"}</em>
            </button>
          )) : <div className="modal-empty">Ainda não existem vídeos neste software. Carregue o primeiro vídeo acima.</div>}
        </div>
      </section>
    </div>
  );
}

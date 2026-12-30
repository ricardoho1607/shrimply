"use client";
import { getUserErrorMessage } from '@/lib/userError';

import { useEffect, useRef, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app, auth } from '@/lib/firebase';
import {
  consumeOrsonCallableStream,
  type OrsonTextStreamChunk,
} from "../../../../orson/callableStream";
import type { AgentController } from "../../../../orson/useAgentOperations";
import type { OrsonOperation } from "../../../../shared/orsonAgentContract";
import { agentActivityLabel } from "../../../../shared/orsonAgentPresentation";
import { Mic, Plus, Square } from "lucide-react";
import { useDashboardCopy } from "@/hooks/useDashboardCopy";
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult:
    | ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};
export default function AgentInputTools({
  companyId,
  language,
  uid,
  agent,
  disabled,
  onTranscript,
}: {
  companyId: string;
  language: string;
  uid: string;
  agent: AgentController;
  disabled: boolean;
  onTranscript: (text: string) => void;
}) {
  const copy = useDashboardCopy();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false),
    [listening, setListening] = useState(false),
    [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null),
    recognition = useRef<Recognition | null>(null),
    abort = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      recognition.current?.abort();
      abort.current?.abort();
    },
    [],
  );
  const chooseFile = (file: File) => {
    const mime = /\.csv$/i.test(file.name) ? "text/csv" : file.type;
    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
        "text/csv",
      ].includes(mime) ||
      file.size > 10 * 1024 * 1024
    ) {
      setError(copy("Use a JPEG, PNG, WebP, PDF or CSV up to 10 MB."));
      return;
    }
    setError("");
    setSelectedFile(file);
  };
  const upload = async (file: File) => {
    if (disabled || uploading) return;
    if (!navigator.onLine || auth.currentUser?.uid !== uid) {
      setError(copy("Reconnect to upload a document."));
      return;
    }
    const mime = /\.csv$/i.test(file.name) ? "text/csv" : file.type;
    setUploading(true);
    agent.setInputBusy(true);
    setError("");
    abort.current = new AbortController();
    const uploadId = crypto.randomUUID();
    let fileRef: import("firebase/storage").StorageReference | null = null;
    let deleteUploadedObject: typeof import("firebase/storage").deleteObject | null = null;
    try {
      const [{ storage }, { ref, uploadBytes, deleteObject }] = await Promise.all([
        import('@/lib/firebaseStorage'),
        import("firebase/storage"),
      ]);
      deleteUploadedObject = deleteObject;
      fileRef = ref(
        storage,
        `companies/${companyId}/orsonTemp/${uid}/${uploadId}`,
      );
      await uploadBytes(fileRef, file, { contentType: mime });
      const callable = httpsCallable<
        { companyId: string; uploadId: string },
        { text?: string; operation: OrsonOperation },
        OrsonTextStreamChunk
      >(getFunctions(app), "extractFarmDocument", { timeout: 150000 });
      const result =
        typeof callable.stream === "function"
          ? await consumeOrsonCallableStream({
              callable,
              request: { companyId, uploadId },
              timeoutMs: 155000,
              signal: abort.current.signal,
              onActivity: agent.onActivity,
            })
          : (await callable({ companyId, uploadId })).data;
      if (auth.currentUser?.uid === uid && !abort.current.signal.aborted) {
        agent.receive(result.operation);
        setSelectedFile(null);
      }
    } catch (e) {
      if (!abort.current.signal.aborted)
        setError(getUserErrorMessage(e, "Document upload failed."));
    } finally {
      setUploading(false);
      agent.setInputBusy(false);
      agent.clearActivity();
      if (input.current) input.current.value = "";
      // A new upload can start while this file's cleanup is still pending.
      if (fileRef && deleteUploadedObject) await deleteUploadedObject(fileRef).catch(() => {});
    }
  };
  const voice = () => {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Speech =
      (
        window as unknown as {
          SpeechRecognition?: new () => Recognition;
          webkitSpeechRecognition?: new () => Recognition;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => Recognition })
        .webkitSpeechRecognition;
    if (!Speech) {
      setError(
        "Voice input is unavailable in this browser. You can type or attach a file.",
      );
      return;
    }
    setError("");
    const instance = new Speech();
    recognition.current = instance;
    const localeMap: Record<string, string> = {
      en: "en-US",
      id: "id-ID",
      zh: "zh-CN",
      th: "th-TH",
      vi: "vi-VN",
    };
    instance.lang = localeMap[language] || navigator.language || "en-US";
    instance.interimResults = false;
    instance.continuous = false;
    instance.onresult = (e) => {
      const transcript = Array.from(e.results)
        .map((result) => result[0]?.transcript || "")
        .join(" ")
        .trim();
      if (transcript) onTranscript(transcript);
    };
    instance.onend = () => setListening(false);
    instance.onerror = () => {
      setListening(false);
      setError(
        copy("Microphone or speech recognition unavailable. You can still type."),
      );
    };
    try {
      instance.start();
      setListening(true);
    } catch {
      setError(copy("Voice input could not start."));
    }
  };
  return (
    <>
      <input
        ref={input}
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf,text/csv,.csv"
        onChange={(e) => {
          if (e.target.files?.[0]) chooseFile(e.target.files[0]);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={disabled || uploading || listening}
        onClick={() => input.current?.click()}
        className="orson-add-files"
        aria-label={copy("Add files")}
        title={copy("Add files")}
      >
        <Plus size={19} strokeWidth={2.25} aria-hidden="true" />
      </button>
      <button
        type="button"
        disabled={disabled || uploading}
        onClick={voice}
        className={`orson-add-files orson-voice-btn${listening ? " is-listening" : ""}`}
        aria-label={listening ? copy("Stop voice input") : copy("Voice input")}
        aria-pressed={listening}
        title={listening ? copy("Stop voice input") : copy("Voice input")}
      >
        {listening
          ? <Square size={15} strokeWidth={2.5} aria-hidden="true" />
          : <Mic size={18} strokeWidth={2.1} aria-hidden="true" />}
      </button>
      {selectedFile && (
        <div className="orson-file-review">
          <strong>{selectedFile.name}</strong>
          <button type="button" disabled={disabled || uploading} onClick={() => void upload(selectedFile)}>
            {copy("Extract entries")}
          </button>
          <button type="button" disabled={uploading} onClick={() => { setSelectedFile(null); setError(""); }}>
            {copy("Remove file")}
          </button>
        </div>
      )}
      {uploading && !agent.activityFinished && (
        <span className="orson-input-status" role="status">
          {agent.activity
            ? agentActivityLabel(agent.activity.step, language)
            : copy("Uploading your document")}
          …{agent.elapsed >= 10 ? ` (${agent.elapsed}s)` : ""}
        </span>
      )}
      {listening && (
        <span className="orson-input-status" role="status">
          Listening. Review the transcript before sending.
        </span>
      )}
      {error && <span className="orson-input-status" role="alert">{error}</span>}
    </>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { addAttachment } from "@/app/depenses/receipts";

async function prepare(file: File) {
  if (file.type === "application/pdf") {
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("PDF trop lourd (5 Mo maximum).");
    }
    return { blob: file as Blob, type: "application/pdf", name: file.name, ext: "pdf" };
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("Format non accepté : choisissez une photo ou un PDF.");
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Image illisible."));
      i.src = url;
    });
    const max = 1600;
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Traitement de l'image impossible.");
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.75)
    );
    if (!blob) {
      throw new Error("Traitement de l'image impossible.");
    }
    return {
      blob,
      type: "image/jpeg",
      name: file.name.replace(/\.[^.]+$/, "") + ".jpg",
      ext: "jpg",
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ReceiptUploader({
  expenseId,
  workspaceId,
}: {
  expenseId: string;
  workspaceId: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setState("busy");
    setMessage("Envoi en cours…");
    try {
      const p = await prepare(file);
      const path = `${workspaceId}/expenses/${expenseId}/${crypto.randomUUID()}.${p.ext}`;
      const supabase = createClient();
      const { error } = await supabase.storage
        .from("receipts")
        .upload(path, p.blob, { contentType: p.type });
      if (error) {
        throw new Error("Envoi refusé : " + error.message);
      }
      const res = await addAttachment(expenseId, path, p.name, p.type, p.blob.size);
      if (!res.ok) {
        throw new Error("Le fichier n'a pas pu être enregistré.");
      }
      setState("idle");
      setMessage("");
      router.refresh();
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "Échec de l'envoi.");
    }
  }

  return (
    <div>
      <label className="cursor-pointer text-sm font-medium text-terracotta">
        {state === "busy" ? "Envoi en cours…" : "Ajouter un justificatif"}
        <input
          type="file"
          accept="image/*,application/pdf"
          onChange={onPick}
          disabled={state === "busy"}
          className="sr-only"
        />
      </label>
      {state === "error" && (
        <p className="mt-1 text-sm text-terracotta-dark">{message}</p>
      )}
    </div>
  );
}

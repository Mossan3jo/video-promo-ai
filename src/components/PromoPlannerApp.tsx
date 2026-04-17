"use client";

import { useState } from "react";
import {
  buildGenerateUserMessage,
  buildRevisionUserMessage,
  type PlannerChatMessage,
} from "@/lib/generate-user-message";
import { matrixToCsvUtf8Bom, parseFirstGfmTable } from "@/lib/markdown-table-csv";
import { MarkdownResult } from "./MarkdownResult";

const DURATIONS = [15, 30, 60, 90, 120, 180] as const;

export function PromoPlannerApp() {
  const [productName, setProductName] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [appealPoints, setAppealPoints] = useState("");
  const [durationSec, setDurationSec] = useState<(typeof DURATIONS)[number]>(30);
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [loading, setLoading] = useState(false);
  const [resultMd, setResultMd] = useState<string | null>(null);
  const [conversationMessages, setConversationMessages] = useState<PlannerChatMessage[]>([]);
  const [revisionNotes, setRevisionNotes] = useState("");
  const [revisionError, setRevisionError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [csvDownloadError, setCsvDownloadError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCsvDownloadError(null);
    setRevisionError(null);
    if (!productName.trim()) {
      setError("商材・サービス名を入力してください。");
      return;
    }
    setLoading(true);
    setResultMd(null);
    setConversationMessages([]);
    setRevisionNotes("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: productName.trim(),
          targetAudience: targetAudience.trim(),
          appealPoints,
          durationSec,
          additionalInstructions: additionalInstructions.trim(),
        }),
      });
      const data = (await res.json()) as { markdown?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "生成に失敗しました。");
        return;
      }
      if (data.markdown) {
        const initialUser: PlannerChatMessage = {
          role: "user",
          content: buildGenerateUserMessage({
            productName: productName.trim(),
            targetAudience: targetAudience.trim(),
            appealPoints,
            durationSec,
            additionalInstructions: additionalInstructions.trim(),
          }),
        };
        const assistant: PlannerChatMessage = { role: "assistant", content: data.markdown };
        setConversationMessages([initialUser, assistant]);
        setResultMd(data.markdown);
      } else {
        setError("応答が空でした。");
      }
    } catch {
      setError("通信エラーが発生しました。");
    } finally {
      setLoading(false);
    }
  }

  async function handleRevisionSubmit() {
    setError(null);
    setCsvDownloadError(null);
    setRevisionError(null);
    if (!resultMd || conversationMessages.length < 2) {
      setRevisionError("会話履歴がありません。先に「構成案を生成する」で作成してください。");
      return;
    }
    const trimmed = revisionNotes.trim();
    if (!trimmed) {
      setRevisionError("修正・追加指示を入力してください。");
      return;
    }
    setLoading(true);
    try {
      const revisionUser: PlannerChatMessage = {
        role: "user",
        content: buildRevisionUserMessage(trimmed),
      };
      const messagesPayload = [...conversationMessages, revisionUser];
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: productName.trim(),
          targetAudience: targetAudience.trim(),
          appealPoints,
          durationSec,
          additionalInstructions: additionalInstructions.trim(),
          messages: messagesPayload,
        }),
      });
      const data = (await res.json()) as { markdown?: string; error?: string };
      if (!res.ok) {
        setRevisionError(data.error ?? "再生成に失敗しました。");
        return;
      }
      if (data.markdown) {
        const assistant: PlannerChatMessage = { role: "assistant", content: data.markdown };
        setConversationMessages([...messagesPayload, assistant]);
        setResultMd(data.markdown);
        setRevisionNotes("");
      } else {
        setRevisionError("応答が空でした。");
      }
    } catch {
      setRevisionError("通信エラーが発生しました。");
    } finally {
      setLoading(false);
    }
  }

  function handleDownloadCsv() {
    if (!resultMd) return;
    const rows = parseFirstGfmTable(resultMd);
    if (!rows?.length) {
      setCsvDownloadError(
        "構成案の表を検出できませんでした。Markdown の表形式で出力されているか確認してください。"
      );
      return;
    }
    setCsvDownloadError(null);
    const csv = matrixToCsvUtf8Bom(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const base = sanitizeFilename(productName.trim() || "構成案");
    a.href = url;
    a.download = `${base}_${formatDownloadStamp()}.csv`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-widest text-amber-700 dark:text-amber-400">
          Video treatment AI
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50">
          映像プロモーション構成案の自動生成
        </h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          商材情報と尺を入力すると、Claude が字コンテ形式の構成案（Markdown）を作成します。
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,380px)_1fr] lg:items-start">
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/50"
        >
          <div className="space-y-2">
            <label htmlFor="productName" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
              商材・サービス名
              <span className="ml-1 text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              id="productName"
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="例：〇〇マンション / 地域密着型クリニック"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-zinc-900 shadow-sm outline-none ring-amber-500/0 transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="targetAudience" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
              ターゲット層
              <span className="ml-1 text-xs font-normal text-zinc-500">（任意）</span>
            </label>
            <input
              id="targetAudience"
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="例：30代共働きファミリー"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-zinc-900 shadow-sm outline-none ring-amber-500/0 transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="appealPoints" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
              アピールしたいポイント・要望
            </label>
            <textarea
              id="appealPoints"
              value={appealPoints}
              onChange={(e) => setAppealPoints(e.target.value)}
              rows={6}
              placeholder="複数行で入力できます。例：駅徒歩3分、南向きバルコニー、子育て支援..."
              className="w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-zinc-900 shadow-sm outline-none ring-amber-500/0 transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              動画の想定尺
            </legend>
            <div className="flex flex-wrap gap-3">
              {DURATIONS.map((sec) => (
                <label
                  key={sec}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                    durationSec === sec
                      ? "border-amber-500 bg-amber-50 text-amber-950 dark:border-amber-500 dark:bg-amber-950/50 dark:text-amber-100"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="duration"
                    className="sr-only"
                    checked={durationSec === sec}
                    onChange={() => setDurationSec(sec)}
                  />
                  {sec}秒
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label
              htmlFor="additionalInstructions"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              AIへの追加指示（プロンプト）
              <span className="ml-1 text-xs font-normal text-zinc-500">
                （任意・トーン＆マナーや使ってほしい言葉など）
              </span>
            </label>
            <textarea
              id="additionalInstructions"
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              rows={4}
              placeholder="例：落ち着いたナレーション調／「暮らしが豊かになる」という言葉を必ず入れる、など"
              className="w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-zinc-900 shadow-sm outline-none ring-amber-500/0 transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          {error && (
            <p
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-3.5 text-sm font-semibold text-white shadow-md transition hover:from-amber-500 hover:to-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Spinner />
                生成中…
              </>
            ) : (
              "構成案を生成する"
            )}
          </button>
        </form>

        <section className="min-h-[320px] rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950/40">
          <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            生成結果
          </h2>
          {!resultMd && !loading && (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              左のフォームから条件を入力し、「構成案を生成する」を押すと、ここに Markdown が表示されます。
            </p>
          )}
          {loading && !resultMd && (
            <div className="flex flex-col items-center justify-center gap-4 py-16 text-zinc-500 dark:text-zinc-400">
              <Spinner className="h-10 w-10 border-2" />
              <p className="text-sm">Claude が構成案を作成しています…</p>
            </div>
          )}
          {resultMd && (
            <div className="space-y-6">
              <div className="relative max-h-[calc(100vh-12rem)] min-h-[200px] overflow-hidden rounded-xl">
                <div
                  className={`max-h-[calc(100vh-12rem)] overflow-y-auto pr-1 ${loading ? "pointer-events-none opacity-50" : ""}`}
                >
                  <MarkdownResult content={resultMd} />
                </div>
                {loading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-white/85 backdrop-blur-[2px] dark:bg-zinc-950/85">
                    <Spinner className="h-10 w-10 border-2" />
                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
                      修正を反映しています…
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900/50">
                <div className="border-b border-zinc-200 pb-5 dark:border-zinc-700">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    エクスポート
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadCsv}
                    disabled={loading}
                    className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    CSVでダウンロード
                  </button>
                  <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                    構成案の Markdown 表を UTF-8（BOM 付き）の CSV に変換します。Excel で文字化けしにくい形式です。
                  </p>
                  {csvDownloadError && (
                    <p
                      className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                      role="alert"
                    >
                      {csvDownloadError}
                    </p>
                  )}
                </div>

                <div className="pt-5">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    修正・再生成
                  </p>
                  <label
                    htmlFor="revisionNotes"
                    className="mb-2 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                  >
                    この構成案を修正する（追加指示）
                  </label>
                  <textarea
                    id="revisionNotes"
                    value={revisionNotes}
                    onChange={(e) => {
                      setRevisionNotes(e.target.value);
                      if (revisionError) setRevisionError(null);
                    }}
                    rows={4}
                    disabled={loading || conversationMessages.length < 2}
                    placeholder="例：2カット目の映像を「家族団らん」に差し替え／テロップを短くする、など"
                    className="mb-3 w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-zinc-900 shadow-sm outline-none ring-amber-500/0 transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 disabled:cursor-not-allowed disabled:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100 dark:disabled:bg-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => void handleRevisionSubmit()}
                    disabled={
                      loading ||
                      conversationMessages.length < 2 ||
                      !revisionNotes.trim()
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-600/40 bg-gradient-to-r from-amber-500/90 to-orange-600/90 px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:from-amber-500 hover:to-orange-500 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[240px]"
                  >
                    {loading ? (
                      <>
                        <Spinner />
                        再生成中…
                      </>
                    ) : (
                      "修正を反映して再生成"
                    )}
                  </button>
                  <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                    直前までの生成結果と会話を踏まえ、Claude が構成案を書き換えます。何度でも修正できます。
                  </p>
                  {revisionError && (
                    <p
                      className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                      role="alert"
                    >
                      {revisionError}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[/\\?%*:|"<>]/g, "-").replace(/\s+/g, "_").trim();
  return cleaned.slice(0, 80) || "promo-plan";
}

function formatDownloadStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function Spinner({ className = "h-5 w-5 border-[2.5px]" }: { className?: string }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full border-zinc-200 border-t-amber-600 animate-spin dark:border-zinc-600 dark:border-t-amber-400 ${className}`}
      aria-hidden
    />
  );
}

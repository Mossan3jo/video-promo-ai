import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import { NextRequest, NextResponse } from "next/server";
import {
  buildGenerateUserMessage,
  type PlannerChatMessage,
} from "@/lib/generate-user-message";
import { VIDEO_PROMO_SYSTEM_PROMPT } from "@/lib/system-prompt";

const DEFAULT_MODEL = "claude-3-5-sonnet-20241022";

const ALLOWED_DURATIONS = [15, 30, 60, 90, 120, 180] as const;

const MAX_MESSAGES = 40;
const MAX_MESSAGE_CHARS = 120_000;

export type GenerateRequestBody = {
  productName: string;
  targetAudience?: string;
  appealPoints: string;
  durationSec: (typeof ALLOWED_DURATIONS)[number];
  additionalInstructions?: string;
  /** 会話履歴（初回は省略。修正時は user→assistant→…→user で末尾がユーザーの修正指示） */
  messages?: PlannerChatMessage[];
};

function parseMessages(raw: unknown): PlannerChatMessage[] | null {
  if (raw === undefined || raw === null) return null;
  if (!Array.isArray(raw)) return null;
  const out: PlannerChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    out.push({ role, content });
  }
  return out.length > 0 ? out : null;
}

function validatePlannerMessages(msgs: PlannerChatMessage[]): boolean {
  if (msgs.length > MAX_MESSAGES) return false;
  if (msgs[0].role !== "user") return false;
  if (msgs[msgs.length - 1].role !== "user") return false;
  for (let i = 0; i < msgs.length; i++) {
    const c = msgs[i].content;
    if (typeof c !== "string" || !c.trim()) return false;
    if (c.length > MAX_MESSAGE_CHARS) return false;
    if (i > 0 && msgs[i].role === msgs[i - 1].role) return false;
  }
  return true;
}

function toAnthropicMessages(msgs: PlannerChatMessage[]): MessageParam[] {
  return msgs.map((m) => ({
    role: m.role,
    content: m.content,
  }));
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "サーバーに ANTHROPIC_API_KEY が設定されていません。" },
      { status: 500 }
    );
  }

  let body: GenerateRequestBody;
  try {
    body = (await req.json()) as GenerateRequestBody;
  } catch {
    return NextResponse.json({ error: "リクエスト本文が不正です。" }, { status: 400 });
  }

  const productName = typeof body.productName === "string" ? body.productName.trim() : "";

  const rawDuration = body.durationSec;
  const duration = ALLOWED_DURATIONS.find((d) => d === rawDuration);
  if (duration === undefined) {
    return NextResponse.json({ error: "動画の想定尺が不正です。" }, { status: 400 });
  }

  const parsedMessages = parseMessages(body.messages);
  const useThread = parsedMessages !== null;

  if (!useThread && !productName) {
    return NextResponse.json({ error: "商材・サービス名は必須です。" }, { status: 400 });
  }

  if (useThread && !validatePlannerMessages(parsedMessages)) {
    return NextResponse.json(
      { error: "会話履歴（messages）の形式が不正です。user と assistant が交互で、先頭・末尾が user になるようにしてください。" },
      { status: 400 }
    );
  }

  const model =
    process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;

  const client = new Anthropic({ apiKey });

  const messagesPayload: MessageParam[] = useThread
    ? toAnthropicMessages(parsedMessages)
    : [
        {
          role: "user",
          content: buildGenerateUserMessage({
            productName,
            targetAudience:
              typeof body.targetAudience === "string" ? body.targetAudience : "",
            appealPoints:
              typeof body.appealPoints === "string" ? body.appealPoints : "",
            durationSec: duration,
            additionalInstructions:
              typeof body.additionalInstructions === "string"
                ? body.additionalInstructions
                : "",
          }),
        },
      ];

  try {
    const message = await client.messages.create({
      model,
      max_tokens: 8192,
      system: VIDEO_PROMO_SYSTEM_PROMPT,
      messages: messagesPayload,
    });

    const textBlocks = message.content.filter((b) => b.type === "text") as Array<{
      type: "text";
      text: string;
    }>;
    const markdown = textBlocks.map((b) => b.text).join("\n").trim();

    if (!markdown) {
      return NextResponse.json(
        { error: "モデルからテキストが返されませんでした。" },
        { status: 502 }
      );
    }

    return NextResponse.json({ markdown });
  } catch (e: unknown) {
    const message =
      e instanceof Error ? e.message : "Claude API の呼び出しに失敗しました。";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

/** API / クライアントで共有する会話メッセージ（Claude messages 用） */
export type PlannerChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type GenerateUserMessageInput = {
  productName: string;
  targetAudience?: string;
  appealPoints: string;
  durationSec: number;
  additionalInstructions?: string;
};

export function buildGenerateUserMessage(input: GenerateUserMessageInput): string {
  const lines = [
    "以下の条件で映像プロモーションの構成案（字コンテ）を作成してください。",
    "",
    `商材・サービス名: ${input.productName}`,
    `動画の想定尺: ${input.durationSec}秒`,
  ];
  if (input.targetAudience?.trim()) {
    lines.push(`ターゲット層: ${input.targetAudience.trim()}`);
  }
  lines.push("", "アピールしたいポイント・要望:", input.appealPoints.trim() || "（特になし）");
  if (input.additionalInstructions?.trim()) {
    lines.push(
      "",
      "【ユーザーより追加指示（トーン＆マナー、使用してほしい言葉など）】",
      input.additionalInstructions.trim()
    );
  }
  return lines.join("\n");
}

export function buildRevisionUserMessage(revisionInstructions: string): string {
  return [
    "これまでの会話にある「直前の構成案（Markdown）」を踏まえ、以下の修正指示に従って構成案全体を改稿してください。",
    "システムプロンプトで定められた出力形式（【タイトル】【コンセプト】【構成案（コンテ表）】および表の列構成）を守り、前置き・後書き・説明文は出力しないでください。",
    "",
    "【修正指示（追加）】",
    revisionInstructions.trim(),
  ].join("\n");
}

/**
 * Claude-specific brevity reinforcement.
 *
 * Claude models tend toward explanatory responses. The rules live only in
 * ~/.pi/agent/AGENTS.md <communication_style>; this appends a one-line reminder
 * at the end of the prompt (recency) for Claude providers only.
 *
 * Claude also drifts into the language of a long history (French logs, drafts,
 * earlier replies). Each request tags the latest user message with a reply-
 * language reminder; it is not saved to the session.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const CLAUDE_BREVITY = `

Reminder: follow <communication_style> strictly, including its examples. Result first, no headings in short replies, no explanation of why unless asked.
`;

const LANGUAGE_REMINDER =
	"\n\n(Reminder: reply in the language of this message, not the language of logs, files, drafts or earlier replies.)";

const isClaude = (ctx: { model?: { provider?: unknown } }) => {
	const provider = String(ctx.model?.provider ?? "").toLowerCase();
	return provider === "anthropic" || provider === "claude-code";
};

export default function (pi: ExtensionAPI) {
	pi.on("before_agent_start", async (event, ctx) => {
		if (!isClaude(ctx)) return;
		return { systemPrompt: event.systemPrompt + CLAUDE_BREVITY };
	});

	pi.on("context", async (event, ctx) => {
		if (!isClaude(ctx)) return;
		const messages = event.messages as any[];
		for (let i = messages.length - 1; i >= 0; i--) {
			const m = messages[i];
			if (m?.role !== "user") continue;
			if (typeof m.content === "string") m.content += LANGUAGE_REMINDER;
			else if (Array.isArray(m.content)) m.content.push({ type: "text", text: LANGUAGE_REMINDER.trim() });
			else return;
			return { messages };
		}
	});
}

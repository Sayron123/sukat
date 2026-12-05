"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Icon, type IconName } from "@/components/icons";
import { SukatMascot } from "@/components/sukat-mascot";
import { PageHeader, headerIconClass } from "@/components/page-header";
import { GhostButton, Loading } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import type { ChatData, ChatOut, ChatRole } from "@/lib/types";

import { ChatDataView, basisLine } from "./chat-data";

const SUGGESTIONS: { q: string; icon: IconName }[] = [
  { q: "Top product this week", icon: "trend" },
  { q: "Best seller this month", icon: "star" },
  { q: "What’s low on stock?", icon: "filter" },
  { q: "Sales today vs yesterday", icon: "bars" },
];
const STORAGE_KEY = "sukat-chat";
const HISTORY = 10; // the server only reads the last 10 messages anyway
const MAX_CHARS = 2000;

type Message = { id: string; role: ChatRole; content: string; data?: ChatData | null };
type Status = { name: "idle" } | { name: "loading" } | { name: "error"; message: string };

const noopSubscribe = () => () => {};

/**
 * Ask Sukat tab. The conversation lives in this browser tab only (sessionStorage): it is sent
 * with each question and never saved on the server.
 */
export function ChatScreen() {
  // Render the chat only in the browser, so the saved conversation can be read on the
  // first render without a server/client mismatch.
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return ready ? <Chat /> : <Loading />;
}

function loadSaved(): Message[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]") as unknown;
    return Array.isArray(saved) ? (saved as Message[]) : [];
  } catch {
    return [];
  }
}

function Chat() {
  const [messages, setMessages] = useState<Message[]>(loadSaved);
  const [status, setStatus] = useState<Status>({ name: "idle" });
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // storage full or blocked: the chat still works for this visit
    }
  }, [messages]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  /** Send the conversation (ending with the user's question) and add the answer. */
  async function request(conversation: Message[]) {
    setStatus({ name: "loading" });
    try {
      const out = await api<ChatOut>("insights/chat", {
        method: "POST",
        body: JSON.stringify({
          messages: conversation.slice(-HISTORY).map(({ role, content }) => ({ role, content })),
        }),
      });
      setMessages([
        ...conversation,
        { id: crypto.randomUUID(), role: "assistant", content: out.answer, data: out.data },
      ]);
      setStatus({ name: "idle" });
    } catch (e) {
      setStatus({
        name: "error",
        message: e instanceof ApiError ? e.message : "Couldn’t reach the assistant. Check your connection.",
      });
    }
  }

  function ask(question: string) {
    const q = question.trim().slice(0, MAX_CHARS);
    if (!q || status.name === "loading") return;
    const conversation: Message[] = [...messages, { id: crypto.randomUUID(), role: "user", content: q }];
    setMessages(conversation);
    setText("");
    void request(conversation);
  }

  function newChat() {
    setMessages([]);
    setStatus({ name: "idle" });
  }

  const empty = messages.length === 0 && status.name === "idle";

  return (
    <>
      <PageHeader
        eyebrow="Your store assistant"
        title="Ask Sukat"
        action={
          messages.length > 0 && (
            <button type="button" onClick={newChat} aria-label="New chat" className={headerIconClass}>
              <Icon name="plus" size={24} />
            </button>
          )
        }
      />

      {empty ? (
        // Centered in the space between the header and the question bar (and the offline
        // banner, when it shows).
        <div className="flex min-h-[calc(100dvh-var(--offline-h,0px)-var(--ruler-h,0px)-108px-var(--nav-h,0px)-104px)] flex-col items-center justify-center pb-2 text-center">
          <SukatMascot motion="wave" size={150} glow alt="" className="mx-auto mb-2" />
          <h2 className="text-2xl leading-tight font-extrabold text-text">What do you want to know?</h2>
          <p className="mx-auto mt-2 mb-5 max-w-75 text-[15px] leading-normal text-muted">
            I answer from your sales, products and stock records.
          </p>
          <div className="w-full text-left" role="group" aria-labelledby="try-asking">
            <p id="try-asking" className="mb-2 px-0.5 text-xs font-bold tracking-[0.06em] text-muted uppercase">
              Try asking
            </p>
            <div className="stagger grid grid-cols-2 gap-2">
              {SUGGESTIONS.map(({ q, icon }) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => ask(q)}
                  className="flex min-h-14 items-center gap-2.5 rounded-card border border-border bg-surface px-3 py-2.5 text-left text-sm leading-snug font-bold text-text press hover:bg-border/40"
                >
                  <Icon name={icon} size={18} className="text-accent-text" />
                  <span>{q}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5" aria-live="polite">
          {messages.map((m) =>
            m.role === "user" ? (
              <p
                key={m.id}
                className="max-w-[80%] self-end rounded-[16px_16px_4px_16px] bg-text px-3.5 py-3 text-sm whitespace-pre-wrap text-inverse"
              >
                {m.content}
              </p>
            ) : (
              <Answer key={m.id} message={m} />
            ),
          )}
          {status.name === "loading" && (
            <div role="status" className="flex items-center gap-2 self-start motion-safe:animate-pop-in">
              <SukatMascot motion="thinking" size={72} alt="" />
              <span className="rounded-[16px_16px_16px_4px] bg-surface px-3.5 py-2.5 text-sm text-muted">
                Sukat is thinking…
              </span>
            </div>
          )}
          {status.name === "error" && (
            <AnswerCard>
              <p role="alert" className="text-red">
                {status.message}
              </p>
              <GhostButton type="button" className="mt-3 w-full" onClick={() => void request(messages)}>
                Retry
              </GhostButton>
            </AnswerCard>
          )}
          {/* Scrolled into view on each message; the margin keeps it above the input bar. */}
          <div ref={end} style={{ scrollMarginBottom: "calc(var(--nav-h, 0px) + 82px)" }} />
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(text);
        }}
        className="fixed inset-x-0 bottom-[var(--nav-h,0px)] z-10 bg-background"
      >
        <div className="mx-auto max-w-lg px-4 py-3">
          <div className="flex h-14 items-center gap-2 rounded-[28px] border-[1.5px] border-line bg-surface pr-1.5 pl-4 transition-colors duration-150 focus-within:border-text">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MAX_CHARS}
              placeholder="Ask about your store…"
              aria-label="Your question"
              enterKeyHint="send"
              className="min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-muted"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!text.trim() || status.name === "loading"}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-white transition-[background-color,color,transform] duration-150 hover:bg-accent-pressed active:scale-[.94] disabled:bg-border disabled:text-muted disabled:active:scale-100"
            >
              <Icon name="up" size={20} />
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

function AnswerCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 text-sm">
      <p className="mb-2 flex items-center gap-1.5 text-text">
        <Icon name="sukat" size={18} />
        <b>Sukat AI</b>
      </p>
      {children}
    </div>
  );
}

function Answer({ message }: { message: Message }) {
  const basis = message.data ? basisLine(message.data) : null;
  return (
    <AnswerCard>
      <p className="leading-[1.55] whitespace-pre-wrap text-text">{message.content}</p>
      {message.data && <ChatDataView data={message.data} />}
      {basis && <small className="mt-3 block text-[13px] text-subtle">{basis}</small>}
    </AnswerCard>
  );
}

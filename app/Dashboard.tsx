"use client";

import { useRef, useState } from "react";
import { ArrowUp, BookOpen, FileText, Layers, Plus, X } from "lucide-react";
import { base, useItems } from "@/lib/use-items";

type Doc = { title: string; body: string };
type Turn = { id: string; question: string; source: string | null; excerpt: string | null };

export default function Dashboard({ lang, library }: { lang: "ru" | "en"; library: Doc[] }) {
  const en = lang === "en";
  const { items, sync, pending, error } = useItems<{ turns: Turn[]; documents: Doc[] }>(en);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<Doc | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const turns = items[0]?.turns ?? [];
  const docs = [...(items[0]?.documents ?? []), ...library];

  function open(doc: Doc | null) {
    setSource(doc);
    modal.current?.showModal();
  }

  async function ask(question: string) {
    setQuery(question);
    if (await sync({ question, language: lang })) setQuery("");
  }

  return <main lang={lang}>
    <header>
      <strong><Layers aria-hidden />Brief AI</strong>
      <a href={base + (en ? "/?lang=ru" : "/?lang=en")}>{en ? "RU" : "EN"}</a>
    </header>
    <div className="layout">
      <section>
        <h1>{en ? "Ask the studio" : "Спросите студию"}</h1>
        <p>{en ? "Find an excerpt in the studio library or add your own text." : "Найдите ответ в документах студии или добавьте свой текст."}</p>
        <form className="ask" onSubmit={e => { e.preventDefault(); void ask(query); }}>
          <textarea aria-label={en ? "Question" : "Вопрос"} value={query} required minLength={2} maxLength={300}
            placeholder={en ? "What do we need to start a project?" : "Что нужно для запуска проекта?"}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }} />
          <button disabled={pending || query.trim().length < 2} aria-label={en ? "Send" : "Отправить"}><ArrowUp /></button>
        </form>
        <div className="suggestions">{library.map(doc =>
          <button key={doc.title} disabled={pending} onClick={() => ask(doc.body.split("?")[0] + "?")}>{doc.title}</button>)}</div>
        {error && <p role="alert">{error}</p>}
        <div aria-live="polite">
          {pending && <p>{en ? "Searching…" : "Ищу в документах…"}</p>}
          {turns.map(turn => <article key={turn.id}>
            <h2>{turn.question}</h2>
            <p>{turn.excerpt || (en ? "No close match. Rephrase or add a document." : "Подходящего фрагмента нет. Уточните вопрос или добавьте документ.")}</p>
            {turn.source && turn.excerpt && <button onClick={() => open(docs.find(d => d.title === turn.source && d.body.includes(turn.excerpt!)) ?? {title: turn.source!, body: turn.excerpt!})}>
              <FileText size={16} />{turn.source}
            </button>}
          </article>)}
        </div>
      </section>
      <aside>
        <h2><BookOpen size={20} />{en ? "Knowledge base" : "База знаний"}</h2>
        {docs.map((doc, index) => <button className="doc" key={index} onClick={() => open(doc)}><FileText size={17} />{doc.title}</button>)}
        <button className="add" onClick={() => open(null)}><Plus size={17} />{en ? "Add text" : "Добавить текст"}</button>
        <p>{en ? "Local MiniLM search · Sample studio documents. Browser access lasts 30 days." : "Локальный поиск MiniLM · Пример документов студии. Доступ из этого браузера на 30 дней."}</p>
      </aside>
    </div>
    <dialog ref={modal}>
      <button className="close" aria-label={en ? "Close" : "Закрыть"} onClick={() => modal.current?.close()}><X /></button>
      {source ? <><h2>{source.title}</h2><p>{source.body}</p></> :
        <form onSubmit={async e => {
          e.preventDefault();
          const form = e.currentTarget;
          if (await sync(Object.fromEntries(new FormData(form)))) {
            form.reset();
            modal.current?.close();
          }
        }}>
          <h2>{en ? "New document" : "Новый документ"}</h2>
          <p>{en ? "Use public text. Search covers the latest 8 texts and up to 100 passages. Data stays on this server." :
            "Используйте публичный текст. Поиск охватывает последние 8 текстов и до 100 фрагментов. Данные хранятся на сервере."}</p>
          <label>{en ? "Title" : "Название"}<input name="title" required maxLength={90} /></label>
          <label>{en ? "Text" : "Текст"}<textarea name="body" rows={6} minLength={10} maxLength={3500} required /></label>
          {error && <p role="alert">{error}</p>}
          <button className="add" disabled={pending}>{en ? "Save" : "Сохранить"}</button>
        </form>}
    </dialog>
  </main>;
}

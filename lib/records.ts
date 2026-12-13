import { z } from "zod";
import { db } from "./db";

const input = z.union([
  z.object({ title: z.string().trim().min(1).max(90), body: z.string().trim().min(10).max(3500) }),
  z.object({ question: z.string().trim().min(2).max(300), language: z.enum(["ru", "en"]) }),
]);

export const library = {
  ru: [
    {title:"Бриф на разработку", body:"Что нужно для запуска проекта? В брифе укажите цель сайта, аудиторию и главное действие посетителя. Приложите логотип, тексты, фотографии и примеры сайтов, которые вам нравятся."},
    {title:"Согласование дизайна", body:"Как отправить правки по дизайну? Соберите комментарии в одном документе. Для каждой правки укажите экран, приложите снимок и опишите ожидаемый результат. Отправьте документ менеджеру проекта."},
    {title:"Проверка перед публикацией", body:"Что проверить перед публикацией сайта? Отправьте тестовую заявку, убедитесь, что она попала в CRM. Проверьте мобильную версию, ссылки и настройки индексации."},
  ],
  en: [
    {title:"Project brief", body:"What do we need to start a project? Specify the website goal, target audience and main visitor action. Attach your logo, copy, photos and reference sites."},
    {title:"Design review", body:"How do I submit design feedback? Collect comments in one document. Include the screen, a screenshot and the expected result for each change. Send it to the project manager."},
    {title:"Launch checklist", body:"What should I check before publishing a website? Submit a test inquiry and check that it reaches the CRM. Review mobile layouts, links and indexing settings."},
  ],
};

export async function save(owner: string, body: unknown) {
  const data = input.parse(body);
  if ("title" in data) {
    await db.document.create({ data: { ...data, owner } });
    return true;
  }
  const docs = await documents(owner);
  const passages = [...docs, ...library[data.language]].flatMap(doc =>
    doc.body.split(/\n+/).map(line => line.trim()).filter(Boolean)
      .flatMap(line => line.match(/.{1,380}(?:\s|$)|.{1,380}/gu) ?? [])
      .map(text => ({ title: doc.title, text })));
  const rows = passages.slice(0, 100);
  const response = await fetch("http://127.0.0.1:7315/rank", {
    method: "POST", body: JSON.stringify([data.question, ...rows.map(row => row.title + ". " + row.text)]),
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error("Search unavailable");
  const match = rows[z.int().parse(await response.json())];
  await db.turn.create({ data: { owner, question: data.question, source: match?.title, excerpt: match?.text } });
  return true;
}

function documents(owner: string) {
  return db.document.findMany({ where: { owner }, orderBy: { createdAt: "desc" }, take: 8,
    select: { title: true, body: true } });
}

export async function list(owner: string) {
  const turns = await db.turn.findMany({ where: { owner }, orderBy: { createdAt: "desc" }, take: 30, omit: { owner: true } });
  return [{ turns, documents: await documents(owner) }];
}

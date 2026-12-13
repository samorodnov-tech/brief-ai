import Dashboard from "./Dashboard";
import { library } from "@/lib/records";

export default async function Page({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = (await searchParams).lang === "en" ? "en" : "ru";
  return <Dashboard lang={lang} library={library[lang]} />;
}

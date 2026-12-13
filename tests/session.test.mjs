import test from "node:test";
import assert from "node:assert/strict";

test("Search, validation and session isolation", async () => {
  const url = (process.env.APP_URL || "http://localhost:3000") + "/api/items";
  const start = await fetch(url);
  const cookie = start.headers.get("set-cookie").split(";")[0];
  const post = (body) => fetch(url, {
    method: "POST", headers: {cookie, "Content-Type":"application/json"}, body: JSON.stringify(body)
  });
  assert.equal((await post({question:"",language:"ru"})).status,400);
  const ask = async question => (await (await post({question,language:"ru"})).json())[0].turns[0];
  assert.equal((await ask("Какова масса планеты Юпитер?")).source, null);
  const body = "Адрес офиса студии — улица Примерная, дом 10.";
  assert.equal((await post({title:"Office",body})).status,200);
  assert.equal((await ask("Какой адрес офиса студии?")).excerpt,body);
  assert.deepEqual(await (await fetch(url)).json(),[{turns:[],documents:[]}]);
});

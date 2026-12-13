# Brief AI

Поиск по базе знаний веб-студии на русском и английском. Проект портфолио Никиты, реализация при участии OpenAI Codex.

## Запуск
Нужны Node.js 22.12+, Python 3.11 и отдельная пустая база PostgreSQL 17. Выполните в каталоге проекта и укажите подключение к базе в .env перед db:setup.

```sh
npm ci
cp .env.example .env
npm run db:setup
python3 -m venv .venv
.venv/bin/pip install numpy onnxruntime==1.22.1 tokenizers==0.21.4
mkdir -p model
base=https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/main
curl -fL "$base/onnx/model_quantized.onnx" -o model/model.onnx
curl -fL "$base/tokenizer.json" -o model/tokenizer.json
.venv/bin/python search.py
```

В другом терминале выполните npm run dev и откройте http://localhost:3000. При работающих сервисах выполните npm test. Тест создаёт отдельную сессию и тестовые записи.

## Устройство и ограничения
app/Dashboard.tsx отвечает за интерфейс. lib/records.ts выбирает последние 8 документов сессии и встроенные инструкции, передаёт до 100 фрагментов в search.py. Модель MiniLM сравнивает векторы по косинусному сходству и возвращает индекс при оценке от 0.4. Порог экспериментальный, возможны ошибки. Ответ цитирует текст источника без генерации.

Используйте только вымышленные данные. В PostgreSQL остаются документы и вопросы даже после окончания сессии. В интерфейсе видны последние 30 вопросов. Перед публичным запуском нужны авторизация, правила хранения, ограничение запросов и контроль доступа. Файлы модели и секреты в Git не входят.

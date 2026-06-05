# CleanCRM Sheets

Мини CRM для химчистки: Next.js + Vercel + Google Sheets.

## Что умеет

- вход в админку по паролю;
- создание заказов;
- список заказов;
- поиск по клиенту, телефону, номеру, вещи и статусу;
- смена статуса заказа;
- удаление заказа;
- хранение данных в Google Sheets.

## Структура таблицы

Приложение само создаёт лист `Orders` и заголовки:

```text
id, createdAt, clientName, phone, item, service, price, paid, dueDate, status, comment
```

## Переменные окружения

Создай в Vercel такие переменные:

```env
ADMIN_PASSWORD=твой_пароль
GOOGLE_SHEET_ID=id_таблицы_google_sheets
GOOGLE_SERVICE_ACCOUNT_JSON_BASE64=base64_ключа_service_account
```

## Как получить GOOGLE_SHEET_ID

Открой Google Sheets. В адресе будет примерно так:

```text
https://docs.google.com/spreadsheets/d/GOOGLE_SHEET_ID/edit
```

Скопируй часть между `/d/` и `/edit`.

## Как подключить Google Sheets

1. Создай проект в Google Cloud.
2. Включи Google Sheets API.
3. Создай Service Account.
4. Скачай JSON-ключ.
5. Открой Google Sheet и дай доступ email service account, например:

```text
cleancrm@project-id.iam.gserviceaccount.com
```

6. Преврати JSON-ключ в base64.

На macOS/Linux:

```bash
base64 -i service-account.json | pbcopy
```

На Windows PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("service-account.json")) | Set-Clipboard
```

Вставь результат в переменную `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64`.

## Локальный запуск

```bash
npm install
cp .env.example .env.local
npm run dev
```

Открой:

```text
http://localhost:3000
```

## Деплой на Vercel

1. Создай новый репозиторий на GitHub.
2. Загрузи все файлы проекта.
3. В Vercel нажми New Project.
4. Выбери репозиторий.
5. Добавь переменные окружения.
6. Нажми Deploy.

## Важно

Google Sheets подходит для MVP. Когда заказов станет много, лучше перейти на PostgreSQL/Supabase.

# AI Doc Agent v4

Proyecto nuevo desde cero para:
- Leer `pdf`, `txt`, `docx`, `xlsx/xls`.
- Extraer `objetivo`, `actores`, `requisitos` (Agente 1).
- Generar historias de usuario con trazabilidad `1 historia -> N requisitos` (Agente 2).
- Exportar salida en Excel.
- UI web simple + commit Git desde la app.

## Arranque

1. `npm install`
2. `copy .env.example .env`
3. `npm run api`
4. Abre `http://localhost:3000`

## Endpoints

- `POST /analyze` (multipart `file`)
- `GET /runs`
- `GET /runs/:runId`
- `POST /runs/:runId/git-commit`

## Salidas

Cada run guarda:
- `outputs/<base>.requirements.json`
- `outputs/<base>.stories.json`
- `outputs/<base>.run.json`
- `outputs/<base>.output.xlsx`

El Excel tiene hojas:
- `Resumen`
- `Actores`
- `Requisitos`
- `Historias`
- `Trazabilidad`
- `Metricas`

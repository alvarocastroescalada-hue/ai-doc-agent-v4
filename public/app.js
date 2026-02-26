const ui = {
  analyzeForm: document.getElementById("analyze-form"),
  file: document.getElementById("file"),
  analyzeResult: document.getElementById("analyze-result"),
  refreshRuns: document.getElementById("refresh-runs"),
  runsBody: document.getElementById("runs-body")
};

boot();

function boot() {
  bind();
  loadRuns();
}

function bind() {
  ui.refreshRuns.addEventListener("click", loadRuns);
  ui.analyzeForm.addEventListener("submit", onAnalyze);
}

async function onAnalyze(e) {
  e.preventDefault();
  const file = ui.file.files?.[0];
  if (!file) return;

  const data = new FormData();
  data.append("file", file);

  setText(ui.analyzeResult, "Ejecutando...");

  try {
    const res = await fetch("/analyze", { method: "POST", body: data });
    const json = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(json));
    setText(ui.analyzeResult, JSON.stringify(json, null, 2));
    await loadRuns();
  } catch (error) {
    setText(ui.analyzeResult, String(error));
  }
}

async function loadRuns() {
  try {
    const res = await fetch("/runs");
    const data = await res.json();
    const runs = Array.isArray(data?.runs) ? data.runs : [];
    renderRuns(runs);
  } catch (error) {
    ui.runsBody.innerHTML = `<tr><td colspan="5">${escapeHtml(String(error))}</td></tr>`;
  }
}

function renderRuns(runs) {
  if (runs.length === 0) {
    ui.runsBody.innerHTML = "<tr><td colspan=\"5\">Sin runs</td></tr>";
    return;
  }

  ui.runsBody.innerHTML = runs.map((run) => {
    const excel = run?.outputs?.excel
      ? `<a href="/${escapeHtml(run.outputs.excel).replaceAll('\\', '/')}" target="_blank">Descargar</a>`
      : "-";

    const gitBtn = run.status === "completed"
      ? `<button data-commit="${escapeHtml(run.runId)}">Commit</button>`
      : "-";

    return `
      <tr>
        <td>${escapeHtml(run.runId)}</td>
        <td>${escapeHtml(run.status)}</td>
        <td>${escapeHtml(run.inputFile || "-")}</td>
        <td>${excel}</td>
        <td>${gitBtn}</td>
      </tr>
    `;
  }).join("");

  for (const button of ui.runsBody.querySelectorAll("button[data-commit]")) {
    button.addEventListener("click", async () => {
      const runId = button.getAttribute("data-commit");
      if (!runId) return;
      button.disabled = true;
      button.textContent = "Commit...";
      try {
        const res = await fetch(`/runs/${encodeURIComponent(runId)}/git-commit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({})
        });
        const json = await res.json();
        if (!res.ok) throw new Error(JSON.stringify(json));
        alert(`Commit ejecutado para ${runId}`);
      } catch (error) {
        alert(`Error en commit: ${error}`);
      } finally {
        button.disabled = false;
        button.textContent = "Commit";
      }
    });
  }
}

function setText(node, value) {
  node.textContent = value || "";
}

function escapeHtml(text) {
  return String(text || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

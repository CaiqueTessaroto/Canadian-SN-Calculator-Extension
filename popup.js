
const examples = {
  sn1: "00262425190075J087",
  sn2: "102205022B210008",
  sn3: "154832218260236 & 1141E025729F075",
  sn4: "A5B821200281J000",
  sn5: "00185922330082J0"
};

const typeSelect = document.getElementById("snType");
const serialInput = document.getElementById("serialNumber");
const hint = document.getElementById("formatHint");
const result = document.getElementById("result");
const resultValue = result.querySelector(".result-value");
const resultNote = result.querySelector(".result-note");

// Atualiza o exemplo conforme o formato selecionado
function updateExample() {
  hint.textContent = `Exemplo: ${examples[typeSelect.value]}`;
}

// Carrega a última seleção salva
async function loadSelection() {
  const saved = await chrome.storage.local.get("snType");

  if (saved.snType && examples[saved.snType]) {
    typeSelect.value = saved.snType;
  }

  updateExample();
}

// Salva a seleção sempre que o usuário alterar o dropdown
typeSelect.addEventListener("change", async () => {
  updateExample();

  await chrome.storage.local.set({
    snType: typeSelect.value
  });
});

// Inicializa a seleção
loadSelection();

function decodeManufacturingDate(serialNumber, format) {
  switch (format) {
    case "sn1":
      return decodeSn1Date(serialNumber);

    case "sn2":
      return decodeSn2Date(serialNumber);

    case "sn3":
      return decodeSn3Date(serialNumber);

    case "sn4":
      return decodeSn4Date(serialNumber);

    case "sn5":
      return decodeSn5Date(serialNumber);

    default:
      return null;
  }
}

function showResult(value, note, isError = false) {
  result.classList.toggle("error", isError);
  resultValue.textContent = value;
  resultNote.textContent = note;
}

document.getElementById("searchBtn").addEventListener("click", () => {
  const sn = serialInput.value.trim().toUpperCase();
  const format = typeSelect.value;

  if (!sn) {
    showResult(
      "Informe um número de série",
      "Digite o SN antes de realizar a consulta.",
      true
    );
    serialInput.focus();
    return;
  }

  const manufacturingDate = decodeManufacturingDate(sn, format);

  if (!manufacturingDate) {
    showResult(
      "Data não identificada",
      "Não foi possível identificar a data de fabricação. Verifique se o número de série foi digitado corretamente e se o formato selecionado corresponde ao equipamento."
    );
    return;
  }

  showResult(
    manufacturingDate,
    "Data de fabricação identificada com sucesso."
  );
});

serialInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    document.getElementById("searchBtn").click();
  }
});

document.getElementById("pasteBtn").addEventListener("click", async () => {
  try {
    serialInput.value = await navigator.clipboard.readText();
    serialInput.focus();
  } catch {
    showResult(
      "Não foi possível colar",
      "Permita o acesso à área de transferência ou cole o SN manualmente.",
      true
    );
  }
});

// Tema
const themeToggle = document.getElementById("themeToggle");

async function loadTheme() {
  const saved = await chrome.storage.local.get("theme");
  const theme = saved.theme || "light";

  document.documentElement.dataset.theme = theme;
}

themeToggle.addEventListener("click", async () => {
  const currentTheme = document.documentElement.dataset.theme;
  const newTheme = currentTheme === "dark" ? "light" : "dark";

  document.documentElement.dataset.theme = newTheme;

  await chrome.storage.local.set({
    theme: newTheme
  });
});

// Inicialização
loadTheme();

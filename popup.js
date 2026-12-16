
const examples = {
  sn1: "00262425190075J087",
  sn2: "154832218260236 & 1141E025729F075",
  sn3: "A5B821200281J000",
  sn4: "00185922330082J0",
  sn5: "102205022B210008"
};

const typeSelect = document.getElementById("snType");
const serialInput = document.getElementById("serialNumber");
const hint = document.getElementById("formatHint");
const result = document.getElementById("result");
const resultValue = result.querySelector(".result-value");
const resultNote = result.querySelector(".result-note");
const resultSN = document.getElementById("resultSN");

const searchBtn = document.getElementById("searchBtn");

// Atualiza o exemplo conforme o formato selecionado
function updateExample() {
  hint.textContent = `Exemplo: ${examples[typeSelect.value]}`;
}

// Salva os dados atuais
async function saveData(data) {
  await chrome.storage.local.set(data);
}

// Restaura os últimos dados salvos
async function loadSelection() {
  const saved = await chrome.storage.local.get([
    "snType",
    "serialNumber",
    "lastResult",
    "lastNote",
    "lastError"
  ]);

  if (saved.snType && examples[saved.snType]) {
    typeSelect.value = saved.snType;
  }

  //if (saved.serialNumber) {
  //  serialInput.value = saved.serialNumber;
  //}

  updateExample();

  // Restaura o último resultado
  if (saved.lastResult) {
    showResult(
      saved.lastResult,
      saved.lastNote || "",
      saved.lastError || false,
      saved.serialNumber || ""
    );
  }
}

// Salva o formato selecionado
typeSelect.addEventListener("change", async () => {
  updateExample();

  await saveData({
    snType: typeSelect.value
  });
});


// Inicializa
loadSelection();

// Decodificação conforme o formato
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

// Exibe e salva o resultado
async function showResult(value, note, isError = false, sn = "") {
  result.classList.toggle("error", isError);

  resultValue.textContent = value;
  resultNote.textContent = note;
  resultSN.textContent = sn ? `SN: ${sn}` : "";

  await saveData({
    lastResult: value,
    lastNote: note,
    lastError: isError,
    lastSN: sn
  });
}

// Realiza a consulta
searchBtn.addEventListener("click", async () => {
  const sn = serialInput.value.trim().toUpperCase();
  const format = typeSelect.value;

  if (!sn) {
    await showResult(
      "Informe um número de série",
      "Digite o SN antes de realizar a consulta.",
      true
    );

    serialInput.focus();
    return;
  }

  // Salva o SN atualizado
  serialInput.value = sn;

  await saveData({
    serialNumber: sn,
    snType: format
  });

  const manufacturingDate = decodeManufacturingDate(sn, format);

  if (!manufacturingDate) {
    await showResult(
      "Data não identificada",
      "Não foi possível identificar a data de fabricação. Verifique se o número de série foi digitado corretamente e se o formato selecionado corresponde ao equipamento."
    );
    return;
  }

  await showResult(
    manufacturingDate,
    "Data de fabricação identificada com sucesso.",
    false,
    sn
  );
});

// Enter realiza a consulta
serialInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    searchBtn.click();
  }
});

// Botão para colar
document.getElementById("pasteBtn").addEventListener("click", async () => {
  try {
    serialInput.value = await navigator.clipboard.readText();

    await saveData({
      serialNumber: serialInput.value
    });

    serialInput.focus();

  } catch {
    await showResult(
      "Não foi possível colar",
      "Permita o acesso à área de transferência ou cole o SN manualmente.",
      true
    );
  }
});

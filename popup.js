const examples = {
  sn1: "00262425190075J087",
  sn2: "154832218260236 & 1141E025729F075",
  sn3: "A5B821200281J000",
  sn4: "00185922330082J0",
  sn5: "102205022B210008"
};

// Tamanho fixo de cada formato de SN (usado para separar vários SN colados)
const snLengths = {
  sn1: 18,
  sn2: 15,
  sn3: 16,
  sn4: 16,
  sn5: 16
};

// Máximo de SN aceitos por consulta
const maxSerials = 20;

// Regra do primeiro caractere (diferencia formatos com o mesmo tamanho)
// SN3 começa com letra e SN4 começa com número
const snStartRules = {
  sn3: /^[A-Z]/,
  sn4: /^[0-9]/
};

// Um SN é válido somente com o tamanho exato do formato, apenas letras/números
// e o primeiro caractere esperado para o formato
function isValidSerial(sn, format) {
  const startRule = snStartRules[format];

  return (
    sn.length === snLengths[format] &&
    /^[A-Z0-9]+$/.test(sn) &&
    (!startRule || startRule.test(sn))
  );
}

// Complemento da mensagem de erro com a regra do primeiro caractere
function startHint(format) {
  if (format === "sn3") return " e começa com letra";
  if (format === "sn4") return " e começa com número";
  return "";
}

// Encurta textos inválidos para não poluir a saída
function shorten(text) {
  return text.length > 15 ? `${text.substring(0, 15)}…` : text;
}

// Separa o texto digitado em uma lista de SN
// 1) quebra por espaços, quebras de linha e símbolos (&, vírgula, ;, etc.)
// 2) se um bloco tiver o tamanho de vários SN colados juntos, divide pelo tamanho do formato
function splitSerialNumbers(text, format) {
  const size = snLengths[format];
  const list = [];

  text
    .split(/[^A-Z0-9]+/)
    .filter(Boolean)
    .forEach((token) => {
      if (token.length > size && token.length % size === 0 && token.length / size <= maxSerials) {
        for (let i = 0; i < token.length; i += size) {
          list.push(token.substring(i, i + size));
        }
      } else {
        list.push(token);
      }
    });

  return list;
}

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

// Salva os dados no armazenamento local
async function saveData(data) {
  await chrome.storage.local.set(data);
}

// Restaura os últimos dados salvos
async function loadSelection() {
  const saved = await chrome.storage.local.get([
    "snType",
    "lastResult",
    "lastNote",
    "lastError",
    "lastSN"
  ]);

  // Restaura o formato selecionado
  if (saved.snType && examples[saved.snType]) {
    typeSelect.value = saved.snType;
  }

  updateExample();

  // Restaura exatamente a última saída exibida
  if (saved.lastResult !== undefined) {
    result.classList.toggle("error", saved.lastError || false);

    resultValue.textContent = saved.lastResult;
    resultValue.style.whiteSpace = String(saved.lastResult).includes("\n") ? "pre-line" : "";
    resultValue.classList.toggle("multi", String(saved.lastResult).includes("\n"));
    resultNote.textContent = saved.lastNote || "";

    resultSN.textContent = saved.lastSN
      ? `SN: ${saved.lastSN}`
      : "";
  }
}

// Salva o formato selecionado
typeSelect.addEventListener("change", async () => {
  updateExample();

  await saveData({
    snType: typeSelect.value
  });
});

// Inicializa a extensão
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

  const isMulti = value.includes("\n");

  resultValue.textContent = value;
  resultValue.classList.toggle("multi", isMulti);
  resultValue.style.whiteSpace = isMulti ? "pre-line" : "";
  resultNote.textContent = note;
  resultSN.textContent = sn ? `SN: ${sn}` : "";

  // Salva exatamente o que foi exibido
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

  // Verifica se o campo está vazio
  if (!sn) {
    await showResult(
      "Informe um número de série",
      "Digite o SN antes de realizar a consulta.",
      true,
      ""
    );

    serialInput.focus();
    return;
  }

  // Salva o SN somente ao consultar
  serialInput.value = sn;
  const list = splitSerialNumbers(sn, format);

  // Valida o tamanho de cada SN antes de decodificar
  const invalid = list.filter((item) => !isValidSerial(item, format));

  // Um único SN com tamanho inválido
  if (list.length === 1 && invalid.length === 1) {
    await showResult(
      "SN inválido para este formato",
      `Este formato possui ${snLengths[format]} caracteres${startHint(format)}, mas o texto informado possui ${list[0].length}. Verifique o SN e o formato selecionado.`,
      true,
      ""
    );
    return;
  }

  // Mais de um SN: exibe todas as datas
  if (list.length > 1) {
    await saveData({ serialNumber: sn, snType: format });

    const lines = list.map((item) => {
      if (!isValidSerial(item, format)) {
        return `${shorten(item)} → SN inválido`;
      }

      const date = decodeManufacturingDate(item, format);
      return `${item} → ${date || "NA"}`;
    });

    const found = list.filter(
      (item) => isValidSerial(item, format) && decodeManufacturingDate(item, format)
    ).length;

    // Legenda aparece somente quando existe alguma data não identificada
    const hasNA = lines.some((line) => line.endsWith("→ NA"));
    if (hasNA) lines.push("", "NA = não identificada");

    await showResult(
      lines.join("\n"),
      `${found} de ${list.length} datas de fabricação identificadas. Cada SN do formato selecionado possui ${snLengths[format]} caracteres.`,
      found === 0,
      ""
    );

    return;
  }

  // Decodifica a data de fabricação
  const manufacturingDate = decodeManufacturingDate(sn, format);

  // Caso não identifique a data
  if (!manufacturingDate) {
    await showResult(
      "Data não identificada",
      "Não foi possível identificar a data de fabricação. Verifique se o número de série foi digitado corretamente e se o formato selecionado corresponde ao equipamento.",
      false,
      sn
    );

    return;
  }

  // Resultado identificado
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
    serialInput.focus();

  } catch {
    await showResult(
      "Não foi possível colar",
      "Permita o acesso à área de transferência ou cole o SN manualmente.",
      true,
      ""
    );
  }
});
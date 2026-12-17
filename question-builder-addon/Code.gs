const PANDU_QUESTION_TYPES = {
  PG: "Pilihan Ganda",
  MCMA: "Pilihan Ganda Kompleks",
  TRUE_FALSE: "Benar / Salah",
  MATCHING: "Menjodohkan",
  ORDERING: "Mengurutkan",
  SHORT_ANSWER: "Jawaban Singkat",
  ESSAY: "Uraian"
};

function onOpen() {
  DocumentApp.getUi()
    .createMenu("PANDU TKA")
    .addItem("Buka Question Builder", "showQuestionBuilder")
    .addToUi();
}

function onInstall() {
  onOpen();
}

function showQuestionBuilder() {
  const html = HtmlService.createHtmlOutputFromFile("Sidebar")
    .setTitle("PANDU TKA Question Builder");
  DocumentApp.getUi().showSidebar(html);
}

function getDocumentInfo() {
  const doc = DocumentApp.getActiveDocument();
  return {
    title: doc.getName(),
    documentId: doc.getId(),
    url: doc.getUrl()
  };
}

function insertQuestion(type) {
  if (!Object.prototype.hasOwnProperty.call(PANDU_QUESTION_TYPES, type)) {
    throw new Error("Jenis soal belum didukung.");
  }

  const doc = DocumentApp.getActiveDocument();
  const body = doc.getBody();
  const id = Utilities.getUuid();

  body.appendParagraph("SOAL BARU — " + PANDU_QUESTION_TYPES[type])
    .setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph("[PANDU_QUESTION id=" + id + " type=" + type + "]")
    .setFontSize(8)
    .setForegroundColor("#777777");
  body.appendParagraph("Petunjuk / stimulus (opsional):");
  body.appendParagraph("Tulis pertanyaan di sini.");
  body.appendParagraph("Pilihan / komponen jawaban:");
  if (type === "PG" || type === "MCMA") {
    ["A.", "B.", "C.", "D."].forEach(label => body.appendParagraph(label + " "));
  } else if (type === "TRUE_FALSE") {
    body.appendParagraph("Pernyataan 1 — Benar / Salah");
  } else if (type === "MATCHING") {
    body.appendParagraph("Pasangan kiri: ...    Pasangan kanan: ...");
  } else if (type === "ORDERING") {
    body.appendParagraph("Urutan 1: ...");
    body.appendParagraph("Urutan 2: ...");
    body.appendParagraph("Urutan 3: ...");
  } else {
    body.appendParagraph("Jawaban / pedoman penilaian: (diisi saat proses kurasi)");
  }
  body.appendParagraph(" ");
  return { id: id, label: PANDU_QUESTION_TYPES[type] };
}

function insertStimulus() {
  const doc = DocumentApp.getActiveDocument();
  const body = doc.getBody();
  const id = Utilities.getUuid();
  body.appendParagraph("STIMULUS")
    .setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph("[PANDU_STIMULUS id=" + id + "]");
  body.appendParagraph("Tulis teks stimulus atau sisipkan gambar/tabel melalui menu Sisipkan Google Docs.");
  body.appendParagraph(" ");
  return { id: id };
}

function validateDraft() {
  const text = DocumentApp.getActiveDocument().getBody().getText();
  const markers = text.match(/\[PANDU_QUESTION id=[^\]]+\]/g) || [];
  const issues = [];
  if (!markers.length) issues.push("Belum ada blok soal PANDU TKA.");
  if (!/Tulis pertanyaan di sini\./.test(text) && markers.length) {
    // The placeholder may have been replaced; this is not an error.
  }
  return {
    questionCount: markers.length,
    issues: issues,
    valid: issues.length === 0
  };
}

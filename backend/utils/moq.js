// MOQ (jumlah minimal inject) dari data casing

const JAM_KERJA = 8;

// MOQ = 3600 / CT × CV × jam kerja, dibulatkan ke bawah
// (null kalau CT atau CV casing belum diisi)
function hitungMoq(ct, cv) {
  if (!(Number(ct) > 0) || !(Number(cv) > 0)) return null;
  const moq = (3600 * JAM_KERJA * Number(cv)) / Number(ct);
  return Math.floor(Number(moq.toFixed(6)));
}

module.exports = { hitungMoq };

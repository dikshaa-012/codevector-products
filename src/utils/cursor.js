function encodeCursor(updatedAt, id) {
  return Buffer.from(
    JSON.stringify({
      updatedAt,
      id,
    })
  ).toString("base64");
}

function decodeCursor(cursor) {
  return JSON.parse(
    Buffer.from(cursor, "base64").toString()
  );
}

module.exports = {
  encodeCursor,
  decodeCursor,
};

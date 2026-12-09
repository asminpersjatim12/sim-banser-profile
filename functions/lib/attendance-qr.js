export function createAttendanceToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function qrPayload(trainingId, token) {
  return JSON.stringify({
    app: "sim-banser",
    type: "participant-attendance",
    trainingId,
    token,
  });
}

export function parseQrPayload(value) {
  try {
    const payload = JSON.parse(value);
    if (payload?.app !== "sim-banser" || payload?.type !== "participant-attendance") return null;
    return {
      trainingId: Number(payload.trainingId),
      token: String(payload.token || ""),
    };
  } catch {
    return { trainingId: 0, token: String(value || "").trim() };
  }
}

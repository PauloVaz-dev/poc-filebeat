import net, { Socket } from "net";

const PORT = Number(process.env.TCP_PORT || 5077);

const server = net.createServer((socket: Socket) => {
  console.log(
    "[tcp-mock] client connected from",
    socket.remoteAddress,
    socket.remotePort
  );

  socket.on("data", (data: Buffer) => {
    const preview = data.slice(0, Math.min(64, data.length)).toString("hex");
    console.log(
      `[tcp-mock] chunk len=${data.length} bytes, hex=${preview}${
        data.length > 64 ? "..." : ""
      }`
    );
  });

  socket.on("end", () => {
    console.log("[tcp-mock] client disconnected");
  });

  socket.on("error", (err: Error) => {
    console.error("[tcp-mock] error:", err.message);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[tcp-mock] listening on ${PORT}`);
});

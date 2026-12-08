const http = require("http");
const fs = require("fs");
const path = require("path");

const SO_FILE = path.join(__dirname, "libXSilent.so");
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const TARGET_PATH = "/bypass/libXSilent.so";

const server = http.createServer((req, res) => {
  const timestamp = new Date().toISOString();
  const clientIp =
    req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
  const urlPath = (req.url || "").split("?")[0];

  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
    const body = Buffer.concat(chunks).toString("utf8");
    const isTarget = urlPath === TARGET_PATH;

    console.log("========================================");
    console.log(`[${timestamp}] ${isTarget ? "TARGET HIT" : "REQUEST"}`);
    console.log(`Method : ${req.method}`);
    console.log(`URL    : ${req.url}`);
    console.log(`IP     : ${clientIp}`);
    console.log("Headers:", JSON.stringify(req.headers, null, 2));
    if (body) {
      console.log("Body   :", body);
    }
    console.log("========================================\n");

    if (isTarget) {
      fs.stat(SO_FILE, (err, stat) => {
        if (err || !stat.isFile()) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ status: "error", message: "libXSilent.so not found on server" }));
          return;
        }
        res.writeHead(200, {
          "Content-Type": "application/octet-stream",
          "Content-Length": stat.size,
          "Content-Disposition": "attachment; filename=" + path.basename(SO_FILE),
          "Cache-Control": "no-store",
        });
        fs.createReadStream(SO_FILE).pipe(res);
      });
    } else {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "not_found", path: urlPath }));
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Request logger listening on http://${HOST}:${PORT}`);
  console.log(`Monitoring target path: ${TARGET_PATH}`);
});

// vite.config.js
import { defineConfig } from "file:///D:/WORK/Shivani%20Work/___WebApps/BLINK%20ONCE/Quotation%20Maker/Blink-Once__Quotation-Maker/node_modules/vite/dist/node/index.js";
import react from "file:///D:/WORK/Shivani%20Work/___WebApps/BLINK%20ONCE/Quotation%20Maker/Blink-Once__Quotation-Maker/node_modules/@vitejs/plugin-react/dist/index.js";
import fs from "fs";
import path from "path";
function savePdfPlugin() {
  return {
    name: "save-pdf-plugin",
    configureServer(server) {
      server.middlewares.use("/api/save-pdf", (req, res, next) => {
        if (req.method === "POST") {
          const category = req.headers["x-category"] || "default";
          const filename = req.headers["x-filename"] || "Quotation.pdf";
          const decodedCategory = decodeURIComponent(category);
          const decodedFilename = decodeURIComponent(filename);
          const targetDir = path.join(process.cwd(), "Saved Quotations", decodedCategory);
          if (!fs.existsSync(targetDir)) {
            fs.mkdirSync(targetDir, { recursive: true });
          }
          const targetPath = path.join(targetDir, decodedFilename);
          const writeStream = fs.createWriteStream(targetPath);
          req.pipe(writeStream);
          req.on("end", () => {
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ success: true, path: targetPath }));
          });
          req.on("error", (err) => {
            console.error("Error saving PDF:", err);
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ success: false, error: err.message }));
          });
        } else {
          next();
        }
      });
      server.middlewares.use("/api/list-pdfs", (req, res, next) => {
        if (req.method === "GET") {
          try {
            const url = new URL(req.url, `http://${req.headers.host}`);
            const category = url.searchParams.get("category") || "default";
            const decodedCategory = decodeURIComponent(category);
            const targetDir = path.join(process.cwd(), "Saved Quotations", decodedCategory);
            let files = [];
            if (fs.existsSync(targetDir)) {
              files = fs.readdirSync(targetDir).filter((file) => file.endsWith(".pdf")).map((file) => ({
                name: file,
                path: `/api/serve-pdf?category=${encodeURIComponent(category)}&filename=${encodeURIComponent(file)}`
              }));
            }
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ success: true, files }));
          } catch (err) {
            console.error("Error listing PDFs:", err);
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ success: false, error: err.message }));
          }
        } else {
          next();
        }
      });
      server.middlewares.use("/api/serve-pdf", (req, res, next) => {
        if (req.method === "GET") {
          try {
            const url = new URL(req.url, `http://${req.headers.host}`);
            const category = url.searchParams.get("category");
            const filename = url.searchParams.get("filename");
            if (!category || !filename) {
              res.statusCode = 400;
              res.end("Missing category or filename");
              return;
            }
            const decodedCategory = decodeURIComponent(category);
            const decodedFilename = decodeURIComponent(filename);
            const filePath = path.join(process.cwd(), "Saved Quotations", decodedCategory, decodedFilename);
            if (fs.existsSync(filePath)) {
              res.statusCode = 200;
              res.setHeader("Content-Type", "application/pdf");
              res.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(decodedFilename)}`);
              fs.createReadStream(filePath).pipe(res);
            } else {
              res.statusCode = 404;
              res.end("PDF not found");
            }
          } catch (err) {
            console.error("Error serving PDF:", err);
            res.statusCode = 500;
            res.end("Internal server error");
          }
        } else {
          next();
        }
      });
      server.middlewares.use("/api/delete-pdf", (req, res, next) => {
        if (req.method === "POST") {
          let body = "";
          req.on("data", (chunk) => {
            body += chunk.toString();
          });
          req.on("end", () => {
            try {
              const { category, filename } = JSON.parse(body);
              const sourceDir = path.join(process.cwd(), "Saved Quotations", category);
              const sourceFile = path.join(sourceDir, filename);
              if (fs.existsSync(sourceFile)) {
                const targetDir = path.join(sourceDir, "Deleted Files");
                if (!fs.existsSync(targetDir)) {
                  fs.mkdirSync(targetDir, { recursive: true });
                }
                const targetFile = path.join(targetDir, filename);
                fs.renameSync(sourceFile, targetFile);
                res.statusCode = 200;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ success: true, message: "Moved to Deleted Files" }));
              } else {
                res.statusCode = 404;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ success: false, message: "File not found on disk" }));
              }
            } catch (err) {
              console.error("Error moving deleted PDF:", err);
              res.statusCode = 500;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
        } else {
          next();
        }
      });
      server.middlewares.use("/api/save-quotations-data", (req, res, next) => {
        if (req.method === "POST") {
          let body = "";
          req.on("data", (chunk) => {
            body += chunk.toString();
          });
          req.on("end", () => {
            try {
              const { category, data } = JSON.parse(body);
              const targetDir = path.join(process.cwd(), "Saved Quotations", category);
              if (!fs.existsSync(targetDir)) {
                fs.mkdirSync(targetDir, { recursive: true });
              }
              const targetFile = path.join(targetDir, "quotations_data.json");
              fs.writeFileSync(targetFile, JSON.stringify(data, null, 2));
              res.statusCode = 200;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              console.error("Error saving data:", err);
              res.statusCode = 500;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
        } else {
          next();
        }
      });
      server.middlewares.use("/api/get-quotations-data", (req, res, next) => {
        if (req.method === "GET") {
          try {
            const url = new URL(req.url, `http://${req.headers.host}`);
            const category = url.searchParams.get("category");
            if (!category) {
              res.statusCode = 400;
              res.end("Missing category");
              return;
            }
            const targetFile = path.join(process.cwd(), "Saved Quotations", decodeURIComponent(category), "quotations_data.json");
            if (fs.existsSync(targetFile)) {
              const data = fs.readFileSync(targetFile, "utf-8");
              res.statusCode = 200;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ success: true, data: JSON.parse(data) }));
            } else {
              res.statusCode = 200;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ success: true, data: [] }));
            }
          } catch (err) {
            console.error("Error getting data:", err);
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ success: false, error: err.message }));
          }
        } else {
          next();
        }
      });
    }
  };
}
var vite_config_default = defineConfig({
  plugins: [react(), savePdfPlugin()]
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcuanMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCJEOlxcXFxXT1JLXFxcXFNoaXZhbmkgV29ya1xcXFxfX19XZWJBcHBzXFxcXEJMSU5LIE9OQ0VcXFxcUXVvdGF0aW9uIE1ha2VyXFxcXEJsaW5rLU9uY2VfX1F1b3RhdGlvbi1NYWtlclwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiRDpcXFxcV09SS1xcXFxTaGl2YW5pIFdvcmtcXFxcX19fV2ViQXBwc1xcXFxCTElOSyBPTkNFXFxcXFF1b3RhdGlvbiBNYWtlclxcXFxCbGluay1PbmNlX19RdW90YXRpb24tTWFrZXJcXFxcdml0ZS5jb25maWcuanNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL0Q6L1dPUksvU2hpdmFuaSUyMFdvcmsvX19fV2ViQXBwcy9CTElOSyUyME9OQ0UvUXVvdGF0aW9uJTIwTWFrZXIvQmxpbmstT25jZV9fUXVvdGF0aW9uLU1ha2VyL3ZpdGUuY29uZmlnLmpzXCI7aW1wb3J0IHsgZGVmaW5lQ29uZmlnIH0gZnJvbSAndml0ZSdcbmltcG9ydCByZWFjdCBmcm9tICdAdml0ZWpzL3BsdWdpbi1yZWFjdCdcbmltcG9ydCBmcyBmcm9tICdmcydcbmltcG9ydCBwYXRoIGZyb20gJ3BhdGgnXG5cbmZ1bmN0aW9uIHNhdmVQZGZQbHVnaW4oKSB7XG4gIHJldHVybiB7XG4gICAgbmFtZTogJ3NhdmUtcGRmLXBsdWdpbicsXG4gICAgY29uZmlndXJlU2VydmVyKHNlcnZlcikge1xuICAgICAgc2VydmVyLm1pZGRsZXdhcmVzLnVzZSgnL2FwaS9zYXZlLXBkZicsIChyZXEsIHJlcywgbmV4dCkgPT4ge1xuICAgICAgICBpZiAocmVxLm1ldGhvZCA9PT0gJ1BPU1QnKSB7XG4gICAgICAgICAgY29uc3QgY2F0ZWdvcnkgPSByZXEuaGVhZGVyc1sneC1jYXRlZ29yeSddIHx8ICdkZWZhdWx0JztcbiAgICAgICAgICBjb25zdCBmaWxlbmFtZSA9IHJlcS5oZWFkZXJzWyd4LWZpbGVuYW1lJ10gfHwgJ1F1b3RhdGlvbi5wZGYnO1xuICAgICAgICAgIFxuICAgICAgICAgIGNvbnN0IGRlY29kZWRDYXRlZ29yeSA9IGRlY29kZVVSSUNvbXBvbmVudChjYXRlZ29yeSk7XG4gICAgICAgICAgY29uc3QgZGVjb2RlZEZpbGVuYW1lID0gZGVjb2RlVVJJQ29tcG9uZW50KGZpbGVuYW1lKTtcblxuICAgICAgICAgIGNvbnN0IHRhcmdldERpciA9IHBhdGguam9pbihwcm9jZXNzLmN3ZCgpLCAnU2F2ZWQgUXVvdGF0aW9ucycsIGRlY29kZWRDYXRlZ29yeSk7XG4gICAgICAgICAgXG4gICAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKHRhcmdldERpcikpIHtcbiAgICAgICAgICAgIGZzLm1rZGlyU3luYyh0YXJnZXREaXIsIHsgcmVjdXJzaXZlOiB0cnVlIH0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGNvbnN0IHRhcmdldFBhdGggPSBwYXRoLmpvaW4odGFyZ2V0RGlyLCBkZWNvZGVkRmlsZW5hbWUpO1xuICAgICAgICAgIGNvbnN0IHdyaXRlU3RyZWFtID0gZnMuY3JlYXRlV3JpdGVTdHJlYW0odGFyZ2V0UGF0aCk7XG4gICAgICAgICAgXG4gICAgICAgICAgcmVxLnBpcGUod3JpdGVTdHJlYW0pO1xuICAgICAgICAgIFxuICAgICAgICAgIHJlcS5vbignZW5kJywgKCkgPT4ge1xuICAgICAgICAgICAgcmVzLnN0YXR1c0NvZGUgPSAyMDA7XG4gICAgICAgICAgICByZXMuc2V0SGVhZGVyKCdDb250ZW50LVR5cGUnLCAnYXBwbGljYXRpb24vanNvbicpO1xuICAgICAgICAgICAgcmVzLmVuZChKU09OLnN0cmluZ2lmeSh7IHN1Y2Nlc3M6IHRydWUsIHBhdGg6IHRhcmdldFBhdGggfSkpO1xuICAgICAgICAgIH0pO1xuICAgICAgICAgIFxuICAgICAgICAgIHJlcS5vbignZXJyb3InLCAoZXJyKSA9PiB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdFcnJvciBzYXZpbmcgUERGOicsIGVycik7XG4gICAgICAgICAgICByZXMuc3RhdHVzQ29kZSA9IDUwMDtcbiAgICAgICAgICAgIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtVHlwZScsICdhcHBsaWNhdGlvbi9qc29uJyk7XG4gICAgICAgICAgICByZXMuZW5kKEpTT04uc3RyaW5naWZ5KHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBlcnIubWVzc2FnZSB9KSk7XG4gICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgbmV4dCgpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgc2VydmVyLm1pZGRsZXdhcmVzLnVzZSgnL2FwaS9saXN0LXBkZnMnLCAocmVxLCByZXMsIG5leHQpID0+IHtcbiAgICAgICAgaWYgKHJlcS5tZXRob2QgPT09ICdHRVQnKSB7XG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHVybCA9IG5ldyBVUkwocmVxLnVybCwgYGh0dHA6Ly8ke3JlcS5oZWFkZXJzLmhvc3R9YCk7XG4gICAgICAgICAgICBjb25zdCBjYXRlZ29yeSA9IHVybC5zZWFyY2hQYXJhbXMuZ2V0KCdjYXRlZ29yeScpIHx8ICdkZWZhdWx0JztcbiAgICAgICAgICAgIGNvbnN0IGRlY29kZWRDYXRlZ29yeSA9IGRlY29kZVVSSUNvbXBvbmVudChjYXRlZ29yeSk7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXREaXIgPSBwYXRoLmpvaW4ocHJvY2Vzcy5jd2QoKSwgJ1NhdmVkIFF1b3RhdGlvbnMnLCBkZWNvZGVkQ2F0ZWdvcnkpO1xuICAgICAgICAgICAgXG4gICAgICAgICAgICBsZXQgZmlsZXMgPSBbXTtcbiAgICAgICAgICAgIGlmIChmcy5leGlzdHNTeW5jKHRhcmdldERpcikpIHtcbiAgICAgICAgICAgICAgZmlsZXMgPSBmcy5yZWFkZGlyU3luYyh0YXJnZXREaXIpXG4gICAgICAgICAgICAgICAgLmZpbHRlcihmaWxlID0+IGZpbGUuZW5kc1dpdGgoJy5wZGYnKSlcbiAgICAgICAgICAgICAgICAubWFwKGZpbGUgPT4gKHtcbiAgICAgICAgICAgICAgICAgIG5hbWU6IGZpbGUsXG4gICAgICAgICAgICAgICAgICBwYXRoOiBgL2FwaS9zZXJ2ZS1wZGY/Y2F0ZWdvcnk9JHtlbmNvZGVVUklDb21wb25lbnQoY2F0ZWdvcnkpfSZmaWxlbmFtZT0ke2VuY29kZVVSSUNvbXBvbmVudChmaWxlKX1gXG4gICAgICAgICAgICAgICAgfSkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgXG4gICAgICAgICAgICByZXMuc3RhdHVzQ29kZSA9IDIwMDtcbiAgICAgICAgICAgIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtVHlwZScsICdhcHBsaWNhdGlvbi9qc29uJyk7XG4gICAgICAgICAgICByZXMuZW5kKEpTT04uc3RyaW5naWZ5KHsgc3VjY2VzczogdHJ1ZSwgZmlsZXMgfSkpO1xuICAgICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRXJyb3IgbGlzdGluZyBQREZzOicsIGVycik7XG4gICAgICAgICAgICByZXMuc3RhdHVzQ29kZSA9IDUwMDtcbiAgICAgICAgICAgIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtVHlwZScsICdhcHBsaWNhdGlvbi9qc29uJyk7XG4gICAgICAgICAgICByZXMuZW5kKEpTT04uc3RyaW5naWZ5KHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBlcnIubWVzc2FnZSB9KSk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIG5leHQoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHNlcnZlci5taWRkbGV3YXJlcy51c2UoJy9hcGkvc2VydmUtcGRmJywgKHJlcSwgcmVzLCBuZXh0KSA9PiB7XG4gICAgICAgIGlmIChyZXEubWV0aG9kID09PSAnR0VUJykge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB1cmwgPSBuZXcgVVJMKHJlcS51cmwsIGBodHRwOi8vJHtyZXEuaGVhZGVycy5ob3N0fWApO1xuICAgICAgICAgICAgY29uc3QgY2F0ZWdvcnkgPSB1cmwuc2VhcmNoUGFyYW1zLmdldCgnY2F0ZWdvcnknKTtcbiAgICAgICAgICAgIGNvbnN0IGZpbGVuYW1lID0gdXJsLnNlYXJjaFBhcmFtcy5nZXQoJ2ZpbGVuYW1lJyk7XG4gICAgICAgICAgICBcbiAgICAgICAgICAgIGlmICghY2F0ZWdvcnkgfHwgIWZpbGVuYW1lKSB7XG4gICAgICAgICAgICAgIHJlcy5zdGF0dXNDb2RlID0gNDAwO1xuICAgICAgICAgICAgICByZXMuZW5kKCdNaXNzaW5nIGNhdGVnb3J5IG9yIGZpbGVuYW1lJyk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgZGVjb2RlZENhdGVnb3J5ID0gZGVjb2RlVVJJQ29tcG9uZW50KGNhdGVnb3J5KTtcbiAgICAgICAgICAgIGNvbnN0IGRlY29kZWRGaWxlbmFtZSA9IGRlY29kZVVSSUNvbXBvbmVudChmaWxlbmFtZSk7XG4gICAgICAgICAgICBjb25zdCBmaWxlUGF0aCA9IHBhdGguam9pbihwcm9jZXNzLmN3ZCgpLCAnU2F2ZWQgUXVvdGF0aW9ucycsIGRlY29kZWRDYXRlZ29yeSwgZGVjb2RlZEZpbGVuYW1lKTtcblxuICAgICAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoZmlsZVBhdGgpKSB7XG4gICAgICAgICAgICAgIHJlcy5zdGF0dXNDb2RlID0gMjAwO1xuICAgICAgICAgICAgICByZXMuc2V0SGVhZGVyKCdDb250ZW50LVR5cGUnLCAnYXBwbGljYXRpb24vcGRmJyk7XG4gICAgICAgICAgICAgIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtRGlzcG9zaXRpb24nLCBgaW5saW5lOyBmaWxlbmFtZSo9VVRGLTgnJyR7ZW5jb2RlVVJJQ29tcG9uZW50KGRlY29kZWRGaWxlbmFtZSl9YCk7XG4gICAgICAgICAgICAgIGZzLmNyZWF0ZVJlYWRTdHJlYW0oZmlsZVBhdGgpLnBpcGUocmVzKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHJlcy5zdGF0dXNDb2RlID0gNDA0O1xuICAgICAgICAgICAgICByZXMuZW5kKCdQREYgbm90IGZvdW5kJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdFcnJvciBzZXJ2aW5nIFBERjonLCBlcnIpO1xuICAgICAgICAgICAgcmVzLnN0YXR1c0NvZGUgPSA1MDA7XG4gICAgICAgICAgICByZXMuZW5kKCdJbnRlcm5hbCBzZXJ2ZXIgZXJyb3InKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgbmV4dCgpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgc2VydmVyLm1pZGRsZXdhcmVzLnVzZSgnL2FwaS9kZWxldGUtcGRmJywgKHJlcSwgcmVzLCBuZXh0KSA9PiB7XG4gICAgICAgIGlmIChyZXEubWV0aG9kID09PSAnUE9TVCcpIHtcbiAgICAgICAgICBsZXQgYm9keSA9ICcnO1xuICAgICAgICAgIHJlcS5vbignZGF0YScsIGNodW5rID0+IHtcbiAgICAgICAgICAgIGJvZHkgKz0gY2h1bmsudG9TdHJpbmcoKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgICByZXEub24oJ2VuZCcsICgpID0+IHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgIGNvbnN0IHsgY2F0ZWdvcnksIGZpbGVuYW1lIH0gPSBKU09OLnBhcnNlKGJvZHkpO1xuICAgICAgICAgICAgICBjb25zdCBzb3VyY2VEaXIgPSBwYXRoLmpvaW4ocHJvY2Vzcy5jd2QoKSwgJ1NhdmVkIFF1b3RhdGlvbnMnLCBjYXRlZ29yeSk7XG4gICAgICAgICAgICAgIGNvbnN0IHNvdXJjZUZpbGUgPSBwYXRoLmpvaW4oc291cmNlRGlyLCBmaWxlbmFtZSk7XG5cbiAgICAgICAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoc291cmNlRmlsZSkpIHtcbiAgICAgICAgICAgICAgICBjb25zdCB0YXJnZXREaXIgPSBwYXRoLmpvaW4oc291cmNlRGlyLCAnRGVsZXRlZCBGaWxlcycpO1xuICAgICAgICAgICAgICAgIGlmICghZnMuZXhpc3RzU3luYyh0YXJnZXREaXIpKSB7XG4gICAgICAgICAgICAgICAgICBmcy5ta2RpclN5bmModGFyZ2V0RGlyLCB7IHJlY3Vyc2l2ZTogdHJ1ZSB9KTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0RmlsZSA9IHBhdGguam9pbih0YXJnZXREaXIsIGZpbGVuYW1lKTtcbiAgICAgICAgICAgICAgICBmcy5yZW5hbWVTeW5jKHNvdXJjZUZpbGUsIHRhcmdldEZpbGUpO1xuICAgICAgICAgICAgICAgIHJlcy5zdGF0dXNDb2RlID0gMjAwO1xuICAgICAgICAgICAgICAgIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtVHlwZScsICdhcHBsaWNhdGlvbi9qc29uJyk7XG4gICAgICAgICAgICAgICAgcmVzLmVuZChKU09OLnN0cmluZ2lmeSh7IHN1Y2Nlc3M6IHRydWUsIG1lc3NhZ2U6ICdNb3ZlZCB0byBEZWxldGVkIEZpbGVzJyB9KSk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgcmVzLnN0YXR1c0NvZGUgPSA0MDQ7XG4gICAgICAgICAgICAgICAgcmVzLnNldEhlYWRlcignQ29udGVudC1UeXBlJywgJ2FwcGxpY2F0aW9uL2pzb24nKTtcbiAgICAgICAgICAgICAgICByZXMuZW5kKEpTT04uc3RyaW5naWZ5KHsgc3VjY2VzczogZmFsc2UsIG1lc3NhZ2U6ICdGaWxlIG5vdCBmb3VuZCBvbiBkaXNrJyB9KSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKCdFcnJvciBtb3ZpbmcgZGVsZXRlZCBQREY6JywgZXJyKTtcbiAgICAgICAgICAgICAgcmVzLnN0YXR1c0NvZGUgPSA1MDA7XG4gICAgICAgICAgICAgIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtVHlwZScsICdhcHBsaWNhdGlvbi9qc29uJyk7XG4gICAgICAgICAgICAgIHJlcy5lbmQoSlNPTi5zdHJpbmdpZnkoeyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IGVyci5tZXNzYWdlIH0pKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBuZXh0KCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICBzZXJ2ZXIubWlkZGxld2FyZXMudXNlKCcvYXBpL3NhdmUtcXVvdGF0aW9ucy1kYXRhJywgKHJlcSwgcmVzLCBuZXh0KSA9PiB7XG4gICAgICAgIGlmIChyZXEubWV0aG9kID09PSAnUE9TVCcpIHtcbiAgICAgICAgICBsZXQgYm9keSA9ICcnO1xuICAgICAgICAgIHJlcS5vbignZGF0YScsIGNodW5rID0+IHsgYm9keSArPSBjaHVuay50b1N0cmluZygpOyB9KTtcbiAgICAgICAgICByZXEub24oJ2VuZCcsICgpID0+IHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgIGNvbnN0IHsgY2F0ZWdvcnksIGRhdGEgfSA9IEpTT04ucGFyc2UoYm9keSk7XG4gICAgICAgICAgICAgIGNvbnN0IHRhcmdldERpciA9IHBhdGguam9pbihwcm9jZXNzLmN3ZCgpLCAnU2F2ZWQgUXVvdGF0aW9ucycsIGNhdGVnb3J5KTtcbiAgICAgICAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKHRhcmdldERpcikpIHtcbiAgICAgICAgICAgICAgICBmcy5ta2RpclN5bmModGFyZ2V0RGlyLCB7IHJlY3Vyc2l2ZTogdHJ1ZSB9KTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICBjb25zdCB0YXJnZXRGaWxlID0gcGF0aC5qb2luKHRhcmdldERpciwgJ3F1b3RhdGlvbnNfZGF0YS5qc29uJyk7XG4gICAgICAgICAgICAgIGZzLndyaXRlRmlsZVN5bmModGFyZ2V0RmlsZSwgSlNPTi5zdHJpbmdpZnkoZGF0YSwgbnVsbCwgMikpO1xuICAgICAgICAgICAgICByZXMuc3RhdHVzQ29kZSA9IDIwMDtcbiAgICAgICAgICAgICAgcmVzLnNldEhlYWRlcignQ29udGVudC1UeXBlJywgJ2FwcGxpY2F0aW9uL2pzb24nKTtcbiAgICAgICAgICAgICAgcmVzLmVuZChKU09OLnN0cmluZ2lmeSh7IHN1Y2Nlc3M6IHRydWUgfSkpO1xuICAgICAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0Vycm9yIHNhdmluZyBkYXRhOicsIGVycik7XG4gICAgICAgICAgICAgIHJlcy5zdGF0dXNDb2RlID0gNTAwO1xuICAgICAgICAgICAgICByZXMuc2V0SGVhZGVyKCdDb250ZW50LVR5cGUnLCAnYXBwbGljYXRpb24vanNvbicpO1xuICAgICAgICAgICAgICByZXMuZW5kKEpTT04uc3RyaW5naWZ5KHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBlcnIubWVzc2FnZSB9KSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgbmV4dCgpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgc2VydmVyLm1pZGRsZXdhcmVzLnVzZSgnL2FwaS9nZXQtcXVvdGF0aW9ucy1kYXRhJywgKHJlcSwgcmVzLCBuZXh0KSA9PiB7XG4gICAgICAgIGlmIChyZXEubWV0aG9kID09PSAnR0VUJykge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB1cmwgPSBuZXcgVVJMKHJlcS51cmwsIGBodHRwOi8vJHtyZXEuaGVhZGVycy5ob3N0fWApO1xuICAgICAgICAgICAgY29uc3QgY2F0ZWdvcnkgPSB1cmwuc2VhcmNoUGFyYW1zLmdldCgnY2F0ZWdvcnknKTtcbiAgICAgICAgICAgIGlmICghY2F0ZWdvcnkpIHtcbiAgICAgICAgICAgICAgcmVzLnN0YXR1c0NvZGUgPSA0MDA7XG4gICAgICAgICAgICAgIHJlcy5lbmQoJ01pc3NpbmcgY2F0ZWdvcnknKTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgdGFyZ2V0RmlsZSA9IHBhdGguam9pbihwcm9jZXNzLmN3ZCgpLCAnU2F2ZWQgUXVvdGF0aW9ucycsIGRlY29kZVVSSUNvbXBvbmVudChjYXRlZ29yeSksICdxdW90YXRpb25zX2RhdGEuanNvbicpO1xuICAgICAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmModGFyZ2V0RmlsZSkpIHtcbiAgICAgICAgICAgICAgY29uc3QgZGF0YSA9IGZzLnJlYWRGaWxlU3luYyh0YXJnZXRGaWxlLCAndXRmLTgnKTtcbiAgICAgICAgICAgICAgcmVzLnN0YXR1c0NvZGUgPSAyMDA7XG4gICAgICAgICAgICAgIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtVHlwZScsICdhcHBsaWNhdGlvbi9qc29uJyk7XG4gICAgICAgICAgICAgIHJlcy5lbmQoSlNPTi5zdHJpbmdpZnkoeyBzdWNjZXNzOiB0cnVlLCBkYXRhOiBKU09OLnBhcnNlKGRhdGEpIH0pKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHJlcy5zdGF0dXNDb2RlID0gMjAwO1xuICAgICAgICAgICAgICByZXMuc2V0SGVhZGVyKCdDb250ZW50LVR5cGUnLCAnYXBwbGljYXRpb24vanNvbicpO1xuICAgICAgICAgICAgICByZXMuZW5kKEpTT04uc3RyaW5naWZ5KHsgc3VjY2VzczogdHJ1ZSwgZGF0YTogW10gfSkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRXJyb3IgZ2V0dGluZyBkYXRhOicsIGVycik7XG4gICAgICAgICAgICByZXMuc3RhdHVzQ29kZSA9IDUwMDtcbiAgICAgICAgICAgIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtVHlwZScsICdhcHBsaWNhdGlvbi9qc29uJyk7XG4gICAgICAgICAgICByZXMuZW5kKEpTT04uc3RyaW5naWZ5KHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBlcnIubWVzc2FnZSB9KSk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIG5leHQoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9XG59XG5cbi8vIGh0dHBzOi8vdml0ZWpzLmRldi9jb25maWcvXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb25maWcoe1xuICBwbHVnaW5zOiBbcmVhY3QoKSwgc2F2ZVBkZlBsdWdpbigpXSxcbn0pXG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQXdjLFNBQVMsb0JBQW9CO0FBQ3JlLE9BQU8sV0FBVztBQUNsQixPQUFPLFFBQVE7QUFDZixPQUFPLFVBQVU7QUFFakIsU0FBUyxnQkFBZ0I7QUFDdkIsU0FBTztBQUFBLElBQ0wsTUFBTTtBQUFBLElBQ04sZ0JBQWdCLFFBQVE7QUFDdEIsYUFBTyxZQUFZLElBQUksaUJBQWlCLENBQUMsS0FBSyxLQUFLLFNBQVM7QUFDMUQsWUFBSSxJQUFJLFdBQVcsUUFBUTtBQUN6QixnQkFBTSxXQUFXLElBQUksUUFBUSxZQUFZLEtBQUs7QUFDOUMsZ0JBQU0sV0FBVyxJQUFJLFFBQVEsWUFBWSxLQUFLO0FBRTlDLGdCQUFNLGtCQUFrQixtQkFBbUIsUUFBUTtBQUNuRCxnQkFBTSxrQkFBa0IsbUJBQW1CLFFBQVE7QUFFbkQsZ0JBQU0sWUFBWSxLQUFLLEtBQUssUUFBUSxJQUFJLEdBQUcsb0JBQW9CLGVBQWU7QUFFOUUsY0FBSSxDQUFDLEdBQUcsV0FBVyxTQUFTLEdBQUc7QUFDN0IsZUFBRyxVQUFVLFdBQVcsRUFBRSxXQUFXLEtBQUssQ0FBQztBQUFBLFVBQzdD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

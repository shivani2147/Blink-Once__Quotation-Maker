import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

const quotationCategories = new Set(['corporate', 'wedding', 'proforma'])
const isValidCategory = category => quotationCategories.has(category)
const isSafeFilename = filename => typeof filename === 'string'
  && filename.length > 0
  && filename !== '.'
  && filename !== '..'
  && !filename.includes('/')
  && !filename.includes('\\')
  && path.basename(filename) === filename

function registerApiMiddleware(server) {
      server.middlewares.use('/api/save-pdf', (req, res, next) => {
        if (req.method === 'POST') {
          const category = req.headers['x-category'] || 'default';
          const filename = req.headers['x-filename'] || 'Quotation.pdf';
          let decodedFilename;
          try {
            decodedFilename = decodeURIComponent(filename);
          } catch {
            res.statusCode = 400;
            res.end('Invalid filename');
            return;
          }

          if (!isValidCategory(category) || !isSafeFilename(decodedFilename) || !decodedFilename.endsWith('.pdf')) {
            res.statusCode = 400;
            res.end('Invalid category or filename');
            return;
          }

          const targetDir = path.join(process.cwd(), 'Saved Quotations', category);
          
          if (!fs.existsSync(targetDir)) {
            fs.mkdirSync(targetDir, { recursive: true });
          }

          const targetPath = path.join(targetDir, decodedFilename);
          const writeStream = fs.createWriteStream(targetPath);
          
          req.pipe(writeStream);
          
          req.on('end', () => {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: true, path: targetPath }));
          });
          
          req.on('error', (err) => {
            console.error('Error saving PDF:', err);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: false, error: err.message }));
          });
        } else {
          next();
        }
      });

      server.middlewares.use('/api/list-pdfs', (req, res, next) => {
        if (req.method === 'GET') {
          try {
            const url = new URL(req.url, `http://${req.headers.host}`);
            const category = url.searchParams.get('category') || 'default';
            if (!isValidCategory(category)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ success: false, error: 'Invalid category' }));
              return;
            }
            const targetDir = path.join(process.cwd(), 'Saved Quotations', category);
            
            let files = [];
            if (fs.existsSync(targetDir)) {
              files = fs.readdirSync(targetDir)
                .filter(file => file.endsWith('.pdf'))
                .map(file => ({
                  name: file,
                  path: `/api/serve-pdf?category=${encodeURIComponent(category)}&filename=${encodeURIComponent(file)}`
                }));
            }
            
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: true, files }));
          } catch (err) {
            console.error('Error listing PDFs:', err);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: false, error: err.message }));
          }
        } else {
          next();
        }
      });

      server.middlewares.use('/api/serve-pdf', (req, res, next) => {
        if (req.method === 'GET') {
          try {
            const url = new URL(req.url, `http://${req.headers.host}`);
            const category = url.searchParams.get('category');
            const filename = url.searchParams.get('filename');
            
            if (!category || !filename) {
              res.statusCode = 400;
              res.end('Missing category or filename');
              return;
            }

            if (!isValidCategory(category) || !isSafeFilename(filename) || !filename.endsWith('.pdf')) {
              res.statusCode = 400;
              res.end('Invalid category or filename');
              return;
            }

            const filePath = path.join(process.cwd(), 'Saved Quotations', category, filename);

            if (fs.existsSync(filePath)) {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/pdf');
              res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(filename)}`);
              fs.createReadStream(filePath).pipe(res);
            } else {
              res.statusCode = 404;
              res.end('PDF not found');
            }
          } catch (err) {
            console.error('Error serving PDF:', err);
            res.statusCode = 500;
            res.end('Internal server error');
          }
        } else {
          next();
        }
      });

      server.middlewares.use('/api/delete-pdf', (req, res, next) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', chunk => {
            body += chunk.toString();
          });
          req.on('end', () => {
            try {
              const { category, filename } = JSON.parse(body);
              if (!isValidCategory(category) || !isSafeFilename(filename) || !filename.endsWith('.pdf')) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'Invalid category or filename' }));
                return;
              }
              const sourceDir = path.join(process.cwd(), 'Saved Quotations', category);
              const sourceFile = path.join(sourceDir, filename);

              if (fs.existsSync(sourceFile)) {
                const targetDir = path.join(sourceDir, 'Deleted Files');
                if (!fs.existsSync(targetDir)) {
                  fs.mkdirSync(targetDir, { recursive: true });
                }
                const targetFile = path.join(targetDir, filename);
                fs.renameSync(sourceFile, targetFile);
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: true, message: 'Moved to Deleted Files' }));
              } else {
                res.statusCode = 404;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, message: 'File not found on disk' }));
              }
            } catch (err) {
              console.error('Error moving deleted PDF:', err);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
        } else {
          next();
        }
      });

      server.middlewares.use('/api/save-quotations-data', (req, res, next) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', chunk => { body += chunk.toString(); });
          req.on('end', () => {
            try {
              const { category, data, quotation, overwrite } = JSON.parse(body);
              if (!isValidCategory(category)) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'Invalid category' }));
                return;
              }
              const targetDir = path.join(process.cwd(), 'Saved Quotations', category);
              if (!fs.existsSync(targetDir)) {
                fs.mkdirSync(targetDir, { recursive: true });
              }
              const targetFile = path.join(targetDir, 'quotations_data.json');
              const existing = fs.existsSync(targetFile)
                ? JSON.parse(fs.readFileSync(targetFile, 'utf-8'))
                : [];
              const quotations = Array.isArray(existing) ? existing : [];

              if (quotation && quotation.id) {
                const index = quotations.findIndex(item => item.id === quotation.id);
                if (index >= 0 && !overwrite) {
                  res.statusCode = 409;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ success: false, error: 'A bill with this ID already exists. Refresh and use a different bill number.' }));
                  return;
                }
                if (index >= 0) quotations[index] = quotation;
                else quotations.unshift(quotation);
              } else if (Array.isArray(data)) {
                const existingIds = new Set(quotations.map(item => item.id));
                quotations.push(...data.filter(item => item && item.id && !existingIds.has(item.id)));
              } else {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'Missing quotation data' }));
                return;
              }

              fs.writeFileSync(targetFile, JSON.stringify(quotations, null, 2));
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, data: quotations }));
            } catch (err) {
              console.error('Error saving data:', err);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
        } else {
          next();
        }
      });

      server.middlewares.use('/api/delete-quotation', (req, res, next) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', chunk => { body += chunk.toString(); });
          req.on('end', () => {
            try {
              const { category, id } = JSON.parse(body);
              if (!isValidCategory(category) || !id) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'Invalid category or missing quotation ID' }));
                return;
              }

              const targetFile = path.join(process.cwd(), 'Saved Quotations', category, 'quotations_data.json');
              const quotations = fs.existsSync(targetFile)
                ? JSON.parse(fs.readFileSync(targetFile, 'utf-8'))
                : [];
              const updated = quotations.filter(item => item.id !== id);
              fs.writeFileSync(targetFile, JSON.stringify(updated, null, 2));

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, data: updated }));
            } catch (err) {
              console.error('Error deleting quotation:', err);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
        } else {
          next();
        }
      });

      server.middlewares.use('/api/get-quotations-data', (req, res, next) => {
        if (req.method === 'GET') {
          try {
            const url = new URL(req.url, `http://${req.headers.host}`);
            const category = url.searchParams.get('category');
            if (!isValidCategory(category)) {
              res.statusCode = 400;
              res.end('Invalid or missing category');
              return;
            }
            const targetFile = path.join(process.cwd(), 'Saved Quotations', category, 'quotations_data.json');
            if (fs.existsSync(targetFile)) {
              const data = fs.readFileSync(targetFile, 'utf-8');
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, data: JSON.parse(data) }));
            } else {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, data: [] }));
            }
          } catch (err) {
            console.error('Error getting data:', err);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: false, error: err.message }));
          }
        } else {
          next();
        }
      });
}

function savePdfPlugin() {
  return {
    name: 'save-pdf-plugin',
    configureServer: registerApiMiddleware,
    configurePreviewServer: registerApiMiddleware
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), savePdfPlugin()],
})

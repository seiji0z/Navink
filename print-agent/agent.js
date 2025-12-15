
import { createClient } from '@supabase/supabase-js';
import ptp from 'pdf-to-printer';
import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';

// CONFIG
const SUPABASE_URL = '';
const SUPABASE_KEY = ''; 

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Helper: Download File
const downloadFile = async (url, dest) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => file.close(resolve));
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
};

async function processQueue() {
  console.log("🔍 Scanning queue...");

  // 1. FETCH JOBS WITH PRINTER INFO
  // We use Supabase nested select to drill down to the printer name
  const { data: jobs, error } = await supabase
    .from('print_queue')
    .select(`
      queue_id,
      status: queue_status,
      request: print_request (
        request_id,
        file_name,
        num_copies,
        student_id,
        printer: printer (
          printer_name 
        )
      )
    `)
    .eq('queue_status', 'Printing'); 

  if (error) {
    console.error("Error fetching queue:", error);
    return;
  }

  if (jobs.length === 0) return;

  // 2. PROCESS EACH JOB
  for (const job of jobs) {
    const printerName = job.request.printer.printer_name;
    const fileName = job.request.file_name;
    const studentId = job.request.student_id;
    const fileKey = `${studentId}/${fileName}`; 
    const tempFile = path.join(__dirname, `temp_${job.queue_id}.pdf`);

    console.log(`Processing: ${fileName}`);
    console.log(`Target Printer: ${printerName}`);

    try {
      // A. Check if this computer actually HAS that printer
      // This prevents errors for multiple print servers
      const availablePrinters = await ptp.getPrinters();
      const printerExists = availablePrinters.some(p => p.name === printerName);

      if (!printerExists) {
        console.warn(`Skipping: Printer '${printerName}' not found on this machine.`);
        continue; 
      }

      // B. Generate Signed URL
      const { data: signedData, error: signedError } = await supabase.storage
        .from('print-files')
        .createSignedUrl(fileKey, 60);

      if (signedError) throw signedError;

      // C. Download
      await downloadFile(signedData.signedUrl, tempFile);

      // D. PRINT TO SPECIFIC PRINTER
      // The 'printer' option here handles routing requirement
      await ptp.print(tempFile, {
        printer: printerName,
        copies: job.request.num_copies || 1
      });

      console.log(` Sent to ${printerName}`);

      // E. Update DB to Completed
      await supabase
        .from('print_queue')
        .update({ queue_status: 'Completed' })
        .eq('queue_id', job.queue_id);

      // F. Optional: Log to print_transaction table that it was printed
      await supabase
        .from('print_transaction')
        .update({ datetime_printed: new Date().toISOString() })
        .eq('request_id', job.request.request_id);

    } catch (err) {
      console.error(`Failed job ${job.queue_id}:`, err.message);
    } finally {
      // Cleanup
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    }
  }
}

setInterval(processQueue, 5000);
console.log("🖨️ Dispatcher Running...");
/**
 * Helper utilities for Supabase-specific test assertions
 * Useful for verifying real database state alongside UI testing
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

let supabaseClient = null;

/**
 * Initialize Supabase client for test verification
 * Call once before running database assertions
 */
async function initializeSupabase() {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables');
  }

  supabaseClient = createClient(supabaseUrl, supabaseKey);
  return supabaseClient;
}

/**
 * Get a student's current token balance from database
 * @param {string} userId - Supabase auth user ID
 * @returns {Promise<number>} Token balance
 */
async function getStudentTokenBalance(userId) {
  if (!supabaseClient) await initializeSupabase();

  const { data, error } = await supabaseClient
    .from('student')
    .select('token_balance')
    .eq('user_id', userId)
    .single();

  if (error) throw error;
  return data?.token_balance ?? 0;
}

/**
 * Get pending print requests for a student
 * @param {string} studentId
 * @returns {Promise<Array>} Array of pending requests
 */
async function getPendingRequests(studentId) {
  if (!supabaseClient) await initializeSupabase();

  const { data, error } = await supabaseClient
    .from('print_request')
    .select('*')
    .eq('student_id', studentId)
    .eq('status', 'Pending');

  if (error) throw error;
  return data ?? [];
}

/**
 * Get jobs in the print queue
 * @returns {Promise<Array>} Array of queue jobs
 */
async function getPrintQueueJobs() {
  if (!supabaseClient) await initializeSupabase();

  const { data, error } = await supabaseClient
    .from('print_queue')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

/**
 * Verify a request was approved in the database
 * @param {string} requestId
 * @returns {Promise<boolean>}
 */
async function verifyRequestApproved(requestId) {
  if (!supabaseClient) await initializeSupabase();

  const { data, error } = await supabaseClient
    .from('print_request')
    .select('status')
    .eq('id', requestId)
    .single();

  if (error) throw error;
  return data?.status === 'Approved';
}

/**
 * Get file from Supabase storage bucket
 * @param {string} bucketName
 * @param {string} filePath
 * @returns {Promise<Blob>}
 */
async function getFileFromStorage(bucketName, filePath) {
  if (!supabaseClient) await initializeSupabase();

  const { data, error } = await supabaseClient
    .storage
    .from(bucketName)
    .download(filePath);

  if (error) throw error;
  return data;
}

module.exports = {
  initializeSupabase,
  getStudentTokenBalance,
  getPendingRequests,
  getPrintQueueJobs,
  verifyRequestApproved,
  getFileFromStorage
};

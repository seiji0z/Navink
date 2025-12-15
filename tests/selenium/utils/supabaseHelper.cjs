/**
 * Helper utilities for Supabase-specific test assertions
 * Useful for verifying real database state alongside UI testing
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { createClient } = require('@supabase/supabase-js');

let supabaseUrl = process.env.VITE_SUPABASE_URL;
let supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

// Debug logging
if (!supabaseUrl || !supabaseKey) {
  console.log('[Supabase] DEBUG: Attempting to load .env');
  console.log('[Supabase] VITE_SUPABASE_URL:', supabaseUrl ? '✓ Loaded' : '✗ Missing');
  console.log('[Supabase] VITE_SUPABASE_ANON_KEY:', supabaseKey ? '✓ Loaded' : '✗ Missing');
}

let supabaseClient = null;
let authenticatedClient = null;

/**
 * Initialize Supabase client for test verification (anon key)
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
 * Initialize authenticated Supabase client using session
 * This bypasses RLS restrictions for authenticated users
 * @param {string} email
 * @param {string} password
 */
async function initializeAuthenticatedSupabase(email, password) {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase credentials');
  }

  const tempClient = createClient(supabaseUrl, supabaseKey);
  
  // Sign in to get authenticated session
  const { data, error } = await tempClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    throw new Error(`Auth failed: ${error.message}`);
  }

  // Create authenticated client with the session
  authenticatedClient = createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${data.session.access_token}`
      }
    }
  });

  console.log('[Supabase] ✓ Authenticated client initialized for ' + email);
  return authenticatedClient;
}

/**
 * Get a student's current token balance from database
 * Uses authenticated client if available (for RLS-protected tables)
 * @param {string} userId - Supabase auth user ID
 * @returns {Promise<number>} Token balance, returns null if student record doesn't exist
 */
async function getStudentTokenBalance(userId) {
  // Use authenticated client if available (better for RLS), otherwise use anon
  const client = authenticatedClient || supabaseClient;
  
  if (!client) await initializeSupabase();

  const { data, error } = await client
    .from('student')
    .select('token_balance')
    .eq('user_id', userId)
    .single();

  if (error) {
    if (error.message.includes('No rows found')) {
      console.log('[Token Balance] Student record not found for user: ' + userId);
      return null;
    }
    console.log('[Token Balance] Query error:', error.message);
    throw error;
  }

  // Return token balance if student exists, otherwise return null
  if (data && data.token_balance !== undefined) {
    return data.token_balance;
  }
  
  return null;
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
  initializeAuthenticatedSupabase,
  getStudentTokenBalance,
  getPendingRequests,
  getPrintQueueJobs,
  verifyRequestApproved,
  getFileFromStorage
};

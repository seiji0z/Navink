/**
 * Debug script to check if student record exists and what RLS sees
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

console.log('\n[DEBUG] Checking student record existence...\n');

async function checkStudent() {
  // Create anon client
  const anonClient = createClient(supabaseUrl, supabaseKey);
  
  // Create authenticated client
  const { data: authData, error: authError } = await anonClient.auth.signInWithPassword({
    email: 'student@slu.edu.ph',
    password: 'student123'
  });
  
  if (authError) {
    console.log('[ERROR] Login failed:', authError.message);
    return;
  }
  
  console.log('[SUCCESS] Logged in as student@slu.edu.ph');
  console.log('[INFO] User ID:', authData.user.id);
  
  const authenticatedClient = createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${authData.session.access_token}`
      }
    }
  });
  
  // Try with anon client
  console.log('\n--- ANON CLIENT QUERY ---');
  const { data: anonData, error: anonError } = await anonClient
    .from('student')
    .select('*')
    .eq('user_id', authData.user.id);
  
  if (anonError) {
    console.log('[ERROR] Anon query failed:', anonError.message);
  } else {
    console.log('[RESULT] Records found (anon):', anonData?.length ?? 0);
    if (anonData && anonData.length > 0) {
      console.log('[DATA]', JSON.stringify(anonData[0], null, 2));
    }
  }
  
  // Try with authenticated client
  console.log('\n--- AUTHENTICATED CLIENT QUERY ---');
  const { data: authQueryData, error: authQueryError } = await authenticatedClient
    .from('student')
    .select('*')
    .eq('user_id', authData.user.id);
  
  if (authQueryError) {
    console.log('[ERROR] Authenticated query failed:', authQueryError.message);
  } else {
    console.log('[RESULT] Records found (authenticated):', authQueryData?.length ?? 0);
    if (authQueryData && authQueryData.length > 0) {
      console.log('[DATA]', JSON.stringify(authQueryData[0], null, 2));
    }
  }
  
  // Try querying all students
  console.log('\n--- ALL STUDENTS (ANON) ---');
  const { data: allStudents, error: allError } = await anonClient
    .from('student')
    .select('user_id, email');
  
  if (allError) {
    console.log('[ERROR] Query failed:', allError.message);
  } else {
    console.log('[RESULT] Total students:', allStudents?.length ?? 0);
    console.log('[DATA] First 5 students:', allStudents?.slice(0, 5) ?? []);
  }
  
  console.log('\n--- ALL STUDENTS (AUTHENTICATED) ---');
  const { data: allStudentsAuth, error: allErrorAuth } = await authenticatedClient
    .from('student')
    .select('user_id, email');
  
  if (allErrorAuth) {
    console.log('[ERROR] Query failed:', allErrorAuth.message);
  } else {
    console.log('[RESULT] Total students:', allStudentsAuth?.length ?? 0);
    console.log('[DATA] First 5 students:', allStudentsAuth?.slice(0, 5) ?? []);
  }
}

checkStudent().catch(console.error);

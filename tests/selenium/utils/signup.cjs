/**
 * Signup helper for creating test accounts
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials');
}

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Create a test user account and student profile
 * @param {string} email 
 * @param {string} password 
 * @param {number} tokenBalance 
 */
async function createTestStudent(email, password, tokenBalance = 500) {
  try {
    // First, try to login with existing credentials
    // This is the preferred method - use existing account if available
    console.log('[Signup] Attempting to login with existing credentials...');
    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    let userId;
    if (!loginError && loginData?.user?.id) {
      console.log('[Signup] ✓ Logged in with existing user: ' + email);
      userId = loginData.user.id;
    } else if (loginError && (loginError.message.includes('Invalid login credentials') || loginError.message.includes('User not found'))) {
      // User doesn't exist, try to create new account
      console.log('[Signup] User does not exist, creating new account...');
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            email_verified: true
          }
        }
      });

      if (signUpError) {
        throw signUpError;
      }

      userId = authData?.user?.id;
      console.log('[Signup] ✓ Created new user: ' + email);
    } else {
      throw loginError || new Error('Unknown error during auth');
    }

    if (!userId) {
      throw new Error('Could not obtain user ID');
    }

    // Now check if student record exists
    const { data: existingStudent, error: queryError } = await supabase
      .from('student')
      .select('user_id, token_balance')
      .eq('user_id', userId)
      .single();

    if (existingStudent) {
      console.log('[Signup] ✓ Student record already exists with ' + existingStudent.token_balance + ' tokens');
      return { userId, email, tokenBalance: existingStudent.token_balance, message: 'Student record already exists' };
    }

    // If student record doesn't exist, try to create it
    if (queryError && !queryError.message.includes('No rows found')) {
      // Some other error occurred
      console.log('[Signup] Error checking student record: ' + queryError.message);
    }

    console.log('[Signup] Attempting to create student record...');
    const { data: studentRecord, error: insertError } = await supabase
      .from('student')
      .insert({
        user_id: userId,
        email,
        full_name: 'Test Student',
        token_balance: tokenBalance
      })
      .select();

    if (insertError) {
      // If RLS blocks it, the student record may need to be created by app or manually
      console.log('[Signup] Insert blocked by RLS, this is expected with anon key');
      console.log('[Signup] Student record may need to be created manually in Supabase or by the app');
      return { userId, email, message: 'User account ready, student record needs admin intervention' };
    }

    console.log('[Signup] ✓ Created student record with ' + tokenBalance + ' tokens');
    return { userId, email, tokenBalance, record: studentRecord[0] };

  } catch (error) {
    throw new Error(`Failed to create test student: ${error.message}`);
  }
}

module.exports = { createTestStudent };

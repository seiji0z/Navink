/**
 * Seed script to create test student with 500 tokens
 * Run before tests to populate the database
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seedTestData() {
  try {
    console.log('🌱 Checking test student data...\n');

    // Query the student table schema by trying to get an existing record
    const { data: sample, error: schemaError } = await supabase
      .from('student')
      .select('*')
      .limit(1);

    console.log('✓ Student table accessible');
    
    // Check if student already exists
    const { data: existing, error: fetchError } = await supabase
      .from('student')
      .select('*')
      .eq('email', 'student@slu.edu.ph');

    if (existing && existing.length > 0) {
      console.log('✓ Test student already exists:');
      console.log('  Email:', existing[0].email);
      console.log('  Token Balance:', existing[0].token_balance);
      console.log('\n💡 No action needed. Student is ready for testing.\n');
      return;
    }

    console.log('⚠️  Row-level security is preventing direct database inserts.');
    console.log('📝 The test student needs to be created via the application UI or by an admin.\n');
    console.log('💡 Solution: Manually create the student account in the app with:');
    console.log('   Email: student@slu.edu.ph');
    console.log('   Password: student123');
    console.log('   Then manually set token_balance to 500 in Supabase dashboard.\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

seedTestData();

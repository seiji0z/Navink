/**
 * Global Mocha hooks for Selenium test suite
 * Handles setup/teardown and error reporting
 */

exports.mochaHooks = {
  beforeAll() {
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║   Navink Selenium Test Suite                ║');
    console.log('║   Headless Mode: ' + (process.env.HEADLESS !== 'false' ? 'ON ' : 'OFF') + '                          ║');
    console.log('║   Base URL: http://localhost:5173           ║');
    console.log('╚════════════════════════════════════════════╝\n');
  },

  afterEach() {
    if (this.currentTest && this.currentTest.state === 'failed') {
      console.log(`\n❌ Test Failed: ${this.currentTest.fullTitle()}`);
    }
  },

  afterAll() {
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║   Test Suite Complete                       ║');
    console.log('╚════════════════════════════════════════════╝\n');
  }
};

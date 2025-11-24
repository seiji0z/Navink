"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prismaClient_1 = __importDefault(require("../src/prismaClient"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
async function main() {
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'changeme';
    const existing = await prismaClient_1.default.authUser.findUnique({ where: { email: adminEmail } });
    if (existing) {
        console.log('Admin user already exists');
        return;
    }
    const hash = await bcryptjs_1.default.hash(adminPassword, 12);
    const id = globalThis.crypto?.randomUUID?.() || require('crypto').randomUUID();
    await prismaClient_1.default.authUser.create({
        data: {
            id,
            email: adminEmail,
            passwordHash: hash,
            role: 'ADMIN',
        },
    });
    await prismaClient_1.default.staff.create({ data: { user_id: id, full_name: 'Administrator', email: adminEmail } });
    console.log('Seeded admin user:', adminEmail);
    // Create a demo student account for development
    const demoEmail = process.env.SEED_STUDENT_EMAIL || 'student@example.com';
    const demoPassword = process.env.SEED_STUDENT_PASSWORD || 'password';
    const existingStudent = await prismaClient_1.default.authUser.findUnique({ where: { email: demoEmail } });
    if (!existingStudent) {
        const studentHash = await bcryptjs_1.default.hash(demoPassword, 12);
        const sid = globalThis.crypto?.randomUUID?.() || require('crypto').randomUUID();
        await prismaClient_1.default.authUser.create({ data: { id: sid, email: demoEmail, passwordHash: studentHash, role: 'STUDENT' } });
        await prismaClient_1.default.student.create({ data: { user_id: sid, full_name: 'Demo Student', course: 'CS', year_level: 1, token_balance: 500, email: demoEmail } });
        console.log('Seeded demo student:', demoEmail);
    }
    else {
        console.log('Demo student already exists');
    }
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prismaClient_1.default.$disconnect();
});

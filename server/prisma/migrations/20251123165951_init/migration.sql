-- CreateTable
CREATE TABLE `AuthUser` (
    `id` VARCHAR(36) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `passwordHash` TEXT NOT NULL,
    `role` ENUM('STUDENT', 'STAFF', 'ADMIN') NOT NULL DEFAULT 'STUDENT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `AuthUser_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Staff` (
    `user_id` VARCHAR(36) NOT NULL,
    `full_name` VARCHAR(255) NULL,
    `access_level` VARCHAR(255) NULL,
    `email` TEXT NULL,

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Student` (
    `user_id` VARCHAR(36) NOT NULL,
    `full_name` VARCHAR(255) NULL,
    `course` VARCHAR(255) NULL,
    `year_level` INTEGER NULL,
    `profile_photo` VARCHAR(255) NULL,
    `token_balance` INTEGER NULL,
    `email` TEXT NULL,

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Settings` (
    `setting_id` INTEGER NOT NULL AUTO_INCREMENT,
    `setting_key` TEXT NULL,
    `setting_value` TEXT NULL,
    `updated_by` VARCHAR(36) NULL,
    `datetime_updated` DATETIME(0) NULL,

    PRIMARY KEY (`setting_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notification` (
    `notification_id` INTEGER NOT NULL AUTO_INCREMENT,
    `staff_id` VARCHAR(36) NOT NULL,
    `notif_title` VARCHAR(255) NULL,
    `notif_message` TEXT NULL,
    `datetime_posted` DATETIME(0) NULL,
    `expiration_date` DATETIME(0) NULL,

    PRIMARY KEY (`notification_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Audit_Log` (
    `audit_id` INTEGER NOT NULL AUTO_INCREMENT,
    `staff_id` VARCHAR(36) NOT NULL,
    `action` TEXT NULL,
    `entity` TEXT NULL,
    `details` JSON NULL,
    `datetime_created` DATETIME(0) NULL,

    PRIMARY KEY (`audit_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Printer` (
    `printer_id` INTEGER NOT NULL AUTO_INCREMENT,
    `printer_name` VARCHAR(255) NULL,
    `location` VARCHAR(255) NULL,
    `status` VARCHAR(255) NULL,
    `ink_level` INTEGER NULL,
    `last_updated` DATETIME(0) NULL,

    PRIMARY KEY (`printer_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Print_Request` (
    `request_id` INTEGER NOT NULL AUTO_INCREMENT,
    `student_id` VARCHAR(36) NOT NULL,
    `printer_id` INTEGER NULL,
    `file_name` VARCHAR(255) NULL,
    `paper_size` VARCHAR(255) NULL,
    `num_pages` INTEGER NULL,
    `num_copies` INTEGER NULL,
    `print_type` VARCHAR(255) NULL,
    `datetime_requested` DATETIME(0) NULL,
    `datetime_scheduled` DATETIME(0) NULL,
    `remarks` TEXT NULL,

    PRIMARY KEY (`request_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Print_Queue` (
    `queue_id` INTEGER NOT NULL AUTO_INCREMENT,
    `request_id` INTEGER NOT NULL,
    `queue_position` INTEGER NULL,
    `priority` VARCHAR(255) NULL,
    `datetime_added` DATETIME(0) NULL,
    `queue_status` VARCHAR(255) NULL,

    PRIMARY KEY (`queue_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Print_Transaction` (
    `transaction_id` INTEGER NOT NULL AUTO_INCREMENT,
    `request_id` INTEGER NOT NULL,
    `issued_by` VARCHAR(36) NULL,
    `tokens_deducted` INTEGER NULL,
    `datetime_approved` DATETIME(0) NULL,
    `datetime_printed` DATETIME(0) NULL,
    `datetime_collected` DATETIME(0) NULL,
    `status` VARCHAR(255) NULL,

    PRIMARY KEY (`transaction_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Feedback` (
    `feedback_id` INTEGER NOT NULL AUTO_INCREMENT,
    `transaction_id` INTEGER NOT NULL,
    `rating` INTEGER NULL,
    `comment` TEXT NULL,
    `datetime_submitted` DATETIME(0) NULL,

    PRIMARY KEY (`feedback_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Report` (
    `id` VARCHAR(36) NOT NULL,
    `name` TEXT NULL,
    `type` TEXT NULL,
    `date_range` TEXT NULL,
    `generated_by` TEXT NULL,
    `created_at` DATETIME(0) NULL,
    `file_path` TEXT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Staff` ADD CONSTRAINT `Staff_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `AuthUser`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Student` ADD CONSTRAINT `Student_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `AuthUser`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Settings` ADD CONSTRAINT `Settings_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `Staff`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_staff_id_fkey` FOREIGN KEY (`staff_id`) REFERENCES `Staff`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Audit_Log` ADD CONSTRAINT `Audit_Log_staff_id_fkey` FOREIGN KEY (`staff_id`) REFERENCES `Staff`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Print_Request` ADD CONSTRAINT `Print_Request_student_id_fkey` FOREIGN KEY (`student_id`) REFERENCES `Student`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Print_Request` ADD CONSTRAINT `Print_Request_printer_id_fkey` FOREIGN KEY (`printer_id`) REFERENCES `Printer`(`printer_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Print_Queue` ADD CONSTRAINT `Print_Queue_request_id_fkey` FOREIGN KEY (`request_id`) REFERENCES `Print_Request`(`request_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Print_Transaction` ADD CONSTRAINT `Print_Transaction_request_id_fkey` FOREIGN KEY (`request_id`) REFERENCES `Print_Request`(`request_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Print_Transaction` ADD CONSTRAINT `Print_Transaction_issued_by_fkey` FOREIGN KEY (`issued_by`) REFERENCES `Staff`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Feedback` ADD CONSTRAINT `Feedback_transaction_id_fkey` FOREIGN KEY (`transaction_id`) REFERENCES `Print_Transaction`(`transaction_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE `postSaves` (
	`userId` int NOT NULL,
	`postId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `postSaves_userId_postId_pk` PRIMARY KEY(`userId`,`postId`)
);
--> statement-breakpoint
CREATE TABLE `postViews` (
	`userId` int NOT NULL,
	`postId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `postViews_userId_postId_pk` PRIMARY KEY(`userId`,`postId`)
);
--> statement-breakpoint
ALTER TABLE `postSaves` ADD CONSTRAINT `postSaves_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `postSaves` ADD CONSTRAINT `postSaves_postId_posts_id_fk` FOREIGN KEY (`postId`) REFERENCES `posts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `postViews` ADD CONSTRAINT `postViews_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `postViews` ADD CONSTRAINT `postViews_postId_posts_id_fk` FOREIGN KEY (`postId`) REFERENCES `posts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `postSaves_post_idx` ON `postSaves` (`postId`);--> statement-breakpoint
CREATE INDEX `postViews_post_idx` ON `postViews` (`postId`);
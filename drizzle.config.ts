import { defineConfig } from 'drizzle-kit';

const hasRemoteD1Credentials =
	Boolean(process.env.CLOUDFLARE_ACCOUNT_ID) &&
	Boolean(process.env.CLOUDFLARE_DATABASE_ID) &&
	Boolean(process.env.CLOUDFLARE_D1_TOKEN);

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	dialect: 'sqlite',
	...(hasRemoteD1Credentials
		? {
				driver: 'd1-http',
				dbCredentials: {
					accountId: process.env.CLOUDFLARE_ACCOUNT_ID!,
					databaseId: process.env.CLOUDFLARE_DATABASE_ID!,
					token: process.env.CLOUDFLARE_D1_TOKEN!
				}
			}
		: {}),
	verbose: true,
	strict: true
});

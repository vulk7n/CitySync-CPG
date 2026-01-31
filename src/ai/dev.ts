
'use server';
import { config } from 'dotenv';
config();

// This file is the entrypoint for the Genkit dev server.
// It should import all the flow files that you want to be available.

import '@/ai/flows/update-ticket-status-flow';
import '@/ai/flows/admin-analytics-dashboard';
import '@/ai/flows/generate-report-preview-image-flow';

    